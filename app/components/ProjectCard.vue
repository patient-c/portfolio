<script setup lang="ts">
defineProps<{
  name: string
  description: string
  href: string
}>()
</script>

<template>
  <article class="project-card" data-enter>
    <span class="project-card__number" aria-hidden="true">[01]</span>
    <div class="project-card__details">
      <div class="project-card__heading">
        <h4 class="project-card__title">{{ name }}</h4>
        <span class="project-card__platform">GitHub</span>
      </div>
      <p class="project-card__description">{{ description }}</p>
      <a :href="href" target="_blank" rel="noopener noreferrer">
        Ver proyecto en GitHub
      </a>
    </div>
  </article>
</template>
