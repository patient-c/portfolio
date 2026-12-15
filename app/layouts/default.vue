<script setup lang="ts">
import { ref } from 'vue'

const asciiTransition = ref<{
  navigateToSection: (hash: string) => Promise<void>
} | null>(null)

useLenis()

function navigateToSection(hash: string): void {
  const transition = asciiTransition.value
  if (!transition) {
    throw new Error('The ASCII page transition is unavailable.')
  }
  void transition.navigateToSection(hash)
}
</script>

<template>
  <a class="skip-link" href="#main-content">Saltar al contenido principal</a>
  <div class="site-shell">
    <header class="site-header">
      <a class="site-brand" href="#hero">Rolando Rotela</a>
      <FullscreenMenu @navigate="navigateToSection" />
    </header>

    <main id="main-content" class="site-main" tabindex="-1">
      <slot />
    </main>

    <footer class="site-footer">
      <span>[ fin de la página ]</span>
    </footer>
  </div>
  <AsciiTransition ref="asciiTransition" />
</template>
