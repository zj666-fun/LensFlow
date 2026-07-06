import { createClient } from 'pexels'

// Offline-safe switch: only hit the real Pexels API when explicitly enabled.
// Default (unset / 'false') → skip network calls entirely and let handlers
// fall back to local SVG placeholders, so the app works with no internet.
const USE_PEXELS = import.meta.env.VITE_USE_PEXELS === 'true'

// Guard against the API hanging when the network is partially reachable.
const PEXELS_TIMEOUT_MS = 3000

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`pexels timeout after ${ms}ms`)), ms),
    ),
  ])
}

// Create the client lazily so an invalid/missing key never breaks module load.
let _client: ReturnType<typeof createClient> | null = null
function client() {
  if (!_client) _client = createClient(import.meta.env.VITE_PEXELS_KEY)
  return _client
}

interface CachedPhoto {
  id: number
  width: number
  height: number
  imageUrl: string
  thumbUrl: string
  photographer: string
  photographerUrl: string
  alt: string
}

const cache: CachedPhoto[] = []
let loading = false
let loaded = false
let nextPage = 2

/** 首次加载：page 1，80 张。离线或未启用时直接跳过，交由 handler 走 SVG fallback。 */
export async function preloadPexels() {
  if (!USE_PEXELS) return
  if (loaded || loading) return
  loading = true
  try {
    const res = await withTimeout(client().photos.curated({ page: 1, per_page: 80 }), PEXELS_TIMEOUT_MS)
    if ('photos' in res) {
      for (const photo of res.photos) {
        cache.push({
          id: photo.id,
          width: photo.width,
          height: photo.height,
          imageUrl: photo.src.large2x || photo.src.large,
          thumbUrl: photo.src.tiny || photo.src.small,
          photographer: photo.photographer,
          photographerUrl: photo.photographer_url,
          alt: photo.alt || 'Photo by ' + photo.photographer,
        })
      }
    }
    loaded = true
    console.log(`[Pexels] 已缓存 ${cache.length} 张`)
  } catch (e) {
    console.warn('[Pexels] 首次预取失败，将使用本地 SVG 占位图', e)
  } finally {
    loading = false
  }
}

/** 追加加载：每次 40 张 */
export async function loadMorePexels(): Promise<number> {
  if (!USE_PEXELS) return cache.length
  if (loading) return cache.length
  loading = true
  try {
    const res = await withTimeout(client().photos.curated({ page: nextPage, per_page: 40 }), PEXELS_TIMEOUT_MS)
    if ('photos' in res) {
      for (const photo of res.photos) {
        cache.push({
          id: photo.id,
          width: photo.width,
          height: photo.height,
          imageUrl: photo.src.large2x || photo.src.large,
          thumbUrl: photo.src.tiny || photo.src.small,
          photographer: photo.photographer,
          photographerUrl: photo.photographer_url,
          alt: photo.alt || 'Photo by ' + photo.photographer,
        })
      }
      nextPage++
    }
    console.log(`[Pexels] 已缓存 ${cache.length} 张`)
  } catch (e) {
    console.warn('[Pexels] 追加加载失败', e)
  } finally {
    loading = false
  }
  return cache.length
}

export function getPexelsPhoto(index: number): CachedPhoto | null {
  if (!loaded || cache.length === 0) return null
  return cache[index % cache.length]
}

export function getPexelsCacheSize(): number {
  return cache.length
}

export function isPexelsReady(): boolean {
  return loaded
}
