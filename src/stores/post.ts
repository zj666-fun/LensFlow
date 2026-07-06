import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getPosts, likePost, favoritePost } from '@/api/post'
import type { Post } from '@/api/post'

export type { Post }

export const usePostStore = defineStore(
  'post',
  () => {
    const posts = ref<Post[]>([])
    const page = ref(1)
    const loading = ref(false)
    const hasMore = ref(true)
    const favorites = ref<Set<string>>(new Set())
    const favoritePostsMap = ref(new Map<string, Post>())
    const keyword = ref('')
    const category = ref('')

    async function fetchPosts() {
      if (loading.value) return
      loading.value = true
      try {
        const data = await getPosts({
          page: page.value,
          pageSize: 40,
          ...(keyword.value ? { keyword: keyword.value } : {}),
          ...(category.value ? { category: category.value } : {}),
        })
        // 去重：按 id 过滤掉已存在的作品
        const existingIds = new Set(posts.value.map((p) => p.id))
        const newPosts = data.list.filter((p) => !existingIds.has(p.id))
        posts.value.push(...newPosts)
        hasMore.value = data.hasMore
        page.value++
      } finally {
        loading.value = false
      }
    }

    async function loadFavorites() {
      // Always fetch from page 1 with no filter to populate metadata for all
      // posts in the global feed, so favorites can resolve even if they were
      // saved on a different page.
      if (loading.value) return
      if (posts.value.length > 0) return
      keyword.value = ''
      category.value = ''
      page.value = 1
      hasMore.value = true
      await fetchPosts()
    }

    function applyFilter(kw: string, cat: string) {
      posts.value = []
      page.value = 1
      hasMore.value = true
      keyword.value = kw
      category.value = cat
      fetchPosts()
    }

    async function toggleLike(id: string) {
      const post = posts.value.find((p) => p.id === id)
      if (post) {
        post.liked = !post.liked
        post.likes += post.liked ? 1 : -1
      }
      try {
        await likePost(id)
      } catch {
        if (post) {
          post.liked = !post.liked
          post.likes += post.liked ? 1 : -1
        }
      }
    }

    async function toggleFavorite(id: string, postData?: Post) {
      const favSet = favorites.value
      const wasFavorite = favSet.has(id)
      if (wasFavorite) {
        favSet.delete(id)
        favoritePostsMap.value.delete(id)
      } else {
        favSet.add(id)
        // Store full post object so Profile can show it even if not in feed
        const post = postData || posts.value.find((p) => p.id === id)
        if (post) {
          favoritePostsMap.value.set(id, { ...post })
        }
      }
      try {
        await favoritePost(id)
      } catch {
        if (wasFavorite) {
          favSet.add(id)
          // Restore from posts if available
          const restore = posts.value.find((p) => p.id === id)
          if (restore) favoritePostsMap.value.set(id, { ...restore })
        } else {
          favSet.delete(id)
          favoritePostsMap.value.delete(id)
        }
      }
    }

    function isFavorite(id: string): boolean {
      return favorites.value.has(id)
    }

    function reset() {
      posts.value = []
      page.value = 1
      hasMore.value = true
      keyword.value = ''
      category.value = ''
      favorites.value = new Set()
      favoritePostsMap.value = new Map()
    }

    return { posts, page, loading, hasMore, favorites, favoritePostsMap, keyword, category, fetchPosts, loadFavorites, applyFilter, toggleLike, toggleFavorite, isFavorite, reset }
  },
  {
    persist: {
      key: 'lensflow-post',
      pick: ['favorites', 'favoritePostsMap'],
      serializer: {
        serialize: (state) => JSON.stringify({
          favorites: [...state.favorites],
          favoritePostsMap: [...state.favoritePostsMap],
        }),
        deserialize: (stored) => {
          const parsed = JSON.parse(stored)
          return {
            favorites: new Set<string>(parsed.favorites || []),
            favoritePostsMap: new Map<string, Post>(parsed.favoritePostsMap || []),
          }
        },
      },
    },
  },
)
