import { defineEventHandler, setResponseHeader } from 'h3'

export default defineEventHandler((event) => {
  const siteUrl = useRuntimeConfig(event).public.siteUrl.replace(/\/+$/, '')
  setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8')

  return `User-agent: *
Allow: /
Sitemap: ${siteUrl}/sitemap.xml
`
})
