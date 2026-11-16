import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // En desarrollo las llamadas a /integrador van al backend de Spring Boot, así el navegador
    // las ve como del mismo origen y no depende de la configuración de CORS ni del puerto de Vite.
    proxy: {
      '/integrador': 'http://localhost:8080',
    },
  },
})
