<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const ASCII_RAMP = ' .:-=+*#%@'
const GRID_COLUMNS = 32
const GRID_ROWS = 18
const characters = Array.from({ length: GRID_COLUMNS * GRID_ROWS }, (_, index) => {
  const rampIndex = (index * 7 + Math.floor(index / GRID_COLUMNS) * 3) % ASCII_RAMP.length
  return ASCII_RAMP[rampIndex] ?? ' '
})

const router = useRouter()
const overlay = ref<HTMLElement | null>(null)
const isVisible = ref(false)

let isUnmounted = false
let timeline: { kill: () => void } | undefined
let removeBeforeEach: (() => void) | undefined
let removeAfterEach: (() => void) | undefined
let resolveSweep: (() => void) | undefined
let resolveAnimationReady: (() => void) | undefined
let runSweep: ((direction: 'in' | 'out') => Promise<void>) | undefined
const animationReady = new Promise<void>((resolve) => {
  resolveAnimationReady = resolve
})

onMounted(async () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    resolveAnimationReady?.()
    return
  }

  const { gsap } = await import('gsap')
  if (isUnmounted) {
    resolveAnimationReady?.()
    return
  }

  runSweep = (direction) => {
    const element = overlay.value
    if (!element) {
      throw new Error('The ASCII transition overlay is unavailable.')
    }

    timeline?.kill()
    resolveSweep?.()
    isVisible.value = true

    return new Promise<void>((resolve) => {
      let isComplete = false
      const complete = () => {
        if (isComplete) {
          return
        }
        isComplete = true
        if (direction === 'out') {
          isVisible.value = false
        }
        resolveSweep = undefined
        resolve()
      }
      resolveSweep = complete

      void nextTick().then(() => {
        if (isUnmounted) {
          complete()
          return
        }

        gsap.set(element, {
          x: direction === 'in' ? '100%' : '0%',
          opacity: 1
        })
        timeline = gsap.timeline({
          onComplete: complete
        })
        const label = direction === 'in' ? 'sweep-in' : 'sweep-out'
        timeline.addLabel(label)
        timeline.to(element, {
          x: direction === 'in' ? '0%' : '-100%',
          opacity: direction === 'in' ? 1 : 0,
          duration: 0.75,
          ease: 'power3.out'
        }, label)
      })
    })
  }

  removeBeforeEach = router.beforeEach(async (to, from) => {
    if (to.fullPath === from.fullPath) {
      return true
    }
    await runSweep?.('in')
    return true
  })
  removeAfterEach = router.afterEach((to, from) => {
    if (to.fullPath !== from.fullPath) {
      void runSweep?.('out')
    }
  })

  resolveAnimationReady?.()
})

onBeforeUnmount(() => {
  isUnmounted = true
  removeBeforeEach?.()
  removeAfterEach?.()
  timeline?.kill()
  resolveSweep?.()
})

async function navigateToSection(hash: string): Promise<void> {
  const targetId = hash.startsWith('#') ? hash.slice(1) : hash
  const target = document.getElementById(targetId)
  if (!target) {
    throw new Error(`The navigation target "${hash}" does not exist.`)
  }

  const shouldAnimate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (shouldAnimate) {
    await animationReady
    await runSweep?.('in')
  }

  const nextHash = `#${targetId}`
  if (window.location.hash !== nextHash) {
    window.history.pushState(null, '', nextHash)
  }
  target.scrollIntoView({ behavior: 'auto', block: 'start' })

  if (shouldAnimate) {
    await runSweep?.('out')
  }
}

defineExpose({ navigateToSection })
</script>

<template>
  <div
    ref="overlay"
    class="ascii-transition"
    :class="{ 'ascii-transition--visible': isVisible }"
    aria-hidden="true"
  >
    <span v-for="(character, index) in characters" :key="index">
      {{ character }}
    </span>
  </div>
</template>
