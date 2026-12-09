import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// base './' → funciona en la raíz y en subcarpetas (p. ej. GitHub Pages /toldos/)
export default defineConfig({ base: './', plugins: [react()] })
