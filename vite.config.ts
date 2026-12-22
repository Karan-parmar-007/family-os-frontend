import { defineConfig, loadEnv } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

// Where /api/auth (SSO) and /api/familyos (this app's API) are forwarded in
// dev. Set FAMILYOS_AUTH_PROXY / FAMILYOS_API_PROXY in .env.local when the
// local ports differ; a wrong target shows up as "signed out" on every page.
const fileEnv = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '')
const authTarget =
  process.env.FAMILYOS_AUTH_PROXY ||
  fileEnv.FAMILYOS_AUTH_PROXY ||
  'http://localhost:8000'
const apiTarget =
  process.env.FAMILYOS_API_PROXY ||
  fileEnv.FAMILYOS_API_PROXY ||
  'http://localhost:8003'
// Server-side rendering reads these from the process, not from Vite's env.
// (Assigning undefined to process.env would store the text "undefined".)
for (const key of ['API_BASE_URL', 'APP_URL'] as const) {
  if (!process.env[key] && fileEnv[key]) process.env[key] = fileEnv[key]
}

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  server: {
    port: 1577,
    strictPort: true,
    proxy: {
      '/api/auth': {
        target: authTarget,
        changeOrigin: true,
      },
      '/api/familyos': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
  plugins: [
    nitro({
      devProxy: {
        // Nitro matches these exactly. The wildcard is what forwards
        // /api/auth/session and /api/familyos/* the way Caddy does in prod.
        '/api/auth': {
          target: authTarget,
          changeOrigin: true,
        },
        '/api/auth/**': {
          target: authTarget,
          changeOrigin: true,
        },
        '/api/familyos': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/api/familyos/**': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
      rollupConfig: { external: [/^@sentry\//] },
    }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
})

export default config
