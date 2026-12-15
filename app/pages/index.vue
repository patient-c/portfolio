<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const ASCII_RAMP = ' .:-=+*#%@'

const isIntroVisible = ref(true)
const progress = ref(0)
const introElement = ref<HTMLElement | null>(null)
const heroSection = ref<HTMLElement | null>(null)
const heroCanvas = ref<HTMLCanvasElement | null>(null)
const aboutSection = ref<HTMLElement | null>(null)
const workSection = ref<HTMLElement | null>(null)
const { status: asciiStatus } = useAsciiCanvas(heroCanvas, {
  src: '/hero.jpg',
  cellSize: 10
})
const asciiMeter = computed(() => {
  const filledCount = Math.floor(progress.value / 10)
  const rampIndex = Math.min(
    ASCII_RAMP.length - 1,
    Math.floor(progress.value / 100 * ASCII_RAMP.length)
  )
  const filledCharacter = ASCII_RAMP[rampIndex] ?? '@'
  return `${filledCharacter.repeat(filledCount)}${'.'.repeat(10 - filledCount)}`
})

let isUnmounted = false
let revertIntroContext: (() => void) | undefined

useScrollReveal([aboutSection, workSection])

onMounted(async () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    isIntroVisible.value = false
    return
  }

  const { gsap } = await import('gsap')

  if (isUnmounted) {
    return
  }

  const loader = introElement.value
  const hero = heroSection.value
  if (!loader || !hero) {
    throw new Error('The intro loader or hero section is unavailable.')
  }

  const count = { value: 0 }
  const context = gsap.context(() => {
    const timeline = gsap.timeline()
    timeline.addLabel('count')
    timeline.to(count, {
      value: 100,
      duration: 0.9,
      ease: 'none',
      onUpdate: () => {
        progress.value = Math.floor(count.value)
      }
    }, 'count')
    timeline.addLabel('reveal')
    timeline.to(loader, {
      opacity: 0,
      duration: 0.45,
      ease: 'power3.out',
      onComplete: () => {
        isIntroVisible.value = false
      }
    }, 'reveal')
    timeline.fromTo(hero, {
      opacity: 0,
      y: 16
    }, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: 'power3.out'
    }, 'reveal+=0.08')
  })

  revertIntroContext = () => context.revert()
})

onBeforeUnmount(() => {
  isUnmounted = true
  revertIntroContext?.()
})
</script>

<template>
  <div
    v-if="isIntroVisible"
    ref="introElement"
    class="intro-loader"
    aria-hidden="true"
  >
    <p class="intro-loader__label">Cargando portafolio</p>
    <div class="intro-loader__readout">
      <span>{{ progress }}%</span>
      <span class="intro-loader__meter">[{{ asciiMeter }}]</span>
    </div>
  </div>

  <section
    id="hero"
    ref="heroSection"
    class="page-section page-section--hero"
    aria-label="Inicio"
  >
    <div class="hero-layout">
      <div class="hero-content" :class="{ 'hero-content--pending': isIntroVisible }">
        <h1 class="hero-title"><ScrambleText text="Rolando Rotela" /></h1>
        <p class="hero-role">Desarrollador BackEnd Jr</p>
      </div>
      <div class="hero-ascii" aria-hidden="true">
        <canvas ref="heroCanvas" class="hero-ascii__canvas" />
        <pre v-if="asciiStatus !== 'ready'" class="hero-ascii__fallback">[TODO: add /public/hero.jpg]</pre>
      </div>
    </div>
  </section>

  <section
    id="about"
    ref="aboutSection"
    class="page-section content-section"
    aria-labelledby="about-title"
  >
    <div class="section-content">
      <h2 id="about-title" class="section-heading" data-reveal-line>Sobre mí</h2>
      <ul class="fact-list">
        <li data-reveal-line><span class="fact-label">Rol:</span> Desarrollador BackEnd Jr</li>
        <li data-reveal-line><span class="fact-label">Lenguajes:</span> Python, JavaScript, HTML, CSS</li>
        <li data-reveal-line><span class="fact-label">Bases de datos:</span> SQL Server, PostgreSQL</li>
        <li data-reveal-line><span class="fact-label">Herramientas:</span> Git, Jira, GLPI, Nextcloud</li>
      </ul>
    </div>
  </section>

  <section
    id="work"
    ref="workSection"
    class="page-section content-section"
    aria-labelledby="work-title"
  >
    <div class="section-content">
      <h2 id="work-title" class="section-heading" data-reveal-line>Experiencia</h2>
      <div class="work-list">
        <article class="work-item">
          <h3 data-reveal-line>Desarrollador BackEnd Jr</h3>
          <p class="work-meta" data-reveal-line>Enrique Remmele S.A.C.I / Mayo de 2026 - Presente</p>
          <ul class="work-responsibilities">
            <li data-reveal-line>Desarrollar, corregir y optimizar funcionalidades críticas para el rendimiento del ERP.</li>
            <li data-reveal-line>Implementar y administrar GLPI para la gestión de tickets.</li>
            <li data-reveal-line>Diseñar y optimizar procedimientos almacenados en SQL Server.</li>
          </ul>
        </article>

        <article class="work-item">
          <h3 data-reveal-line>Administrador de sistemas</h3>
          <p class="work-meta" data-reveal-line>Enrique Remmele S.A.C.I / Septiembre de 2025 - Mayo de 2026</p>
          <ul class="work-responsibilities">
            <li data-reveal-line>Gestionar permisos y perfiles de más de 100 usuarios en el ERP.</li>
            <li data-reveal-line>Instalar y configurar servidores Windows Server y Linux.</li>
            <li data-reveal-line>Instalar ERP y complementos en estaciones de trabajo nuevas.</li>
          </ul>
        </article>

        <article class="work-item">
          <h3 data-reveal-line>Atención al usuario</h3>
          <p class="work-meta" data-reveal-line>Mango Payment S.A / Mayo de 2024 - Julio de 2025</p>
          <ul class="work-responsibilities">
            <li data-reveal-line>Resolver más de 50 casos diarios mediante atención vía chat.</li>
            <li data-reveal-line>Ejecutar procesos de KYC en registros de nuevos usuarios.</li>
            <li data-reveal-line>Identificar y reportar bugs técnicos al equipo de desarrollo.</li>
          </ul>
        </article>
      </div>
      <div id="projects" class="project-section">
        <h3 class="section-subheading" data-reveal-line>Proyectos</h3>
        <ProjectCard
          name="Aeroctalia"
          description="Configuración de escritorio Hyprland para Arch Linux: Hyprland, Noctalia y Kvantum."
          href="https://github.com/patient-c/Aeroctalia"
          preview-src="/projects/aeroctalia.jpg"
        />
      </div>
    </div>
  </section>
  <section
    id="contact"
    class="page-section content-section"
    aria-labelledby="contact-title"
  >
    <div class="section-content">
      <h2 id="contact-title" class="section-heading">Contacto</h2>
      <p><a href="mailto:rolirotela@gmail.com">rolirotela@gmail.com</a></p>
    </div>
  </section>
</template>
