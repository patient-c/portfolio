import { onBeforeUnmount, onMounted, type Ref } from 'vue'

export function useScrollReveal(targets: Ref<HTMLElement | null>[]): void {
  let isUnmounted = false
  let revertContext: (() => void) | undefined

  onMounted(async () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const { gsap } = await import('gsap')

    if (isUnmounted) {
      return
    }

    const context = gsap.context(() => {
      for (const target of targets) {
        const section = target.value
        if (!section) {
          continue
        }

        const lines = section.querySelectorAll<HTMLElement>('[data-reveal-line]')
        if (lines.length === 0) {
          continue
        }

        gsap.set(lines, { opacity: 0, y: 16 })

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            once: true
          }
        })
        timeline.addLabel('reveal')
        timeline.to(lines, {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.04,
          ease: 'power3.out'
        }, 'reveal')
      }
    })

    revertContext = () => context.revert()
  })

  onBeforeUnmount(() => {
    isUnmounted = true
    revertContext?.()
  })
}
