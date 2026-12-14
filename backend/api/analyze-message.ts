import { analyzeMessage } from '../../frontend/src/lib/security'
import { allowPost, readText, type FunctionRequest, type FunctionResponse } from '../lib/api-http'

export default function handler(req: FunctionRequest, res: FunctionResponse) {
  if (!allowPost(req, res)) return
  const message = readText(req.body, 'message', 20000)
  if (message === null) {
    res.status(400).json({ error: 'Provide a message string no longer than 20000 characters.' })
    return
  }
  res.status(200).json({ analysis: analyzeMessage(message) })
}
