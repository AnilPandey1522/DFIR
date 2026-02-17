import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,      // <--- CHANGED THIS TO 5173
    strictPort: true, // This ensures it fails if the port is busy, rather than guessing
    watch: {
      usePolling: true
    }
  }
})