import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import {
  computeStopPositions,
  isFreeScrollPosition,
  normalizeWheelDelta,
  resolveStop,
  type FreeRange,
  type SectionBounds,
} from '@/utils/scrollStops'

export interface SectionPagerOptions {
  /** 滚轮累计超过该像素值才触发翻页，默认 36 */
  wheelThreshold?: number
  /** 手势需要安静多久才接受下一次翻页（毫秒），默认 180 */
  quietPeriod?: number
  /** 翻页落位后至少停留多久（毫秒），默认 120 */
  restPeriod?: number
  /** 单次翻页动画的最短 / 最长时长（毫秒），默认 420 / 900 */
  minDuration?: number
  maxDuration?: number
  /**
   * 内部恢复原生滚动的区块（例如高于一屏的「作品索引」）：
   * 翻到其顶部后可以自由滚轮浏览，滚到其底部对齐点后再下滑才翻到下一节；
   * 从下一节上滑则回到该区块底部，再向上原生滚回顶部。
   */
  freeScroll?: readonly Ref<HTMLElement | null>[]
}

const DEFAULTS = {
  wheelThreshold: 36,
  quietPeriod: 180,
  restPeriod: 120,
  minDuration: 420,
  maxDuration: 900,
} as const

/** 自由滚动区块至少要比一屏高出这么多像素，才值得启用原生滚动区 */
const FREE_RANGE_MIN_SPAN = 24
const STOP_TOLERANCE = 2

function easeInOutCubic(progress: number): number {
  return progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function getPagingDirection(event: KeyboardEvent): 1 | -1 | 0 {
  switch (event.key) {
    case 'PageDown':
    case 'ArrowDown':
      return 1
    case 'PageUp':
    case 'ArrowUp':
      return -1
    case ' ':
      return event.shiftKey ? -1 : 1
    default:
      return 0
  }
}

function isFormField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest('input, textarea, select, [contenteditable="true"]'))
  )
}

/**
 * 章节翻页器：从第一个受管区块（交互展台）开始接管鼠标滚轮与翻页键，
 * 一次手势只滚到下一个 / 上一个停靠点；在首个停靠点继续向上时交回原生滚动。
 * 标记为 freeScroll 的区块（作品索引）内部恢复原生滚动，只在顶部 / 底部对齐点参与翻页。
 * 触屏滚动不做任何拦截，保持原生惯性滚动；Ctrl / ⌘ + 滚轮留给 3D 画布缩放。
 */
