export type FunctionRequest = {
  method?: string
  body?: unknown
}

export type FunctionResponse = {
  setHeader(name: string, value: string): void
  status(code: number): FunctionResponse
  json(body: unknown): void
}

export function allowPost(req: FunctionRequest, res: FunctionResponse): boolean {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.method === 'POST') return true
  res.setHeader('Allow', 'POST')
  res.status(405).json({ error: 'Method not allowed' })
  return false
}

export function readText(body: unknown, key: string, maxLength: number): string | null {
  if (!body || typeof body !== 'object') return null
  const value = (body as Record<string, unknown>)[key]
  return typeof value === 'string' && value.length <= maxLength ? value : null
}
