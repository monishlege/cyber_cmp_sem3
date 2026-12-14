type HealthResponse = {
  setHeader(name: string, value: string): void
  status(code: number): HealthResponse
  json(body: unknown): void
}

export default function handler(_req: unknown, res: HealthResponse) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.status(200).json({ status: 'ok', analysis: 'built-in', storage: 'none', apiKeysRequired: false })
}
