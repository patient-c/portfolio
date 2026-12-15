export function useLenis(): void {
  let isUnmounted = false
  let cleanup: (() => void) | undefined

  onMounted(async () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
      import('lenis'),
      import('gsap'),
      import('gsap/ScrollTrigger')
    ])

    if (isUnmounted) {
      return
    }

    gsap.registerPlugin(ScrollTrigger)

    const lenis = new Lenis()
    const updateScrollTrigger = () => ScrollTrigger.update()
    const updateLenis = (time: number) => lenis.raf(time * 1000)

    lenis.on('scroll', updateScrollTrigger)
    gsap.ticker.add(updateLenis)

    cleanup = () => {
      gsap.ticker.remove(updateLenis)
      lenis.off('scroll', updateScrollTrigger)
      lenis.destroy()
    }
  })

  onBeforeUnmount(() => {
    isUnmounted = true
    cleanup?.()
  })
}
