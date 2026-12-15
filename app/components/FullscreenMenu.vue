<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const sections = [
  { number: '01', label: 'sobre mí', target: '#about' },
  { number: '02', label: 'trabajo', target: '#work' },
  { number: '03', label: 'proyectos', target: '#projects' },
  { number: '04', label: 'contacto', target: '#contact' }
]

const emit = defineEmits<{
  navigate: [target: string]
}>()

const isOpen = ref(false)
const isRendered = ref(false)
const trigger = ref<HTMLButtonElement | null>(null)
const overlay = ref<HTMLElement | null>(null)

let isUnmounted = false
let previousBodyOverflow = ''
let timeline: { kill: () => void } | undefined
let animateMenu: ((opening: boolean, onClosed?: () => void) => void) | undefined
let resolveAnimationReady: (() => void) | undefined
const animationReady = new Promise<void>((resolve) => {
  resolveAnimationReady = resolve
})

watch(isOpen, async (opening) => {
  if (opening) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    isRendered.value = true
    await nextTick()
    await animationReady
    if (isUnmounted || !isOpen.value) {
      return
    }
    animateMenu?.(true)
    overlay.value?.querySelector<HTMLAnchorElement>('[data-menu-link]')?.focus()
    return
  }

  const finishClose = () => {
    isRendered.value = false
    document.body.style.overflow = previousBodyOverflow
    trigger.value?.focus()
  }

  await animationReady
  if (isUnmounted) {
    return
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !animateMenu) {
    finishClose()
  } else {
    animateMenu(false, finishClose)
  }
}, { flush: 'post' })

onMounted(async () => {
  document.addEventListener('keydown', onKeydown)

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    resolveAnimationReady?.()
    return
  }

  const { gsap } = await import('gsap')
  if (isUnmounted) {
    resolveAnimationReady?.()
    return
  }

  animateMenu = (opening, onClosed) => {
    const menu = overlay.value
    if (!menu) {
      return
    }

    timeline?.kill()
    const links = menu.querySelectorAll<HTMLElement>('[data-menu-link]')

    if (opening) {
      timeline = gsap.timeline()
      timeline.addLabel('menu-entry')
      timeline.fromTo(links, {
        opacity: 0,
        y: 24
      }, {
        opacity: 1,
        y: 0,
        duration: 0.65,
        stagger: 0.06,
        ease: 'power3.out'
      }, 'menu-entry')
      return
    }

    timeline = gsap.timeline({
      onComplete: onClosed
    })
    timeline.addLabel('menu-exit')
    timeline.to(links, {
      opacity: 0,
      y: -12,
      duration: 0.45,
      stagger: {
        each: 0.025,
        from: 'end'
      },
      ease: 'power3.in'
    }, 'menu-exit')
  }

  resolveAnimationReady?.()
  if (isOpen.value) {
    animateMenu(true)
  }
})

onBeforeUnmount(() => {
  isUnmounted = true
  timeline?.kill()
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = previousBodyOverflow
})

function toggleMenu(): void {
  isOpen.value = !isOpen.value
}

function selectSection(target: string): void {
  isOpen.value = false
  emit('navigate', target)
}

function onKeydown(event: KeyboardEvent): void {
  if (!isOpen.value) {
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    isOpen.value = false
    return
  }
  if (event.key !== 'Tab' || !overlay.value) {
    return
  }

  const focusableElements = overlay.value.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled])'
  )
  const first = focusableElements.item(0)
  const last = focusableElements.item(focusableElements.length - 1)
  if (!first || !last) {
    return
  }
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}
</script>

<template>
  <button
    ref="trigger"
    class="site-menu-trigger"
    type="button"
    aria-controls="fullscreen-menu"
    :aria-expanded="isOpen"
    @click="toggleMenu"
  >
    <span aria-hidden="true">[ menú ]</span>
    <span class="visually-hidden">{{ isOpen ? 'Cerrar menú' : 'Abrir menú' }}</span>
  </button>

  <div
    id="fullscreen-menu"
    ref="overlay"
    class="fullscreen-menu"
    :class="{ 'fullscreen-menu--visible': isRendered }"
    :aria-hidden="!isOpen"
    :inert="!isOpen"
    role="dialog"
    aria-modal="true"
    aria-label="Menú de navegación"
    data-lenis-prevent
    @click.self="isOpen = false"
  >
    <div class="fullscreen-menu__inner">
      <div class="fullscreen-menu__topline">
        <span>[ navegación ]</span>
        <button class="fullscreen-menu__close" type="button" @click="isOpen = false">
          <span aria-hidden="true">[ cerrar ]</span>
          <span class="visually-hidden">Cerrar menú</span>
        </button>
      </div>
      <nav class="fullscreen-menu__nav" aria-label="Secciones">
        <a
          v-for="section in sections"
          :key="section.target"
          class="fullscreen-menu__link"
          :href="section.target"
          data-menu-link
          @click.prevent="selectSection(section.target)"
        >
          <span class="fullscreen-menu__number">[{{ section.number }}]</span>
          <span>{{ section.label }}</span>
        </a>
      </nav>
    </div>
  </div>
</template>
