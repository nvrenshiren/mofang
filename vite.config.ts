import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const appEnv = process.env.APP_ENV || 'local'
if (!['local', 'dev', 'prod'].includes(appEnv)) throw new Error('APP_ENV 必须是 local、dev 或 prod')

// Vite 7 配置 —— 默认 target 是 baseline-widely-available,符合"现代浏览器"定位
export default defineConfig({
  define: { 'import.meta.env.APP_ENV': JSON.stringify(appEnv) },
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    sourcemap: true,
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
    chunkSizeWarningLimit: 800,
  },
})
