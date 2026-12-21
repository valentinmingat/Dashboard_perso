import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages sert le site sous /Dashboard_perso/ (sensible à la casse).
export default defineConfig({
  base: '/Dashboard_perso/',
  plugins: [react(), tailwindcss()],
  build: {
    // Bibliothèques dans des fichiers séparés : elles restent en cache d'une mise à jour à l'autre.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'firebase', test: /node_modules[\\/](@firebase|firebase)[\\/]/ },
            { name: 'charts', test: /node_modules[\\/](recharts|d3-|victory-vendor|es-toolkit|@reduxjs|immer|reselect)/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
  test: {
    // Les dates sont calculées en heure locale : on teste à l'heure de Paris.
    env: { TZ: 'Europe/Paris' },
  },
})
