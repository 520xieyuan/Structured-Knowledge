import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3008, // 👈 You can change the port here (e.g. 3000)
    host: true, // Listen on all addresses (optional)
    allowedHosts: [
      'mud.seeyouatwork.top'
    ]
  }
})
