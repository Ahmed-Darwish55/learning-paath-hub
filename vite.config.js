import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' keeps every path relative, so the same build works on GitHub Pages,
// any static host, or a sub-folder.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 900,
    rollupOptions: { output: { manualChunks: { gsap: ['gsap'], echarts: ['echarts/core', 'echarts/charts', 'echarts/components', 'echarts/renderers'] } } }
  }
})
