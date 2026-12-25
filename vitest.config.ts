import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Tests unitaires (npm run test) : composants React et, au J1, moteur de calcul.
// Exécutés dans un DOM simulé (jsdom), sans navigateur ni Supabase.
// Les tests de sécurité (tests/rls/) et de parcours (tests/e2e/) ont leur
// propre configuration.
// Même version qu'au build (vite.config.ts), pour les écrans rendus en test.
const { version } = JSON.parse(
  readFileSync(fileURLToPath(new URL('./package.json', import.meta.url)), 'utf-8'),
) as { version: string }

export default defineConfig({
  define: {
    __VERSION_APPLICATION__: JSON.stringify(version),
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    // tests/ci/ : contrôle des workflows de publication et de la configuration Cloudflare
    // (D-048, D-065), sans navigateur ni Supabase.
    include: ['src/**/*.test.{ts,tsx}', 'tests/ci/**/*.test.ts'],
    exclude: ['tests/e2e/**', 'tests/rls/**', 'node_modules/**', 'dist/**'],
    setupFiles: ['./src/test/setup.ts'],
  },
})
