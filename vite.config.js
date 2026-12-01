import { defineConfig } from 'vite'

// host 0.0.0.0 + allowedHosts true keeps the sandbox preview proxy working
export default defineConfig({
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
})
