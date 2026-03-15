import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react()],
  optimizeDeps: {
    include: ['mapbox-gl'],
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://mycircuitlive.ct.ws',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
