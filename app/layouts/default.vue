<script setup lang="ts">
useLenis()
</script>

<template>
  <div class="site-shell">
    <header class="site-header">
      <a class="site-brand" href="#hero">Rolando Rotela</a>
      <nav class="site-nav" aria-label="Navegación principal">
        <a href="#about"><span class="site-nav-number">[01]</span> sobre mí</a>
        <a href="#work"><span class="site-nav-number">[02]</span> trabajo</a>
        <a href="#contact"><span class="site-nav-number">[03]</span> contacto</a>
      </nav>
    </header>

    <main id="main-content" class="site-main">
      <slot />
    </main>

    <footer class="site-footer">
      <span>[ fin de la página ]</span>
    </footer>
  </div>
</template>
