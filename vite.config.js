import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Прокси нужен, только если VITE_API_URL относительный (/api/v1):
// тогда запросы /api и /media идут на бэкенд из VITE_PROXY_TARGET и CORS не мешает.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000'
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': { target, changeOrigin: true },
        '/media': { target, changeOrigin: true },
      },
    },
  }
})
