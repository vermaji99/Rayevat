import { db } from '../storage/db'

export function logAI(entry: {
  module: string
  model?: string
  prompt: string
  response?: string
  status: 'success' | 'error'
  latencyMs?: number
  error?: string
}) {
  const stmt = db.prepare(
    'INSERT INTO ai_logs(module, model, prompt, response, status, latency_ms, error) VALUES (?, ?, ?, ?, ?, ?, ?)'
  )
  stmt.run(
    entry.module,
    entry.model ?? null,
    entry.prompt,
    entry.response ?? null,
    entry.status,
    entry.latencyMs ?? null,
    entry.error ?? null
  )
}
