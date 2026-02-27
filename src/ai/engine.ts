import { z } from 'zod'
import { logAI } from '../infra/logger'
import OpenAI from 'openai'

type EngineResult<T> = { ok: true; data: T } | { ok: false; error: string }

async function callOpenAIJSON(system: string, user: string) {
  const client = new OpenAI({ apiKey: process.env.AI_API_KEY })
  const resp = await client.responses.create({
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    input: [
      {
        role: 'system',
        content: system
      },
      {
        role: 'user',
        content: user
      }
    ],
    response_format: { type: 'json_object' }
  })
  const text = resp.output_text
  return text
}

export async function generateJSON<T>({
  module,
  system,
  user,
  schema
}: {
  module: string
  system: string
  user: string
  schema: z.ZodType<T>
}): Promise<EngineResult<T>> {
  const start = Date.now()
  const provider = process.env.AI_PROVIDER
  if (provider === 'openai' && process.env.AI_API_KEY) {
    let lastError: string | undefined
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const responseText = await callOpenAIJSON(system, user)
        const parsed = schema.parse(JSON.parse(responseText))
        logAI({
          module,
          model: process.env.AI_MODEL || 'gpt-4o-mini',
          prompt: `System:\n${system}\n\nUser:\n${user}`,
          response: JSON.stringify(parsed),
          status: 'success',
          latencyMs: Date.now() - start
        })
        return { ok: true, data: parsed }
      } catch (e) {
        lastError = e instanceof Error ? e.message : String(e)
        continue
      }
    }
    logAI({
      module,
      model: process.env.AI_MODEL || 'gpt-4o-mini',
      prompt: `System:\n${system}\n\nUser:\n${user}`,
      response: undefined,
      status: 'error',
      latencyMs: Date.now() - start,
      error: lastError
    })
    return { ok: false, error: lastError || 'openai_error' }
  }
  try {
    const parsed = schema.parse(JSON.parse(user))
    logAI({
      module,
      model: 'deterministic-fallback',
      prompt: `System:\n${system}\n\nUser:\n${user}`,
      response: JSON.stringify(parsed),
      status: 'success',
      latencyMs: Date.now() - start
    })
    return { ok: true, data: parsed }
  } catch (e) {
    logAI({
      module,
      model: 'deterministic-fallback',
      prompt: `System:\n${system}\n\nUser:\n${user}`,
      response: undefined,
      status: 'error',
      latencyMs: Date.now() - start,
      error: e instanceof Error ? e.message : String(e)
    })
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}
