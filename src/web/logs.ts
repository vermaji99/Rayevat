import { Router } from 'express'
import { db } from '../storage/db'

export const logsRouter = Router()

logsRouter.get('/', (req, res) => {
  const limit = Math.min(parseInt(String(req.query.limit ?? '50'), 10) || 50, 200)
  const rows = db
    .prepare(
      'SELECT id, module, model, prompt, response, status, latency_ms as latencyMs, error, created_at as createdAt FROM ai_logs ORDER BY id DESC LIMIT ?'
    )
    .all(limit)
  res.json({ items: rows })
})
