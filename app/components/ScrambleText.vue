<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(defineProps<{
  text: string
  duration?: number
}>(), {
  duration: 0.9
})

const ASCII_RAMP = ' .:-=+*#%@'
const visibleText = ref(props.text)
let isUnmounted = false
let killTimeline: (() => void) | undefined

onMounted(async () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return
  }

  const { gsap } = await import('gsap')

  if (isUnmounted) {
    return
  }

  const characters = Array.from(props.text)
  const progress = { value: 0 }

  visibleText.value = characters
    .map((character) => character === ' ' ? character : randomAsciiCharacter())
    .join('')

  const timeline = gsap.timeline()
  timeline.addLabel('scramble')
  timeline.to(progress, {
    value: characters.length,
    duration: props.duration,
    ease: 'none',
    onUpdate: () => {
      const revealedCount = Math.floor(progress.value)
      visibleText.value = characters
        .map((character, index) => {
          if (character === ' ' || index < revealedCount) {
            return character
          }
          return randomAsciiCharacter()
        })
        .join('')
    }
  }, 'scramble')

  killTimeline = () => timeline.kill()
})

onBeforeUnmount(() => {
  isUnmounted = true
  killTimeline?.()
})

function randomAsciiCharacter(): string {
  const index = Math.floor(Math.random() * ASCII_RAMP.length)
  return ASCII_RAMP[index] ?? ' '
}
</script>

<template>
  <span :aria-label="text" aria-live="off">{{ visibleText }}</span>
</template>
