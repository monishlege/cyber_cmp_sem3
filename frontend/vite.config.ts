import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const frontendRoot = fileURLToPath(new URL('.', import.meta.url))

function localApiPlugin(): Plugin {
  return {
    name: 'bhashashield-local-api',
    configureServer(server) {
      server.middlewares.use('/api/health', (req, res) => {
        res.setHeader('Cache-Control', 'no-store')
        res.setHeader('X-Content-Type-Options', 'nosniff')
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        if (req.method !== 'GET') {
          res.setHeader('Allow', 'GET')
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }
        res.statusCode = 200
        res.end(JSON.stringify({ status: 'ok', analysis: 'on-device', storage: 'local-only', apiKeysRequired: false }))
      })
    },
  }
}

export default defineConfig({
  root: frontendRoot,
  plugins: [react(), localApiPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
})
