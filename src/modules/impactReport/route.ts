import { Router } from 'express'
import { ImpactRequest } from '../../domain/schemas'
import { generateImpactAndStore } from './service'
import { buildModule3Prompt } from '../../prompts/production'

export const impactRouter = Router()

impactRouter.post('/', (req, res) => {
  const parsed = ImpactRequest.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid_input', details: parsed.error.flatten() })
    return
  }
  try {
    const reqData = parsed.data
    const { system, user } = buildModule3Prompt({
      orderId: reqData.orderId,
      productDetails: JSON.stringify(reqData.products, null, 2),
      plasticWeightEstimate: reqData.plasticWeightEstimatePerItemGrams,
      distanceKm: reqData.distanceKmSaved
    })
    const promptText = `System:\n${system}\n\nUser:\n${user}`
    const out = generateImpactAndStore(reqData, promptText)
    res.json(out)
  } catch {
    res.status(500).json({ error: 'internal_error' })
  }
})
