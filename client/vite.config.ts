import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const compilerProxy = {
  target: 'https://api.onlinecompiler.io',
  changeOrigin: true,
  secure: true,
  rewrite: (path: string) => path.replace(/^\/api\/compiler/, '/api'),
}

const backendProxy = {
  target: 'http://localhost:5000',
  changeOrigin: true,
  secure: false,
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/compiler': compilerProxy,
      '/api': backendProxy,
    },
  },
  preview: {
    port: 4173,
    proxy: {
      '/api/compiler': compilerProxy,
      '/api': backendProxy,
    },
  },
})
