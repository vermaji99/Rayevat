import { db } from '../../storage/db'
import {
  ProposalOutput,
  ProposalOutputT,
  ProposalRequestT
} from '../../domain/schemas'
import { logAI } from '../../infra/logger'

type Product = { id: number; name: string; description: string; price: number }

function fetchProducts(): Product[] {
  const stmt = db.prepare('SELECT id, name, description, price FROM products')
  return stmt.all() as Product[]
}

function matchesFilters(p: Product, filters?: string[]) {
  if (!filters || filters.length === 0) return true
  const text = `${p.name} ${p.description}`.toLowerCase()
  return filters.every((f) => text.includes(f.toLowerCase()))
}

function inferCategory(p: Product) {
  const text = `${p.name} ${p.description}`.toLowerCase()
  if (/(tea|coffee|drink)/.test(text)) return 'Food & Beverage'
  if (/(soap|shampoo|tooth|lotion|skincare)/.test(text)) return 'Personal Care'
  if (/(bottle|cup|storage|container|towel|jar)/.test(text)) return 'Home & Kitchen'
  if (/(notebook|pen|paper|envelope|folder)/.test(text)) return 'Office Supplies'
  if (/(t-shirt|hoodie|cap|bag)/.test(text)) return 'Apparel'
  if (/(detergent|cleaner|disinfectant|brush)/.test(text)) return 'Cleaning'
  if (/(box|mailer|tape|packaging)/.test(text)) return 'Packaging'
  return 'Home & Kitchen'
}

export function generateProposalAndStore(req: ProposalRequestT, promptText?: string): ProposalOutputT {
  const all = fetchProducts()
  const allowedByCategory =
    req.preferences?.categories && req.preferences.categories.length > 0
      ? all.filter((p) => req.preferences!.categories!.includes(inferCategory(p)))
      : all
  const allowed = allowedByCategory.filter((p) => matchesFilters(p, req.preferences?.filters))
  const sorted = allowed.sort((a, b) => a.price - b.price)
  const maxItems = req.preferences?.maxItems ?? 20
  const allocation: {
    productId: number
    name: string
    unitPrice: number
    quantity: number
    lineTotal: number
    category: string
  }[] = []
  let remaining = req.budget
  for (const p of sorted) {
    if (allocation.length >= maxItems) break
    if (p.price <= remaining) {
      const qty = 1
      const line = qty * p.price
      allocation.push({
        productId: p.id,
        name: p.name,
        unitPrice: p.price,
        quantity: qty,
        lineTotal: line,
        category: inferCategory(p)
      })
      remaining -= line
    }
  }
  const totalCost = Number(allocation.reduce((s, i) => s + i.lineTotal, 0).toFixed(2))
  const byCategory = new Map<string, number>()
  for (const item of allocation) {
    byCategory.set(item.category, (byCategory.get(item.category) ?? 0) + item.lineTotal)
  }
  const categoryBreakdown = Array.from(byCategory.entries()).map(([category, cost]) => ({
    category,
    cost: Number(cost.toFixed(2)),
    percentage: totalCost === 0 ? 0 : Number(((cost / totalCost) * 100).toFixed(1))
  }))
  const themes = new Set<string>()
  if (req.preferences?.filters?.includes('plastic-free')) themes.add('Plastic avoidance')
  if (req.preferences?.filters?.includes('recycled')) themes.add('Circular materials')
  if (req.preferences?.filters?.includes('compostable')) themes.add('End-of-life compostability')
  if (req.preferences?.filters?.includes('vegan')) themes.add('Animal-friendly choices')
  if (themes.size === 0) themes.add('Everyday sustainable alternatives')
  const statement = `The proposal allocates ₹${totalCost.toFixed(
    2
  )} across ${allocation.length} items prioritizing ${Array.from(themes).join(
    ', '
  )}.`
  const notes: string[] = []
  if (totalCost < req.budget) notes.push('Unused budget remains for future orders')
  if (allocation.length === 0) notes.push('No products matched preferences within budget')
  const output: ProposalOutputT = {
    budget: req.budget,
    totalCost,
    allocation: allocation.map((a) => ({
      productId: a.productId,
      name: a.name,
      unitPrice: a.unitPrice,
      quantity: a.quantity,
      lineTotal: a.lineTotal
    })),
    categoryBreakdown,
    impactSummary: { themes: Array.from(themes), statement },
    notes
  }
  const prompt = promptText ?? JSON.stringify({ module: 'proposal', strategy: 'budget-greedy', request: req })
  const response = JSON.stringify(output)
  logAI({
    module: 'proposal',
    model: 'heuristic-v1',
    prompt,
    response,
    status: 'success'
  })
  const ins = db.prepare(
    'INSERT INTO proposals(request_payload, budget, items, total_cost, category_breakdown, impact_summary, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
  )
  ins.run(
    JSON.stringify(req),
    req.budget,
    JSON.stringify(output.allocation),
    output.totalCost,
    JSON.stringify(output.categoryBreakdown),
    JSON.stringify(output.impactSummary),
    JSON.stringify(output.notes)
  )
  ProposalOutput.parse(output)
  return output
}
