import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const frontendRoot = fileURLToPath(new URL('.', import.meta.url))

function localApiPlugin(): Plugin {
  return {
    name: 'bhashashield-local-api',
    configureServer(server) {
      server.middlewares.use('/api', (req, res, next) => {
        const path = req.url?.split('?', 1)[0]
        if (!path || !['/health', '/scan-url', '/analyze-message'].includes(path)) {
          next()
          return
        }

        res.setHeader('Cache-Control', 'no-store')
        res.setHeader('X-Content-Type-Options', 'nosniff')
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        if (path === '/health') {
          res.statusCode = 200
          res.end(JSON.stringify({ status: 'ok', analysis: 'built-in', storage: 'none', apiKeysRequired: false }))
          return
        }
        if (req.method !== 'POST') {
          res.setHeader('Allow', 'POST')
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        const maxBytes = path === '/scan-url' ? 16_384 : 81_920
        let body = ''
        let bytes = 0
        let tooLarge = false
        req.setEncoding('utf8')
        req.on('data', (chunk: string) => {
          bytes += new TextEncoder().encode(chunk).byteLength
          if (bytes > maxBytes) {
            tooLarge = true
            return
          }
          body += chunk
        })
        req.on('end', () => {
          if (tooLarge) {
            res.statusCode = 413
            res.end(JSON.stringify({ error: 'Request body is too large.' }))
            return
          }

          let payload: unknown
          try {
            payload = JSON.parse(body)
          } catch {
            res.statusCode = 400
            res.end(JSON.stringify({ error: 'Request body must be valid JSON.' }))
            return
          }
          if (!payload || typeof payload !== 'object') {
            res.statusCode = 400
            res.end(JSON.stringify({ error: 'Request body must be a JSON object.' }))
            return
          }

          const values = payload as Record<string, unknown>
          if (path === '/scan-url') {
            const value = values.url
            if (typeof value !== 'string' || value.length > 4096) {
              res.statusCode = 400
              res.end(JSON.stringify({ error: 'Provide a URL string no longer than 4096 characters.' }))
              return
            }
            void server.ssrLoadModule('/src/lib/url-analyzer.ts').then((modules) => {
              const analyze = modules.analyzeUrl as (input: string) => Record<string, unknown> & { normalizedUrl: string | null }
              const analysis = analyze(value)
              if (!analysis.normalizedUrl) {
                res.statusCode = 400
                res.end(JSON.stringify({ error: 'Provide a valid HTTP or HTTPS URL.' }))
                return
              }
              res.statusCode = 200
              res.end(JSON.stringify({ analysis }))
            }).catch(next)
            return
          }

          const message = values.message
          if (typeof message !== 'string' || message.length > 20000) {
            res.statusCode = 400
            res.end(JSON.stringify({ error: 'Provide a message string no longer than 20000 characters.' }))
            return
          }
          void server.ssrLoadModule('/src/lib/security.ts').then((modules) => {
            const analyze = modules.analyzeMessage as (input: string) => unknown
            res.statusCode = 200
            res.end(JSON.stringify({ analysis: analyze(message) }))
          }).catch(next)
        })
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