export function useSectionPager(
  sectionRefs: readonly Ref<HTMLElement | null>[],
  options: SectionPagerOptions = {},
): void {
  const config = { ...DEFAULTS, ...options }
  const freeScrollRefs = options.freeScroll ?? []
  const now = (): number => performance.now()

  let stops: number[] = []
  let freeRanges: FreeRange[] = []
  let rafId = 0
  let animating = false
  // 翻页开始后进入「吞轮」状态，直到手势彻底安静下来才重新接受下一次翻页
  let swallowing = false
  let animationEndAt = Number.NEGATIVE_INFINITY
  let lastWheelAt = Number.NEGATIVE_INFINITY
  let lastNativeWheelAt = Number.NEGATIVE_INFINITY
  let wheelAccumulator = 0
  let wheelDirection = 0
  let reduceMotion = false
  let motionQuery: MediaQueryList | null = null
  let resizeObserver: ResizeObserver | null = null

  function viewportHeight(): number {
    return document.documentElement.clientHeight || window.innerHeight
  }

  function readScrollPaddingTop(): number {
    const value = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
    return Number.isFinite(value) ? value : 0
  }

  function measureStops(): void {
    const bounds: SectionBounds[] = []
    for (const sectionRef of sectionRefs) {
      const element = sectionRef.value
      if (!element) continue
      const rect = element.getBoundingClientRect()
      bounds.push({ top: rect.top + window.scrollY, bottom: rect.bottom + window.scrollY })
    }

    const height = viewportHeight()
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - height)
    const offsetTop = readScrollPaddingTop()

    stops = computeStopPositions(bounds, { maxScroll, offsetTop })

    freeRanges = []
    for (const freeRef of freeScrollRefs) {
      const element = freeRef.value
      if (!element) continue
      const rect = element.getBoundingClientRect()
      const topStop = clamp(rect.top + window.scrollY - offsetTop, 0, maxScroll)
      const bottomStop = clamp(rect.bottom + window.scrollY - height, 0, maxScroll)
      if (bottomStop - topStop > FREE_RANGE_MIN_SPAN) {
        freeRanges.push({ top: topStop, bottom: bottomStop })
      }
    }
  }

  function inManagedZone(): boolean {
    const firstStop = stops[0]
    if (firstStop === undefined) return false
    return window.scrollY >= firstStop - 2
  }

  function resetGesture(): void {
    wheelAccumulator = 0
    wheelDirection = 0
  }

  function cancelAnimation(): void {
    if (rafId !== 0) cancelAnimationFrame(rafId)
    rafId = 0
    animating = false
  }

  function animateTo(target: number): void {
    const startY = window.scrollY
    const distance = target - startY
    if (Math.abs(distance) < 1) return

    cancelAnimation()
    animating = true
    swallowing = true

    const duration = Math.min(
      config.maxDuration,
      Math.max(config.minDuration, Math.abs(distance) * 0.55),
    )
    let startedAt = 0

    const stepFrame = (timestamp: number): void => {
      if (startedAt === 0) startedAt = timestamp
      const progress = Math.min(1, (timestamp - startedAt) / duration)
      // 必须用 instant：html 上的 scroll-behavior: smooth 会让逐帧滚动变成连续动画
      window.scrollTo({
        top: startY + distance * easeInOutCubic(progress),
        behavior: 'instant',
      })

      if (progress < 1) {
        rafId = requestAnimationFrame(stepFrame)
        return
      }

      rafId = 0
      animating = false
      animationEndAt = now()
    }

    rafId = requestAnimationFrame(stepFrame)
  }

  /** 翻到指定方向的下一个停靠点；没有可去的停靠点时返回 false。 */
  function navigate(direction: 1 | -1): boolean {
    measureStops()
    const resolved = resolveStop(stops, window.scrollY, direction)
    if (resolved === null) return false

    let target = resolved
    // 向上回退到自由滚动区块时，落在它的底部对齐点，之后可继续原生向上浏览
    if (direction === -1) {
      const range = freeRanges.find(
        (item) => Math.abs(item.top - resolved) <= STOP_TOLERANCE && item.bottom > item.top,
      )
      if (range) target = range.bottom
    }

    animateTo(target)
    return true
  }

  function handleWheel(event: WheelEvent): void {
    if (reduceMotion || event.ctrlKey || event.metaKey) return

    const at = now()
    if (!inManagedZone()) {
      lastNativeWheelAt = at
      resetGesture()
      return
    }

    // 从原生滚动区（首屏 / 作品索引）延续过来的同一段手势：继续交给浏览器滚动
    if (at - lastNativeWheelAt < config.quietPeriod) {
      lastNativeWheelAt = at
      resetGesture()
      return
    }

    if (swallowing) {
      const rested =
        !animating &&
        at - animationEndAt >= config.restPeriod &&
        at - lastWheelAt >= config.quietPeriod
      if (!rested) {
        event.preventDefault()
        lastWheelAt = at
        resetGesture()
        return
      }
      // 手势已经停下来：这个事件是新手势的起点，交给下面的流程决定是否阻止默认行为
      swallowing = false
      resetGesture()
    } else if (animating) {
      event.preventDefault()
      lastWheelAt = at
      return
    }

    const delta = normalizeWheelDelta(event, viewportHeight())
    if (delta === 0) return
    const direction: 1 | -1 = delta > 0 ? 1 : -1

    // 自由滚动区块（作品索引）内部：恢复原生滚动，不拦截
    if (isFreeScrollPosition(freeRanges, window.scrollY, direction)) {
      resetGesture()
      lastNativeWheelAt = at
      return
    }

    const firstStop = stops[0]
    if (delta < 0 && firstStop !== undefined && window.scrollY <= firstStop + 2) {
      // 已在首个受管停靠点（交互展台）继续向上：交回原生滚动，回到首屏
      resetGesture()
      lastNativeWheelAt = at
      return
    }

    event.preventDefault()
    if (at - lastWheelAt >= config.quietPeriod) resetGesture()
    lastWheelAt = at

    if (direction !== wheelDirection) {
      wheelDirection = direction
      wheelAccumulator = 0
    }
    wheelAccumulator += delta
    if (Math.abs(wheelAccumulator) < config.wheelThreshold) return

    const stepDirection: 1 | -1 = wheelAccumulator > 0 ? 1 : -1
    resetGesture()
    navigate(stepDirection)
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (reduceMotion || event.defaultPrevented) return
    if (event.altKey || event.ctrlKey || event.metaKey) return

    const direction = getPagingDirection(event)
    if (direction === 0 || isFormField(event.target)) return

    const target = event.target
    if (event.key === ' ' && target instanceof HTMLElement && target.closest('button, a')) return

    if (!inManagedZone()) return

    const at = now()
    if (swallowing) {
      const rested =
        !animating &&
        at - animationEndAt >= config.restPeriod &&
        at - lastWheelAt >= config.quietPeriod
      if (!rested) {
        event.preventDefault()
        return
      }
      swallowing = false
      resetGesture()
    } else if (animating || at - animationEndAt < config.restPeriod) {
      event.preventDefault()
      return
    }

    // 自由滚动区块内部：键盘翻页同样交回浏览器原生滚动
    if (isFreeScrollPosition(freeRanges, window.scrollY, direction)) return

    // 长按只翻一节；动画 / 冷却期间吞掉按键
    if (event.repeat) {
      event.preventDefault()
      return
    }

    // 在首个停靠点向上时 navigate 返回 false，不阻止默认行为，交回原生滚动
    if (navigate(direction)) event.preventDefault()
  }

  function handleMotionChange(event: MediaQueryListEvent): void {
    reduceMotion = event.matches
    if (reduceMotion) {
      cancelAnimation()
      swallowing = false
      resetGesture()
    }
  }

  onMounted(() => {
    if (typeof window.matchMedia === 'function') {
      motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      reduceMotion = motionQuery.matches
      motionQuery.addEventListener('change', handleMotionChange)
    }

    measureStops()
    // 捕获阶段监听：早于 3D 场景容器上的滚轮守卫，保证展台上方的滚轮也能翻页
    window.addEventListener('wheel', handleWheel, { passive: false, capture: true })
    window.addEventListener('keydown', handleKeydown)
    window.addEventListener('resize', measureStops, { passive: true })

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => measureStops())
      resizeObserver.observe(document.documentElement)
    }

    void document.fonts?.ready.then(() => measureStops())
  })

  onBeforeUnmount(() => {
    cancelAnimation()
    motionQuery?.removeEventListener('change', handleMotionChange)
    motionQuery = null
    window.removeEventListener('wheel', handleWheel, { capture: true })
    window.removeEventListener('keydown', handleKeydown)
    window.removeEventListener('resize', measureStops)
    resizeObserver?.disconnect()
    resizeObserver = null
  })
}
