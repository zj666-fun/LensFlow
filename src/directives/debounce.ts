import type { Directive } from 'vue'

interface DebounceBinding {
  value: EventListenerOrEventListenerObject
  arg?: string
}

const debounceMap = new WeakMap<HTMLElement, EventListenerOrEventListenerObject>()

const vDebounce: Directive<HTMLElement, EventListenerOrEventListenerObject> = {
  mounted(el: HTMLElement, binding) {
    let timeout: ReturnType<typeof setTimeout>
    const delay = parseInt(binding.arg || '300')
    const event = 'input'

    function handler(e: Event) {
      clearTimeout(timeout)
      timeout = setTimeout(() => {
        const fn = binding.value
        if (typeof fn === 'function') {
          fn(e)
        }
      }, delay)
    }

    debounceMap.set(el, handler)
    el.addEventListener(event, handler, { passive: true })
  },

  unmounted(el: HTMLElement, binding) {
    const handler = debounceMap.get(el)
    if (handler) {
      el.removeEventListener(binding.arg || 'input', handler)
      debounceMap.delete(el)
    }
  },
}

export default vDebounce
