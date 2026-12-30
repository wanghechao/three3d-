import { describe, expect, it } from 'vitest'
import {
  computeStopPositions,
  isFreeScrollPosition,
  normalizeWheelDelta,
  resolveStop,
} from '@/utils/scrollStops'

describe('computeStopPositions', () => {
  const base = { maxScroll: 5000, offsetTop: 88 }

  it('creates one top-aligned stop per section', () => {
    const stops = computeStopPositions(
      [
        { top: 1000, bottom: 1800 },
        { top: 2000, bottom: 2500 },
      ],
      base,
    )

    expect(stops).toEqual([912, 1912])
  })

  it('does not split a section taller than the viewport into extra stops', () => {
    const stops = computeStopPositions(
      [
        { top: 1000, bottom: 1800 },
        // 作品索引：比一屏高很多，也只保留顶部停靠点
        { top: 2000, bottom: 3700 },
        { top: 3800, bottom: 4400 },
      ],
      base,
    )

    expect(stops).toEqual([912, 1912, 3712])
  })

  it('clamps stops to the scrollable range and removes duplicates', () => {
    const stops = computeStopPositions(
      [
        { top: 4000, bottom: 4700 },
        { top: 4700, bottom: 5100 },
      ],
      { maxScroll: 4100, offsetTop: 88 },
    )

    // 制作说明 3912；页脚顶部 4612 被钳制到最大滚动距离 4100
    expect(stops).toEqual([3912, 4100])
  })

  it('does not produce negative stops when a section starts behind the header', () => {
    expect(computeStopPositions([{ top: 40, bottom: 600 }], base)).toEqual([0])
  })

  it('returns an empty list when there are no sections', () => {
    expect(computeStopPositions([], base)).toEqual([])
  })
})

describe('resolveStop', () => {
  const stops = [900, 1900, 3700, 4100]

  it('finds the next / previous stop from any scroll position', () => {
    expect(resolveStop(stops, 900, 1)).toBe(1900)
    expect(resolveStop(stops, 2300, 1)).toBe(3700)
    expect(resolveStop(stops, 2300, -1)).toBe(1900)
    expect(resolveStop(stops, 1900, -1)).toBe(900)
  })

  it('returns null at the boundaries so callers can hand back to native scrolling', () => {
    expect(resolveStop(stops, 900, -1)).toBeNull()
    expect(resolveStop(stops, 4100, 1)).toBeNull()
    expect(resolveStop([], 500, 1)).toBeNull()
  })

  it('ignores sub-pixel differences within the tolerance', () => {
    expect(resolveStop(stops, 898.6, -1)).toBeNull()
    expect(resolveStop(stops, 900.8, 1)).toBe(1900)
    expect(resolveStop(stops, 4099, 1)).toBeNull()
  })
})

describe('isFreeScrollPosition', () => {
  const ranges = [{ top: 2040, bottom: 2876 }]

  it('uses native scrolling inside the range in both directions', () => {
    expect(isFreeScrollPosition(ranges, 2500, 1)).toBe(true)
    expect(isFreeScrollPosition(ranges, 2500, -1)).toBe(true)
  })

  it('lets a downward wheel at the top stop scroll natively into the section', () => {
    expect(isFreeScrollPosition(ranges, 2040, 1)).toBe(true)
    expect(isFreeScrollPosition(ranges, 2035, 1)).toBe(false)
  })

  it('hands back to paging only after reaching the bottom-aligned stop going down', () => {
    expect(isFreeScrollPosition(ranges, 2873, 1)).toBe(true)
    expect(isFreeScrollPosition(ranges, 2876, 1)).toBe(false)
  })

  it('scrolls natively upward from the bottom stop, but pages upward from the top stop', () => {
    expect(isFreeScrollPosition(ranges, 2876, -1)).toBe(true)
    expect(isFreeScrollPosition(ranges, 2880, -1)).toBe(false)
    expect(isFreeScrollPosition(ranges, 2040, -1)).toBe(false)
    expect(isFreeScrollPosition(ranges, 2100, -1)).toBe(true)
  })

  it('ignores ranges that fit within one viewport', () => {
    expect(isFreeScrollPosition([{ top: 1000, bottom: 1004 }], 1002, 1)).toBe(false)
  })
})

describe('normalizeWheelDelta', () => {
  it('keeps pixel deltas as-is', () => {
    expect(normalizeWheelDelta({ deltaY: 120, deltaMode: 0 }, 1000)).toBe(120)
  })

  it('converts line-based deltas to pixels', () => {
    expect(normalizeWheelDelta({ deltaY: 3, deltaMode: 1 }, 1000)).toBe(48)
  })

  it('converts page-based deltas using the viewport height', () => {
    expect(normalizeWheelDelta({ deltaY: -1, deltaMode: 2 }, 1000)).toBe(-1000)
  })
})
