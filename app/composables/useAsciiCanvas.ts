import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

const DEFAULT_ASCII_RAMP = ' .:-=+*#%@'
const ASCII_COLOR = '#B7F076'
const BACKGROUND_COLOR = '#000000'
const CHARACTER_WIDTH_RATIO = 0.52

export interface AsciiCanvasOptions {
  src: string
  cellSize?: number
  ramp?: string
  interactive?: boolean
}

type ImageStatus = 'loading' | 'ready' | 'error'

export function useAsciiCanvas(
  canvas: Ref<HTMLCanvasElement | null>,
  options: AsciiCanvasOptions
) {
  const status = ref<ImageStatus>('loading')
  const cellSize = options.cellSize ?? 10
  const ramp = options.ramp ?? DEFAULT_ASCII_RAMP

  if (!Number.isFinite(cellSize) || cellSize <= 0) {
    throw new RangeError('The ASCII canvas cellSize must be a positive number.')
  }
  if (ramp.length === 0) {
    throw new RangeError('The ASCII canvas ramp must not be empty.')
  }

  let isDisposed = false
  let isVisible = false
  let allowPointerAnimation = false
  let frameId: number | null = null
  let width = 0
  let height = 0
  let pixelRatio = 1
  let target: HTMLCanvasElement | null = null
  let context: CanvasRenderingContext2D | null = null
  let sampleCanvas: HTMLCanvasElement | null = null
  let sampleContext: CanvasRenderingContext2D | null = null
  let sampledPixels: Uint8ClampedArray | null = null
  let sampleColumns = 0
  let sampleRows = 0
  let image: HTMLImageElement | null = null
  let intersectionObserver: IntersectionObserver | null = null
  let resizeObserver: ResizeObserver | null = null
  let resizeTarget: Element | null = null
  const pointer = { active: false, x: 0, y: 0 }

  onMounted(() => {
    target = canvas.value
    if (!target) {
      status.value = 'error'
      return
    }

    context = target.getContext('2d')
    sampleCanvas = document.createElement('canvas')
    sampleContext = sampleCanvas.getContext('2d', { willReadFrequently: true })
    if (!context || !sampleContext) {
      status.value = 'error'
      return
    }

    allowPointerAnimation = options.interactive !== false
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      && !window.matchMedia('(pointer: coarse)').matches

    if (allowPointerAnimation) {
      target.addEventListener('pointermove', onPointerMove, { passive: true })
      target.addEventListener('pointerleave', onPointerLeave, { passive: true })
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver(([entry]) => {
        isVisible = entry?.isIntersecting ?? false
        if (isVisible) {
          requestRender()
        } else {
          cancelRender()
        }
      }, { threshold: 0.01 })
      intersectionObserver.observe(target)
    } else {
      isVisible = true
    }

    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(requestRender)
      resizeTarget = target.parentElement ?? target
      resizeObserver.observe(resizeTarget)
    } else {
      window.addEventListener('resize', requestRender, { passive: true })
    }

    image = new Image()
    image.onload = () => {
      if (isDisposed) {
        return
      }
      status.value = 'ready'
      requestRender()
    }
    image.onerror = () => {
      if (!isDisposed) {
        status.value = 'error'
      }
    }
    image.src = options.src
  })

  onBeforeUnmount(dispose)

  return { status, dispose }

  function dispose(): void {
    if (isDisposed) {
      return
    }
    isDisposed = true
    cancelRender()
    intersectionObserver?.disconnect()
    resizeObserver?.disconnect()
    window.removeEventListener('resize', requestRender)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    target?.removeEventListener('pointermove', onPointerMove)
    target?.removeEventListener('pointerleave', onPointerLeave)
    if (image) {
      image.onload = null
      image.onerror = null
    }
    target = null
    context = null
    sampleCanvas = null
    sampleContext = null
    sampledPixels = null
  }

  function onPointerMove(event: PointerEvent): void {
    if (!allowPointerAnimation || !target) {
      return
    }
    const bounds = target.getBoundingClientRect()
    pointer.active = true
    pointer.x = event.clientX - bounds.left
    pointer.y = event.clientY - bounds.top
    requestRender()
  }

  function onPointerLeave(): void {
    pointer.active = false
    requestRender()
  }

  function onVisibilityChange(): void {
    if (document.hidden) {
      cancelRender()
    } else {
      requestRender()
    }
  }

  function requestRender(): void {
    if (
      isDisposed
      || !isVisible
      || document.hidden
      || !image?.complete
      || image.naturalWidth === 0
      || frameId !== null
    ) {
      return
    }
    frameId = window.requestAnimationFrame(render)
  }

  function cancelRender(): void {
    if (frameId !== null) {
      window.cancelAnimationFrame(frameId)
      frameId = null
    }
  }

  function render(time: number): void {
    frameId = null
    if (isDisposed || !isVisible || !target || !context || !image || !sampleContext || !sampleCanvas) {
      return
    }

    resizeCanvas()
    if (width === 0 || height === 0 || !sampledPixels) {
      return
    }

    context.fillStyle = BACKGROUND_COLOR
    context.globalAlpha = 1
    context.fillRect(0, 0, width, height)
    context.fillStyle = ASCII_COLOR
    context.font = `${cellSize}px monospace`
    context.textBaseline = 'top'

    const cellWidth = cellSize * CHARACTER_WIDTH_RATIO
    const radius = cellSize * 8
    const phase = time * 0.006

    for (let row = 0; row < sampleRows; row += 1) {
      for (let column = 0; column < sampleColumns; column += 1) {
        const pixelOffset = (row * sampleColumns + column) * 4
        const red = sampledPixels[pixelOffset] ?? 0
        const green = sampledPixels[pixelOffset + 1] ?? 0
        const blue = sampledPixels[pixelOffset + 2] ?? 0
        const brightness = (red * 0.2126) + (green * 0.7152) + (blue * 0.0722)
        if (brightness < 4) {
          continue
        }
        const lastRampIndex = ramp.length - 1
        const normalizedBrightness = brightness / 255
        const mappedBrightness = Math.pow(normalizedBrightness, 0.72)
        const baseIndex = Math.round(mappedBrightness * lastRampIndex)
        let characterIndex = baseIndex
        let alpha = Math.min(1, 0.22 + mappedBrightness * 0.78)

        const x = column * cellWidth
        const y = row * cellSize
        if (allowPointerAnimation && pointer.active) {
          const distance = Math.hypot(x + cellWidth / 2 - pointer.x, y + cellSize / 2 - pointer.y)
          const influence = Math.max(0, 1 - distance / radius)
          if (influence > 0) {
            const shift = Math.round(influence * (1 + Math.sin(phase + row + column) * 2))
            characterIndex = Math.min(lastRampIndex, Math.max(0, baseIndex + shift))
            alpha = Math.min(1, alpha + influence * 0.7)
          }
        }

        const character = ramp[characterIndex] ?? ' '
        if (character !== ' ') {
          context.globalAlpha = alpha
          context.fillText(character, x, y)
        }
      }
    }

    context.globalAlpha = 1
    if (allowPointerAnimation && pointer.active) {
      requestRender()
    }
  }

  function resizeCanvas(): void {
    if (!target || !context || !sampleCanvas || !sampleContext || !image) {
      return
    }

    const bounds = target.getBoundingClientRect()
    const nextWidth = Math.floor(bounds.width)
    const nextHeight = Math.floor(bounds.height)
    if (nextWidth <= 0 || nextHeight <= 0) {
      width = 0
      height = 0
      return
    }

    const nextPixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    if (nextWidth === width && nextHeight === height && nextPixelRatio === pixelRatio && sampledPixels) {
      return
    }

    width = nextWidth
    height = nextHeight
    pixelRatio = nextPixelRatio
    target.width = Math.round(width * pixelRatio)
    target.height = Math.round(height * pixelRatio)
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

    sampleColumns = Math.max(1, Math.ceil(width / (cellSize * CHARACTER_WIDTH_RATIO)))
    sampleRows = Math.max(1, Math.ceil(height / cellSize))
    sampleCanvas.width = sampleColumns
    sampleCanvas.height = sampleRows
    sampleContext.fillStyle = BACKGROUND_COLOR
    sampleContext.fillRect(0, 0, sampleColumns, sampleRows)

    const scale = Math.max(sampleColumns / image.naturalWidth, sampleRows / image.naturalHeight)
    const imageWidth = image.naturalWidth * scale
    const imageHeight = image.naturalHeight * scale
    sampleContext.drawImage(
      image,
      (sampleColumns - imageWidth) / 2,
      (sampleRows - imageHeight) / 2,
      imageWidth,
      imageHeight
    )
    sampledPixels = sampleContext.getImageData(0, 0, sampleColumns, sampleRows).data
  }
}
