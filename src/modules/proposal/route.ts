import { Router } from 'express'
import { ProposalRequest } from '../../domain/schemas'
import { generateProposalAndStore } from './service'
import { buildModule2Prompt } from '../../prompts/production'
import { db } from '../../storage/db'

export const proposalRouter = Router()

proposalRouter.post('/', (req, res) => {
  const parsed = ProposalRequest.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid_input', details: parsed.error.flatten() })
    return
  }
  try {
    const products = db.prepare('SELECT id, name, price FROM products').all()
    const { system, user } = buildModule2Prompt({
      industry: 'general',
      eventType: 'general',
      budget: parsed.data.budget,
      goals: parsed.data.preferences?.filters?.join(', ') ?? 'general sustainability',
      productsJson: JSON.stringify(products, null, 2)
    })
    const promptText = `System:\n${system}\n\nUser:\n${user}`
    const out = generateProposalAndStore(parsed.data, promptText)
    const rec = out.allocation.map((a) => ({
      product_name: a.name,
      quantity: a.quantity,
      unit_price: a.unitPrice,
      total_price: a.lineTotal,
      reason_for_selection: out.impactSummary.themes.join(', ')
    }))
    const resp = {
      recommended_products: rec,
      budget_summary: {
        total_budget: out.budget,
        allocated_budget: out.totalCost,
        remaining_budget: Number((out.budget - out.totalCost).toFixed(2))
      },
      impact_positioning: {
        plastic_reduction_estimate: parsed.data.preferences?.filters?.includes('plastic-free')
          ? 'Likely plastic reduction via plastic-free selections'
          : 'General reduction through reusable and low-waste items',
        carbon_reduction_note: 'Preference for durable/reusable items reduces embodied emissions over time',
        brand_positioning_summary: out.impactSummary.statement
      }
    }
    res.json(resp)
  } catch (e) {
    res.status(500).json({ error: 'internal_error' })
  }
})
