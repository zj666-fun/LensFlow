import { ref, onMounted, onUnmounted } from 'vue'

export function useInfiniteScroll(callback: () => void, options = { threshold: 0.1 }) {
  const sentinelRef = ref<HTMLElement | null>(null)
  let observer: IntersectionObserver | null = null

  onMounted(() => {
    if (!sentinelRef.value) return

    observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          callback()
        }
      },
      {
        rootMargin: '100px',
        threshold: options.threshold,
      },
    )

    observer.observe(sentinelRef.value)
  })

  onUnmounted(() => {
    observer?.disconnect()
  })

  return { sentinelRef }
}
