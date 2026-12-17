<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const ASCII_RAMP = ' .:-=+*#%@'
const GRID_COLUMNS = 32
const GRID_ROWS = 18
const characters = Array.from({ length: GRID_COLUMNS * GRID_ROWS }, (_, index) => {
  const rampIndex = (index * 7 + Math.floor(index / GRID_COLUMNS) * 3) % ASCII_RAMP.length
  return ASCII_RAMP[rampIndex] ?? ' '
})

const overlay = ref<HTMLElement | null>(null)
const isVisible = ref(false)

let isUnmounted = false
let timeline: { kill: () => void } | undefined
let resolveAnimationReady: (() => void) | undefined
let gsap: typeof import('gsap').gsap | undefined
const animationReady = new Promise<void>((resolve) => {
  resolveAnimationReady = resolve
})

onMounted(async () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    resolveAnimationReady?.()
    return
  }

  const module = await import('gsap')
  if (isUnmounted) {
    resolveAnimationReady?.()
    return
  }

  gsap = module.gsap
  resolveAnimationReady?.()
})

onBeforeUnmount(() => {
  isUnmounted = true
  timeline?.kill()
})

async function transitionTo(changeScreen: () => void): Promise<void> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    changeScreen()
    return
  }

  await animationReady
  if (isUnmounted) {
    return
  }

  if (!gsap) {
    const module = await import('gsap')
    if (isUnmounted) {
      return
    }
    gsap = module.gsap
  }

  const element = overlay.value
  const animation = gsap
  if (!element || !animation) {
    throw new Error('The ASCII transition is unavailable.')
  }
  const cells = element.querySelectorAll<HTMLElement>('[data-ascii-cell]')
  timeline?.kill()
  isVisible.value = true
  await nextTick()

  await new Promise<void>((resolve) => {
    timeline = animation.timeline({
      onComplete: () => {
        isVisible.value = false
        resolve()
      }
    })
    timeline.addLabel('cover')
    timeline.set(cells, { opacity: 0, y: 8 })
    timeline.to(cells, {
      opacity: 1,
      y: 0,
      duration: 0.18,
      stagger: { each: 0.00025, from: 'start' },
      ease: 'power2.out'
    }, 'cover')
    timeline.call(changeScreen)
    timeline.addLabel('reveal')
    timeline.to(cells, {
      opacity: 0,
      y: -4,
      duration: 0.2,
      stagger: { each: 0.00025, from: 'end' },
      ease: 'power2.in'
    }, 'reveal')
  })
}

defineExpose({ transitionTo })
</script>

<template>
  <div
    ref="overlay"
    class="ascii-transition"
    :class="{ 'ascii-transition--visible': isVisible }"
    aria-hidden="true"
  >
    <span v-for="(character, index) in characters" :key="index" data-ascii-cell>
      {{ character }}
    </span>
  </div>
</template>
