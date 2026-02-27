import { Router } from 'express'
import { ProductInput } from '../../domain/schemas'
import { classifyAndStore } from './service'
import { buildModule1Prompt } from '../../prompts/production'

export const categoryTagRouter = Router()

categoryTagRouter.post('/', (req, res) => {
  const parsed = ProductInput.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid_input', details: parsed.error.flatten() })
    return
  }
  try {
    const p = parsed.data
    const { system, user } = buildModule1Prompt({
      title: p.name,
      description: p.description,
      material: undefined,
      certifications: undefined,
      origin: undefined
    })
    const promptText = `System:\n${system}\n\nUser:\n${user}`
    const out = classifyAndStore(p, promptText)
    const resp = {
      primary_category: out.primaryCategory.toLowerCase(),
      sub_category: out.subCategory ?? '',
      seo_tags: out.tags.map((t) => t.toLowerCase()),
      sustainability_filters: out.sustainabilityFilters.map((f) => f.toLowerCase()),
      confidence_score: out.confidence
    }
    res.json(resp)
  } catch (e) {
    res.status(500).json({ error: 'internal_error' })
  }
})
