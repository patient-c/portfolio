<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const sections = [
  { id: 'hero', number: '01', label: 'Inicio' },
  { id: 'about', number: '02', label: 'Sobre mí' },
  { id: 'experience', number: '03', label: 'Experiencia' },
  { id: 'contact', number: '04', label: 'Contacto' }
] as const

const experiences = [
  {
    company: 'Enrique Remmele S.A.C.I',
    period: 'May 2026 – Present',
    title: 'Desarrollador BackEnd Jr',
    location: 'Asuncion - Paraguay',
    responsibilities: [
      'Desarrollar, corregir y optimizar funcionalidades críticas para el rendimiento del ERP',
      'Implementar y administrar el sistema OpenSource GLPI para la gestión eficiente de tickets',
      'Diseñar y optimizar procedimientos almacenados en SQL Server para mejorar la integridad de datos'
    ]
  },
  {
    company: 'Enrique Remmele S.A.C.I',
    period: 'Sep 2025 – May 2026',
    title: 'Administrador De Sistemas',
    location: 'Asuncion - Paraguay',
    responsibilities: [
      'Gestionar permisos y perfiles de más de 100 usuarios en el ERP para asegurar la seguridad operativa',
      'Instalar y configurar servidores bajo entornos Windows Server y Linux',
      'Ejecutar la instalación de ERP y complementos en estaciones de trabajo nuevas'
    ]
  },
  {
    company: 'Mango Payment S.A',
    period: 'May 2024 – Jul 2025',
    title: 'Atencion al usuario',
    location: 'Asuncion - Paraguay',
    responsibilities: [
      'Resolver más de 50 casos diarios de usuarios mediante atención vía chat',
      'Ejecutar procesos de KYC en registros de nuevos usuarios',
      'Identificar y reportar bugs técnicos al equipo de desarrollo para su resolución'
    ]
  }
] as const

const languages = ['Python', 'JavaScript', 'Node.JS']
const databases = ['SQL Server', 'PostgreSQL', 'MongoDB']
const tools = ['Git', 'Jira', 'Bash', 'Github Copilot']
const spokenLanguages = ['Castellano: Nativo', 'Inglés: Nivel Pre Intermedio']

const root = ref<HTMLElement | null>(null)
const backdropCanvas = ref<HTMLCanvasElement | null>(null)
const heroCanvas = ref<HTMLCanvasElement | null>(null)
const { app: { baseURL } } = useRuntimeConfig()
const heroSrc = `${baseURL}hero.jpg`
const { status: heroStatus } = useAsciiCanvas(heroCanvas, {
  src: heroSrc,
  cellSize: 12
})
useAsciiBackdrop(backdropCanvas)

const asciiTransition = ref<{
  transitionTo: (changeScreen: () => void) => Promise<void>
} | null>(null)
const activeScreen = ref(0)
const activeExperience = ref(0)
const isDesktop = ref(false)
const isTransitioning = ref(false)
const clock = ref('--:--:--')
const clockDateTime = ref('')
const pointerVisible = ref(false)
const pointerPosition = ref({ x: 0, y: 0 })
const progressPercent = computed(() => ((activeScreen.value + 1) / sections.length) * 100)
const activeSection = computed(() => sections[activeScreen.value] ?? sections[0])
const selectedExperience = computed(() => experiences[activeExperience.value] ?? experiences[0])
const pointerStyle = computed(() => ({
  transform: `translate3d(${pointerPosition.value.x}px, ${pointerPosition.value.y}px, 0) translate(-50%, -50%)`
}))

let isUnmounted = false
let clockTimer: number | undefined
let sectionObserver: IntersectionObserver | undefined
let desktopQuery: MediaQueryList | undefined
let reduceMotionQuery: MediaQueryList | undefined
let revertAnimationContext: (() => void) | undefined
let revealTimelines: Array<{ restart: () => unknown }> = []
let allowPointerGlow = false
const revealedMobileScreens = new Set<number>()
const screenIntersectionRatios = new Map<number, number>()

