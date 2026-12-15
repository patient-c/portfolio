# Project: ASCII creative developer portfolio

## Goal
Personal portfolio inspired by the motion design of makemepulse.com and the
ASCII/terminal aesthetic of ascii-magic.com. Content source of truth: docs/cv.md.
Never invent experience, projects, dates or links. If data is missing, use a
clearly marked TODO placeholder.

## Stack
- Nuxt 3 + TypeScript (strict), static generation (nuxt generate)
- GSAP + ScrollTrigger for animation, Lenis for smooth scroll
- Three.js + `postprocessing` for the WebGL ASCII effect
- Plain CSS with custom properties (no UI frameworks, no Tailwind)

## Design tokens (use ONLY these)
- --bg: #000000
- --fg: #B7F076
- --fg-dim: rgba(183, 240, 118, 0.55)
- --fg-faint: rgba(183, 240, 118, 0.15)
- Font: monospace only (JetBrains Mono, self-hosted, with system monospace fallback)
- No other colors, no gradients, no shadows, no border-radius > 2px.
- Inverted style (black text on #B7F076 background) for buttons and ::selection.

## Code rules
- Code, comments, variable names and commits in English. UI copy in Spanish
  unless told otherwise.
- Vue 3 `<script setup lang="ts">`. Composables in /composables, one per concern
  (useLenis, useScrollReveal, useAsciiCanvas).
- Every animation must be created inside onMounted and cleaned up in
  onBeforeUnmount (gsap.context().revert(), kill ScrollTriggers, cancel rAF,
  dispose Three.js geometries/materials/renderer).
- Respect `prefers-reduced-motion`: disable scroll hijacking, loops and heavy
  effects, and show a static version.
- Keep real content as semantic HTML text (h1, nav, a, p). Canvas is decoration only.
- Performance: cap devicePixelRatio at 2, pause rendering when off-screen
  (IntersectionObserver), lazy-load Three.js, avoid layout thrashing.
- Mobile: fall back to a lighter effect (Canvas 2D or static) on low-end devices.
- Add dependencies only when necessary and tell me why. Pin versions.

## Workflow
- Work in small steps. Before big changes, propose a plan and wait for approval.
- After each change, run `npm run build` and fix errors before finishing.
- Do not rewrite files that are unrelated to the task.