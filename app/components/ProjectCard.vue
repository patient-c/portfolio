<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{
  name: string
  description: string
  href: string
  previewSrc: string
}>()

const canvas = ref<HTMLCanvasElement | null>(null)
const isHovered = ref(false)
const isFocused = ref(false)
const originalLoaded = ref(false)
const originalFailed = ref(false)
const { status } = useAsciiCanvas(canvas, {
  src: props.previewSrc,
  cellSize: 9,
  interactive: false
})

const isOriginalVisible = computed(() => (
  (isHovered.value || isFocused.value)
  && originalLoaded.value
  && !originalFailed.value
))

// const showPlaceholder = computed(() => (
//   !isOriginalVisible.value
//   && (status.value !== 'ready' || !originalLoaded.value || originalFailed.value)
// ))
// const placeholderText = computed(() => `[TODO: add /public${props.previewSrc}]`)

function onFocusOut(event: FocusEvent): void {
  const nextTarget = event.relatedTarget
  if (
    nextTarget instanceof Node
    && event.currentTarget instanceof HTMLElement
    && event.currentTarget.contains(nextTarget)
  ) {
    return
  }
  isFocused.value = false
}
</script>

<template>
  <article
    class="project-card"
    data-reveal-line
    @pointerenter="isHovered = true"
    @pointerleave="isHovered = false"
    @focusin="isFocused = true"
    @focusout="onFocusOut"
  >
    <div class="project-card__preview" aria-hidden="true">
      <canvas
        ref="canvas"
        class="project-card__canvas"
        :class="{ 'project-card__canvas--hidden': isOriginalVisible }"
      />
      <img
        class="project-card__image"
        :class="{ 'project-card__image--visible': isOriginalVisible }"
        :src="previewSrc"
        alt=""
        @load="originalLoaded = true"
        @error="originalFailed = true"
      >
      <pre v-if="showPlaceholder" class="project-card__placeholder">{{ placeholderText }}</pre>
    </div>
    <div class="project-card__details">
      <h4 class="project-card__title">{{ name }}</h4>
      <p class="project-card__description">{{ description }}</p>
      <a :href="href" target="_blank" rel="noopener noreferrer">
        Ver proyecto en GitHub
      </a>
    </div>
  </article>
</template>