onMounted(async () => {
  desktopQuery = window.matchMedia('(min-width: 64rem)')
  reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  isDesktop.value = desktopQuery.matches
  desktopQuery.addEventListener('change', onDesktopChange)

  updateClock()
  clockTimer = window.setInterval(updateClock, 1000)

  if (!reduceMotionQuery.matches && window.matchMedia('(pointer: fine)').matches) {
    allowPointerGlow = true
    window.addEventListener('pointermove', onPointerMove, { passive: true })
  }

  if (!reduceMotionQuery.matches) {
    const { gsap } = await import('gsap')
    if (isUnmounted) {
      return
    }

    const element = root.value
    if (!element) {
      throw new Error('The portfolio root element is unavailable.')
    }

    const context = gsap.context(() => {
      const panels = element.querySelectorAll<HTMLElement>('[data-screen-panel]')
      panels.forEach((panel, index) => {
        const content = panel.querySelectorAll<HTMLElement>('[data-enter]')
        const timeline = gsap.timeline({ paused: true })
        timeline.addLabel('screen-enter')
        if (content.length > 0) {
          timeline.fromTo(content, {
            opacity: 0,
            y: 14
          }, {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.04,
            ease: 'power3.out'
          }, 'screen-enter')
        }
        revealTimelines[index] = timeline
      })
    }, element)
    revertAnimationContext = () => context.revert()
    revealTimelines[0]?.restart()
  }

  if ('IntersectionObserver' in window) {
    sectionObserver = new IntersectionObserver((entries) => {
      if (isDesktop.value) {
        return
      }
      for (const entry of entries) {
        const index = Number((entry.target as HTMLElement).dataset.screenIndex)
        if (Number.isInteger(index) && index >= 0 && index < sections.length) {
          screenIntersectionRatios.set(index, entry.isIntersecting ? entry.intersectionRatio : 0)
        }
      }

      const mostVisible = [...screenIntersectionRatios.entries()]
        .sort((first, second) => second[1] - first[1])[0]
      if (!mostVisible || mostVisible[1] <= 0) {
        return
      }

      const index = mostVisible[0]
      activeScreen.value = index
      if (!reduceMotionQuery?.matches && !revealedMobileScreens.has(index)) {
        revealTimelines[index]?.restart()
        revealedMobileScreens.add(index)
      }
    }, {
      threshold: [0, 0.1, 0.3, 0.5, 1]
    })

    if (!isDesktop.value) {
      observeMobileScreens()
    }
  }
})

onBeforeUnmount(() => {
  isUnmounted = true
  if (clockTimer !== undefined) {
    window.clearInterval(clockTimer)
  }
  desktopQuery?.removeEventListener('change', onDesktopChange)
  sectionObserver?.disconnect()
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('keydown', onKeydown)
  revertAnimationContext?.()
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

async function selectScreen(index: number): Promise<void> {
  if (!Number.isInteger(index) || index < 0 || index >= sections.length) {
    return
  }

  if (!isDesktop.value) {
    const target = document.getElementById(sections[index].id)
    if (!target) {
      throw new Error(`The section "${sections[index].id}" is unavailable.`)
    }
    target.scrollIntoView({
      behavior: reduceMotionQuery?.matches ? 'auto' : 'smooth',
      block: 'start'
    })
    return
  }

  if (index === activeScreen.value || isTransitioning.value) {
    return
  }
  const transition = asciiTransition.value
  if (!transition) {
    throw new Error('The ASCII screen transition is unavailable.')
  }

  isTransitioning.value = true
  try {
    await transition.transitionTo(() => {
      activeScreen.value = index
    })
    await nextTick()
    revealTimelines[index]?.restart()
  } finally {
    isTransitioning.value = false
  }
}

function selectExperience(index: number): void {
  activeExperience.value = (index + experiences.length) % experiences.length
}

function onKeydown(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return
  }
  const target = event.target
  if (target instanceof HTMLElement && (
    target.isContentEditable
    || target.matches('input, textarea, select')
  )) {
    return
  }

  if (/^[1-4]$/.test(event.key)) {
    event.preventDefault()
    void selectScreen(Number(event.key) - 1)
    return
  }

  if (!isDesktop.value || !(target instanceof HTMLElement)) {
    return
  }

  if (target.closest('[data-experience-selector]') && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
    event.preventDefault()
    const offset = event.key === 'ArrowDown' ? 1 : -1
    const nextIndex = (activeExperience.value + offset + experiences.length) % experiences.length
    selectExperience(nextIndex)
    void nextTick().then(() => {
      root.value
        ?.querySelector<HTMLButtonElement>(`[data-experience-index="${nextIndex}"]`)
        ?.focus()
    })
    return
  }

  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
    event.preventDefault()
    const offset = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1
    const nextIndex = (activeScreen.value + offset + sections.length) % sections.length
    void selectScreen(nextIndex)
  }
}

