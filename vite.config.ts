import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // The public copy lives in a subfolder of its address.
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: { input: ['index.html', 'impressum.html', 'datenschutz.html'] },
  },
})
