import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En producción la app vive en https://surge00n.github.io/SoundSwipe/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/SoundSwipe/' : '/',
  plugins: [react()],
  server: { port: 5173, host: true },
}))