function onDesktopChange(event: MediaQueryListEvent): void {
  isDesktop.value = event.matches
  if (event.matches) {
    sectionObserver?.disconnect()
    screenIntersectionRatios.clear()
    return
  }
  observeMobileScreens()
}

function observeMobileScreens(): void {
  screenIntersectionRatios.clear()
  root.value?.querySelectorAll<HTMLElement>('[data-screen-panel]').forEach((panel) => {
    sectionObserver?.observe(panel)
  })
}

function updateClock(): void {
  const now = new Date()
  clock.value = new Intl.DateTimeFormat('es-PY', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: 'America/Asuncion'
  }).format(now)
  clockDateTime.value = now.toISOString()
}

function onPointerMove(event: PointerEvent): void {
  if (!allowPointerGlow) {
    return
  }
  pointerPosition.value = { x: event.clientX, y: event.clientY }
  pointerVisible.value = true
}
</script>

<template>
  <div
    ref="root"
    class="portfolio"
    :class="{ 'portfolio--desktop': isDesktop }"
  >
    <canvas ref="backdropCanvas" class="ascii-backdrop" aria-hidden="true" />
    <div
      class="cursor-glow"
      :class="{ 'cursor-glow--visible': pointerVisible }"
      :style="pointerStyle"
      aria-hidden="true"
    />

    <div class="hud-frame" aria-hidden="true">
      <i v-for="corner in 4" :key="corner" class="hud-frame__corner" />
    </div>

    <header class="hud-top">
      <a class="site-brand" href="#hero" @click.prevent="selectScreen(0)">Rolando Rotela</a>
      <nav class="screen-nav" aria-label="Secciones">
        <a
          v-for="(section, index) in sections"
          :key="section.id"
          class="screen-nav__link"
          :class="{ 'screen-nav__link--active': activeScreen === index }"
          :href="`#${section.id}`"
          :aria-current="activeScreen === index ? 'page' : undefined"
          :data-screen-index="index"
          @click.prevent="selectScreen(index)"
        >
          <span>[{{ section.number }}]</span> {{ section.label }}
        </a>
      </nav>
      <time class="hud-clock" :datetime="clockDateTime">{{ clock }} / PY</time>
    </header>

    <aside class="section-indicator" aria-label="Navegación por sección">
      <span class="section-indicator__count">{{ activeSection.number }} / 04</span>
      <ol>
        <li v-for="(section, index) in sections" :key="section.id">
          <button
            type="button"
            class="section-indicator__button"
            :class="{ 'section-indicator__button--active': activeScreen === index }"
            :aria-label="`Ir a ${section.label}`"
            :aria-current="activeScreen === index ? 'step' : undefined"
            @click="selectScreen(index)"
          >
            {{ section.number }}
          </button>
        </li>
      </ol>
    </aside>

    <main id="main-content" class="screen-stage" tabindex="-1">
      <section
        id="hero"
        class="screen screen--hero"
        :class="{ 'screen--active': activeScreen === 0 }"
        :aria-hidden="isDesktop && activeScreen !== 0"
        :inert="isDesktop && activeScreen !== 0"
        aria-labelledby="hero-title"
        data-screen-panel
        data-screen-index="0"
      >
        <div class="hero-copy">
          <p class="eyebrow" data-enter>[ Rolando Rotela ]</p>
          <h1 id="hero-title" class="hero-title" data-enter>
            <ScrambleText text="Rolando Rotela" />
          </h1>
          <p class="hero-role" data-enter>Desarrollador BackEnd Jr</p>
          <p class="hero-tagline" data-enter>
            <ScrambleText text="Python / JavaScript / Node.JS / SQL Server / PostgreSQL / MongoDB" />
          </p>
          <div class="hero-actions" data-enter>
            <a class="button" href="#experience" @click.prevent="selectScreen(2)">Ver experiencia</a>
            <a class="button button--outline" href="#contact" @click.prevent="selectScreen(3)">Contacto</a>
          </div>
        </div>
        <div class="hero-visual" aria-hidden="true" data-enter>
          <img
            :src="heroSrc"
            alt=""
            class="hero-visual__fallback"
            :class="{ 'hero-visual__fallback--visible': heroStatus === 'error' }"
          >
          <canvas ref="heroCanvas" class="hero-visual__canvas" />
          <span class="hero-visual__label">[ ASCII / 01 ]</span>
        </div>
      </section>

      <section
        id="about"
        class="screen screen--about"
        :class="{ 'screen--active': activeScreen === 1 }"
        :aria-hidden="isDesktop && activeScreen !== 1"
        :inert="isDesktop && activeScreen !== 1"
        aria-labelledby="about-title"
        data-screen-panel
        data-screen-index="1"
      >
        <div class="about-profile" data-enter>
          <p class="eyebrow">[ 02 / perfil ]</p>
          <h2 id="about-title" class="screen-title">Sobre mí</h2>
          <div class="profile-terminal">
            <div class="profile-terminal__bar"><span>Rolando Rotela</span><span>[ perfil ]</span></div>
            <dl class="profile-data">
              <div><dt>Rol</dt><dd>Desarrollador BackEnd Jr</dd></div>
              <div><dt>Lenguajes</dt><dd>Python, JavaScript, Node.JS</dd></div>
              <div><dt>Bases de datos</dt><dd>SQL Server, PostgreSQL, MongoDB</dd></div>
              <div><dt>Herramientas</dt><dd>Git, Jira, Bash, Github Copilot</dd></div>
            </dl>
            <span class="terminal-cursor" aria-hidden="true" />
          </div>
        </div>

        <div class="about-skills" data-enter>
          <p class="eyebrow">[ stack / idiomas ]</p>
          <h3 class="screen-subtitle">Tecnologías / Herramientas</h3>
          <div class="skill-groups">
            <section class="skill-group" aria-labelledby="skill-language-title">
              <h4 id="skill-language-title">Lenguajes</h4>
              <ul class="skill-tags">
                <li v-for="item in languages" :key="item">{{ item }}</li>
              </ul>
            </section>
            <section class="skill-group" aria-labelledby="skill-database-title">
              <h4 id="skill-database-title">Bases de datos</h4>
              <ul class="skill-tags">
                <li v-for="item in databases" :key="item">{{ item }}</li>
              </ul>
            </section>
            <section class="skill-group" aria-labelledby="skill-tools-title">
              <h4 id="skill-tools-title">Tecnologías / herramientas</h4>
              <ul class="skill-tags">
                <li v-for="item in tools" :key="item">{{ item }}</li>
              </ul>
            </section>
            <section class="skill-group" aria-labelledby="spoken-language-title">
              <h4 id="spoken-language-title">Idiomas</h4>
              <ul class="skill-tags">
                <li v-for="item in spokenLanguages" :key="item">{{ item }}</li>
              </ul>
            </section>
          </div>
          <div class="mini-terminal" aria-label="Terminal">
            <p><span class="terminal-prompt">$ </span><ScrambleText text="whoami" /></p>
            <p>Rolando Rotela</p>
            <p><span class="terminal-prompt">$ </span><ScrambleText text="cat stack.txt" /></p>
            <p>Python / JavaScript / Node.JS / SQL Server / PostgreSQL / MongoDB</p>
            <span class="terminal-cursor" aria-hidden="true" />
          </div>
        </div>
      </section>

      <section
        id="experience"
        class="screen screen--experience"
        :class="{ 'screen--active': activeScreen === 2 }"
        :aria-hidden="isDesktop && activeScreen !== 2"
        :inert="isDesktop && activeScreen !== 2"
        aria-labelledby="experience-title"
        data-screen-panel
        data-screen-index="2"
      >
        <div class="experience-heading">
          <p class="eyebrow">[ 03 / trayectoria ]</p>
          <h2 id="experience-title" class="screen-title">Experiencia</h2>
        </div>
        <div class="experience-layout">
          <nav class="experience-selector" aria-label="Experiencia laboral" data-experience-selector>
            <button
              v-for="(experience, index) in experiences"
              :key="`${experience.company}-${experience.period}`"
              type="button"
              class="experience-selector__item"
              :class="{ 'experience-selector__item--active': activeExperience === index }"
              :aria-pressed="activeExperience === index"
              :data-experience-index="index"
              @click="selectExperience(index)"
            >
              <span class="experience-selector__number">[0{{ index + 1 }}]</span>
              <span class="experience-selector__title">{{ experience.title }}</span>
              <span class="experience-selector__period">{{ experience.period }}</span>
            </button>
          </nav>

          <div class="experience-detail" aria-live="polite">
            <article :key="activeExperience" class="experience-detail__content">
              <p class="eyebrow">{{ selectedExperience.company }}</p>
              <h3 class="experience-detail__title">
                <ScrambleText :text="selectedExperience.title" />
              </h3>
              <p class="experience-detail__meta">
                {{ selectedExperience.period }} / {{ selectedExperience.location }}
              </p>
              <ul class="experience-responsibilities">
                <li v-for="item in selectedExperience.responsibilities" :key="item">{{ item }}</li>
              </ul>
              <div class="experience-project">
                <p class="eyebrow">[ Proyectos ]</p>
                <ProjectCard
                  name="Aeroctalia"
                  description="Configuración de escritorio Hyprland para Arch Linux: Hyprland, Noctalia y Kvantum."
                  href="https://github.com/patient-c/Aeroctalia"
                />
              </div>
            </article>
          </div>
        </div>
      </section>

      <section
        id="contact"
        class="screen screen--contact"
        :class="{ 'screen--active': activeScreen === 3 }"
        :aria-hidden="isDesktop && activeScreen !== 3"
        :inert="isDesktop && activeScreen !== 3"
        aria-labelledby="contact-title"
        data-screen-panel
        data-screen-index="3"
      >
        <div class="contact-copy" data-enter>
          <p class="eyebrow">[ 04 / contacto ]</p>
          <h2 id="contact-title" class="contact-title">Contacto</h2>
          <p class="contact-role">Desarrollador BackEnd Jr</p>
          <a class="button contact-cta" href="mailto:rolirotela@gmail.com">rolirotela@gmail.com</a>
        </div>
        <div class="contact-details" data-enter>
          <p class="eyebrow">[ terminal / enlaces ]</p>
          <ul class="contact-list">
            <li><span>correo</span><a href="mailto:rolirotela@gmail.com">rolirotela@gmail.com</a></li>
            <li><span>teléfono</span><a href="tel:+595992492824">595 992 492 824</a></li>
            <li><span>ubicación</span><span>Villa Hayes ( Paraguay )</span></li>
            <li>
              <span>linkedin</span>
              <a href="https://www.linkedin.com/in/rolando-rotela/" target="_blank" rel="noopener noreferrer">
                linkedin.com/in/rolando-rotela/
              </a>
            </li>
            <li>
              <span>github</span>
              <a href="https://github.com/patient-c" target="_blank" rel="noopener noreferrer">
                github.com/patient-c
              </a>
            </li>
          </ul>
        </div>
      </section>
    </main>

    <footer class="hud-bottom">
      <p class="hud-status">STATUS: online <span aria-hidden="true">/</span> {{ activeSection.label }}</p>
      <div class="hud-progress" role="progressbar" :aria-valuenow="activeScreen + 1" aria-valuemin="1" aria-valuemax="4" :aria-label="`Sección ${activeSection.number} de 04`">
        <span>{{ activeSection.number }} / 04</span>
        <div class="hud-progress__track"><span :style="{ width: `${progressPercent}%` }" /></div>
      </div>
      <span class="hud-shortcuts">[ ← → ] [ 1–4 ]</span>
    </footer>

    <AsciiTransition ref="asciiTransition" />
  </div>
</template>
