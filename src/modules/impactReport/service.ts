import { db } from '../../storage/db'
import { ImpactOutput, ImpactOutputT, ImpactRequestT } from '../../domain/schemas'
import { logAI } from '../../infra/logger'

export function generateImpactAndStore(req: ImpactRequestT, promptText?: string): ImpactOutputT {
  const perItemPlastic = req.plasticWeightEstimatePerItemGrams
  const totalItems = req.products.reduce((s, p) => s + p.quantity, 0)
  const plasticSaved = Number((perItemPlastic * totalItems).toFixed(2))
  const distance = req.distanceKmSaved ?? 0
  const massKg = plasticSaved / 1000
  const transportFactor = 0.00015
  const carbonAvoided = Number((massKg * distance * transportFactor * 1000).toFixed(3)) / 1000
  const localImpact =
    distance > 0
      ? `Local sourcing reduced transport distance by ${distance} km`
      : 'No local sourcing distance provided'
  const statement = `Estimated plastic saved: ${plasticSaved} g, carbon avoided: ${carbonAvoided} kg CO2. ${localImpact}.`
  const output: ImpactOutputT = {
    plastic_saved_grams: plasticSaved,
    carbon_avoided_kg: carbonAvoided,
    local_sourcing_impact: localImpact,
    impact_statement: statement
  }
  const prompt =
    promptText ??
    JSON.stringify({
      module: 'impact-report',
      strategy: 'rules-estimation',
      request: req
    })
  logAI({
    module: 'impact-report',
    model: 'heuristic-v1',
    prompt,
    response: JSON.stringify(output),
    status: 'success'
  })
  const ins = db.prepare(
    'INSERT INTO impact_reports(request_payload, plastic_saved_grams, carbon_avoided_kg, local_sourcing_impact, impact_statement) VALUES (?, ?, ?, ?, ?)'
  )
  ins.run(
    JSON.stringify(req),
    output.plastic_saved_grams,
    output.carbon_avoided_kg,
    output.local_sourcing_impact,
    output.impact_statement
  )
  ImpactOutput.parse(output)
  return output
}
