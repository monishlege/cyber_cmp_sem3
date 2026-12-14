import { analyzeUrl } from '../../frontend/src/lib/url-analyzer'
import { allowPost, readText, type FunctionRequest, type FunctionResponse } from '../lib/api-http'

export default function handler(req: FunctionRequest, res: FunctionResponse) {
  if (!allowPost(req, res)) return
  const url = readText(req.body, 'url', 4096)
  if (!url?.trim()) {
    res.status(400).json({ error: 'Provide a URL string no longer than 4096 characters.' })
    return
  }
  const analysis = analyzeUrl(url)
  if (!analysis.normalizedUrl) {
    res.status(400).json({ error: 'Provide a valid HTTP or HTTPS URL.' })
    return
  }
  res.status(200).json({ analysis })
}
