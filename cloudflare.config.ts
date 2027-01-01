import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'render-md',
    compatibilityDate: '2026-09-01',
    entrypoint: '@tanstack/react-start/server-entry',
    previewUrls: true,
    observability: {
      enabled: true,
      headSamplingRate: 1,
      traces: {
        enabled: true,
      },
    },
    domains: ['render-md.com', 'www.render-md.com'],
  },
})
