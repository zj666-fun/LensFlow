import type { Directive } from 'vue'

interface LazyBinding {
  value: string
}

const imageMap = new WeakMap<HTMLElement, () => void>()

const vLazy: Directive<HTMLImageElement, string> = {
  mounted(el: HTMLImageElement, binding) {
    const src = binding.value
    if (!src) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.src = src
          el.addEventListener('load', () => {
            el.classList.add('loaded')
          })
          el.addEventListener('error', () => {
            // keep placeholder on error
          })
          observer.unobserve(el)
          imageMap.delete(el)
        }
      },
      {
        rootMargin: '200px',
        threshold: 0,
      },
    )

    observer.observe(el)
    imageMap.set(el, () => observer.disconnect())
  },

  unmounted(el: HTMLElement) {
    const cleanup = imageMap.get(el)
    if (cleanup) {
      cleanup()
      imageMap.delete(el)
    }
  },
}

export default vLazy
