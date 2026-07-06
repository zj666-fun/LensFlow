import { ref, computed, onMounted, onUnmounted, type Ref } from 'vue'

interface VirtualListItem<T> {
  data: T
  index: number
}

interface VirtualListOptions {
  itemHeight: number
  overscan?: number
}

export function useVirtualList<T>(items: Ref<T[]>, options: VirtualListOptions) {
  const { itemHeight, overscan = 5 } = options

  const containerRef = ref<HTMLElement | null>(null)
  const scrollTop = ref(0)
  const containerHeight = ref(0)

  const totalHeight = computed(() => items.value.length * itemHeight)

  const visibleItems = computed(() => {
    const start = Math.max(0, Math.floor(scrollTop.value / itemHeight) - overscan)
    const end = Math.min(
      items.value.length,
      Math.ceil((scrollTop.value + containerHeight.value) / itemHeight) + overscan,
    )

    return items.value.slice(start, end).map((data, i) => ({
      data,
      index: start + i,
    }))
  })

  const offsetY = computed(() => {
    const start = Math.max(0, Math.floor(scrollTop.value / itemHeight) - overscan)
    return start * itemHeight
  })

  function handleScroll() {
    if (containerRef.value) {
      scrollTop.value = containerRef.value.scrollTop
    }
  }

  onMounted(() => {
    if (containerRef.value) {
      containerHeight.value = containerRef.value.clientHeight
      containerRef.value.addEventListener('scroll', handleScroll, { passive: true })
    }
  })

  onUnmounted(() => {
    containerRef.value?.removeEventListener('scroll', handleScroll)
  })

  return {
    containerRef,
    visibleItems,
    totalHeight,
    offsetY,
  }
}
