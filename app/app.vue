<script setup lang="ts">
const siteUrl = useRuntimeConfig().public.siteUrl.replace(/\/+$/, '')
const pageTitle = 'Rolando Rotela | Desarrollador BackEnd Jr'
const pageDescription = 'Desarrollador BackEnd Jr con experiencia en ERP, GLPI y procedimientos almacenados en SQL Server.'
const shareImage = `${siteUrl}/og.png`

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  robots: 'index, follow',
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogType: 'website',
  ogUrl: `${siteUrl}/`,
  ogSiteName: 'Rolando Rotela',
  ogLocale: 'es_PY',
  ogImage: shareImage,
  ogImageAlt: 'Rolando Rotela, Desarrollador BackEnd Jr',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageType: 'image/png',
  twitterCard: 'summary_large_image',
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
  twitterImage: shareImage
})

useHead({
  link: [{
    rel: 'canonical',
    href: `${siteUrl}/`
  }]
})
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
