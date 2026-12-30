import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleSceneWheel } from '@/utils/wheel'

function setup() {
  const container = document.createElement('div')
  const canvas = document.createElement('canvas')
  container.append(canvas)
  document.body.append(container)

  const onCanvasWheel = vi.fn()
  canvas.addEventListener('wheel', onCanvasWheel)
  container.addEventListener('wheel', handleSceneWheel, { capture: true, passive: true })

  return { canvas, onCanvasWheel }
}

describe('handleSceneWheel', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('lets an ordinary wheel event scroll the page instead of reaching the canvas', () => {
    const { canvas, onCanvasWheel } = setup()

    const event = new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true })
    canvas.dispatchEvent(event)

    expect(onCanvasWheel).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
  })

  it('passes Ctrl / Cmd + wheel through to the canvas for zooming', () => {
    const { canvas, onCanvasWheel } = setup()

    canvas.dispatchEvent(
      new WheelEvent('wheel', { deltaY: -120, ctrlKey: true, bubbles: true, cancelable: true }),
    )
    canvas.dispatchEvent(
      new WheelEvent('wheel', { deltaY: -120, metaKey: true, bubbles: true, cancelable: true }),
    )

    expect(onCanvasWheel).toHaveBeenCalledTimes(2)
  })
})
