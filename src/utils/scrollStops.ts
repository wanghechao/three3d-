export interface SectionBounds {
  /** 区块顶部相对文档起点的距离（px） */
  top: number
  /** 区块底部相对文档起点的距离（px） */
  bottom: number
}

export interface StopOptions {
  /** 文档最大可滚动距离（px） */
  maxScroll: number
  /** 停靠时为吸顶导航等让出的顶部空间（px） */
  offsetTop: number
}

/** 内部恢复原生滚动的区块范围（顶部停靠点 ~ 底部对齐点） */
export interface FreeRange {
  top: number
  bottom: number
}

interface WheelDeltaLike {
  deltaY: number
  deltaMode: number
}

const DUPLICATE_TOLERANCE = 8
const LINE_HEIGHT = 16

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * 根据区块位置生成逐节翻页的停靠点（按文档顺序升序、去重）。
 * 每个区块只保留一个「顶部对齐」停靠点，位置会被钳制在 [0, maxScroll] 内
 * （因此最后一个区块会落在文档底部）；高于一屏的区块也不额外拆分停靠点。
 */
export function computeStopPositions(
  sections: readonly SectionBounds[],
  options: StopOptions,
): number[] {
  const { maxScroll, offsetTop } = options
  const limit = Math.max(maxScroll, 0)

  const collected = sections.map((section) => clamp(section.top - offsetTop, 0, limit))
  collected.sort((a, b) => a - b)

  const stops: number[] = []
  for (const position of collected) {
    const last = stops[stops.length - 1]
    if (last === undefined || position - last > DUPLICATE_TOLERANCE) {
      stops.push(position)
    }
  }

  return stops
}

/**
 * 以当前滚动位置为基准，找出指定方向上的下一个停靠点。
 * 返回 null 表示该方向上已经没有受管停靠点：
 * 向下表示已到文档尽头，向上表示可以交回原生滚动。
 */
export function resolveStop(
  stops: readonly number[],
  scrollY: number,
  direction: 1 | -1,
  tolerance = 2,
): number | null {
  if (direction === 1) {
    for (const stop of stops) {
      if (stop > scrollY + tolerance) return stop
    }
    return null
  }

  for (let index = stops.length - 1; index >= 0; index -= 1) {
    const stop = stops[index]
    if (stop !== undefined && stop < scrollY - tolerance) return stop
  }

  return null
}

/**
 * 判断当前滚动位置是否应该交回原生滚动（用于「作品索引」这类自由滚动区块）。
 * - 向下滚动：从区块顶部对齐点（含）到未触及底部对齐点之前，均为原生滚动；
 * - 向上滚动：从区块顶部以下到区块底部对齐点（含），均为原生滚动。
 * 也就是说顶部对齐点向下、底部对齐点向上会直接接管；底部对齐点向下才翻到下一节。
 */
export function isFreeScrollPosition(
  ranges: readonly FreeRange[],
  scrollY: number,
  direction: 1 | -1,
  tolerance = 2,
): boolean {
  for (const range of ranges) {
    if (range.bottom - range.top <= tolerance * 2) continue
    if (direction === 1) {
      if (scrollY >= range.top - tolerance && scrollY < range.bottom - tolerance) return true
    } else if (scrollY > range.top + tolerance && scrollY <= range.bottom + tolerance) {
      return true
    }
  }
  return false
}

/** 把不同 deltaMode（像素 / 行 / 页）的滚轮增量统一换算成像素。 */
export function normalizeWheelDelta(event: WheelDeltaLike, pageHeight = 800): number {
  if (event.deltaMode === 1) return event.deltaY * LINE_HEIGHT
  if (event.deltaMode === 2) return event.deltaY * pageHeight
  return event.deltaY
}
