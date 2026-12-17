import { onBeforeUnmount, onMounted, type Ref } from 'vue'

const ASCII_RAMP = ' .:-=+*#%@'
const ASCII_COLOR = '#B7F076'
const BACKGROUND_COLOR = '#000000'
const CELL_WIDTH = 8
const CELL_HEIGHT = 16

export function useAsciiBackdrop(canvas: Ref<HTMLCanvasElement | null>): void {
  let isDisposed = false
  let isVisible = false
  let staticMode = false
  let frameId: number | null = null
  let width = 0
  let height = 0
  let pixelRatio = 1
  let context: CanvasRenderingContext2D | null = null
  let intersectionObserver: IntersectionObserver | null = null
  let resizeObserver: ResizeObserver | null = null
  let target: HTMLCanvasElement | null = null
  let motionQuery: MediaQueryList | undefined
  let lightweightQuery: MediaQueryList | undefined
  let pointerX = -1
  let pointerY = -1

  onMounted(() => {
    target = canvas.value
    context = target?.getContext('2d') ?? null
    if (!target || !context) {
      throw new Error('The ASCII backdrop canvas is unavailable.')
    }

    motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    lightweightQuery = window.matchMedia('(max-width: 63.999rem), (pointer: coarse)')
    staticMode = motionQuery.matches || lightweightQuery.matches
    motionQuery.addEventListener('change', updateMotionMode)
    lightweightQuery.addEventListener('change', updateMotionMode)
    if (window.matchMedia('(pointer: fine)').matches) {
      target.addEventListener('pointermove', onPointerMove, { passive: true })
      target.addEventListener('pointerleave', onPointerLeave, { passive: true })
    }

    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver(([entry]) => {
        isVisible = entry?.isIntersecting ?? false
        updateRendering()
      })
      intersectionObserver.observe(target)
    } else {
      isVisible = true
    }

    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(target)
    } else {
      window.addEventListener('resize', resize, { passive: true })
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    resize()
  })

  onBeforeUnmount(dispose)

  function dispose(): void {
    if (isDisposed) {
      return
    }
    isDisposed = true
    cancelFrame()
    intersectionObserver?.disconnect()
    resizeObserver?.disconnect()
    window.removeEventListener('resize', resize)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    motionQuery?.removeEventListener('change', updateMotionMode)
    lightweightQuery?.removeEventListener('change', updateMotionMode)
    target?.removeEventListener('pointermove', onPointerMove)
    target?.removeEventListener('pointerleave', onPointerLeave)
    target = null
    context = null
  }

  function resize(): void {
    updateMotionMode()
    if (!target || !context) {
      return
    }

    const nextWidth = window.innerWidth
    const nextHeight = window.innerHeight
    const nextPixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    if (nextWidth === width && nextHeight === height && nextPixelRatio === pixelRatio) {
      return
    }

    width = nextWidth
    height = nextHeight
    pixelRatio = nextPixelRatio
    target.width = Math.round(width * pixelRatio)
    target.height = Math.round(height * pixelRatio)
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    render(0)
  }

  function render(time: number): void {
    frameId = null
    if (isDisposed || !isVisible || !context) {
      return
    }

    context.fillStyle = BACKGROUND_COLOR
    context.fillRect(0, 0, width, height)
    context.fillStyle = ASCII_COLOR
    context.font = '12px "JetBrains Mono", monospace'
    context.textBaseline = 'top'

    const columns = Math.ceil(width / CELL_WIDTH)
    const rows = Math.ceil(height / CELL_HEIGHT)
    const phase = staticMode ? 0 : time * 0.00018

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const flow = (
          Math.sin(column * 0.085 + row * 0.043 + phase)
          + Math.cos(column * 0.031 - row * 0.11 - phase * 0.7)
          + 2
        ) / 4
        const distance = Math.hypot(
          column * CELL_WIDTH - pointerX,
          row * CELL_HEIGHT - pointerY
        )
        const influence = Math.max(0, 1 - distance / 140)
        const intensity = Math.min(1, flow * 0.82 + influence * 0.35)
        if (intensity < 0.55) {
          continue
        }

        const rampIndex = Math.min(
          ASCII_RAMP.length - 1,
          Math.floor(intensity * (ASCII_RAMP.length - 1))
        )
        const character = ASCII_RAMP[rampIndex] ?? ' '
        if (character !== ' ') {
          context.globalAlpha = 0.24 + influence * 0.5
          context.fillText(character, column * CELL_WIDTH, row * CELL_HEIGHT)
        }
      }
    }

    context.globalAlpha = 1
    if (!staticMode && isVisible && !document.hidden) {
      frameId = window.requestAnimationFrame(render)
    }
  }

  function updateRendering(): void {
    if (isVisible && !document.hidden) {
      requestFrame()
    } else {
      cancelFrame()
    }
  }

  function requestFrame(): void {
    if (isDisposed || !isVisible || document.hidden || frameId !== null) {
      return
    }
    frameId = window.requestAnimationFrame(render)
  }

  function cancelFrame(): void {
    if (frameId !== null) {
      window.cancelAnimationFrame(frameId)
      frameId = null
    }
  }

  function onPointerMove(event: PointerEvent): void {
    if (staticMode || !target) {
      return
    }
    const bounds = target.getBoundingClientRect()
    pointerX = event.clientX - bounds.left
    pointerY = event.clientY - bounds.top
    requestFrame()
  }

  function onPointerLeave(): void {
    pointerX = -1
    pointerY = -1
    requestFrame()
  }

  function onVisibilityChange(): void {
    updateRendering()
  }

  function updateMotionMode(): void {
    const nextStaticMode = Boolean(motionQuery?.matches || lightweightQuery?.matches)
    if (staticMode === nextStaticMode) {
      return
    }

    staticMode = nextStaticMode
    pointerX = -1
    pointerY = -1
    if (isVisible && !document.hidden) {
      requestFrame()
    } else {
      cancelFrame()
    }
  }
}
