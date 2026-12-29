import type { Directive } from 'vue'

const REVEALED_CLASS = 'is-revealed'

let observer: IntersectionObserver | null = null

function getObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null

  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add(REVEALED_CLASS)
        observer?.unobserve(entry.target)
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  )

  return observer
}

/**
 * 滚动进入视口时添加 `is-revealed` 类，配合全局 `.reveal` 样式做淡入上浮。
 * 传入数字可设置过渡延迟（毫秒），例如 `v-reveal="120"`。
 */
export const vReveal: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    el.classList.add('reveal')
    if (typeof binding.value === 'number') {
      el.style.setProperty('--reveal-delay', `${binding.value}ms`)
    }

    const activeObserver = getObserver()
    if (!activeObserver) {
      el.classList.add(REVEALED_CLASS)
      return
    }

    activeObserver.observe(el)
  },
  unmounted(el) {
    observer?.unobserve(el)
  },
}
