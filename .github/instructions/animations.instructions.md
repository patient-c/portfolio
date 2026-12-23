---
applyTo: "**/*.vue,**/composables/**/*.ts"
---
# Animation guidelines
- Use GSAP timelines with named labels; default ease "power3.out", durations 0.6-1.2s.
- Animate only transform and opacity. Never animate width/height/top/left.
- Text reveals: split by lines/chars, stagger 0.02-0.05s. A "scramble" effect with
  characters from the ASCII ramp ( .:-=+*#%@ ) is the signature look.
- Sync Lenis with ScrollTrigger: lenis.on('scroll', ScrollTrigger.update) and drive
  lenis.raf from gsap.ticker.
- Register plugins once, client-side only (guard with import.meta.client).
- Provide a reduced-motion branch in every composable.