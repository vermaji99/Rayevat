import { z } from 'zod'

export const ProductInput = z.object({
  productId: z.number().optional(),
  name: z.string().min(1),
  description: z.string().min(1),
  price: z.number().positive()
})

export const ClassificationOutput = z.object({
  productId: z.number(),
  primaryCategory: z.string(),
  subCategory: z.string().nullable(),
  tags: z.array(z.string()).min(5).max(10),
  sustainabilityFilters: z.array(z.string()),
  confidence: z.number().min(0).max(1)
})

export const ProposalRequest = z.object({
  budget: z.number().positive(),
  preferences: z
    .object({
      categories: z.array(z.string()).optional(),
      filters: z.array(z.string()).optional(),
      maxItems: z.number().int().positive().optional()
    })
    .optional()
})

export const ProposalOutput = z.object({
  budget: z.number(),
  totalCost: z.number(),
  allocation: z.array(
    z.object({
      productId: z.number(),
      name: z.string(),
      unitPrice: z.number(),
      quantity: z.number().int().positive(),
      lineTotal: z.number()
    })
  ),
  categoryBreakdown: z.array(
    z.object({
      category: z.string(),
      cost: z.number(),
      percentage: z.number()
    })
  ),
  impactSummary: z.object({
    themes: z.array(z.string()),
    statement: z.string()
  }),
  notes: z.array(z.string())
})

export type ProductInputT = z.infer<typeof ProductInput>
export type ClassificationOutputT = z.infer<typeof ClassificationOutput>
export type ProposalRequestT = z.infer<typeof ProposalRequest>
export type ProposalOutputT = z.infer<typeof ProposalOutput>

export const ImpactRequest = z.object({
  orderId: z.string().optional(),
  products: z.array(
    z.object({
      name: z.string(),
      quantity: z.number().int().positive(),
      weightGrams: z.number().nonnegative().optional(),
      material: z.string().optional()
    })
  ),
  plasticWeightEstimatePerItemGrams: z.number().nonnegative(),
  distanceKmSaved: z.number().nonnegative().optional()
})

export const ImpactOutput = z.object({
  plastic_saved_grams: z.number(),
  carbon_avoided_kg: z.number(),
  local_sourcing_impact: z.string(),
  impact_statement: z.string()
})

export const WhatsAppRequest = z.object({
  customer_message: z.string(),
  order_data_json: z.any().optional(),
  return_policy_text: z.string().optional(),
  user_ref: z.string().optional()
})

export const WhatsAppOutput = z.object({
  intent_detected: z.string(),
  response_message: z.string(),
  priority_level: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  requires_human_escalation: z.boolean()
})

export type ImpactRequestT = z.infer<typeof ImpactRequest>
export type ImpactOutputT = z.infer<typeof ImpactOutput>
export type WhatsAppRequestT = z.infer<typeof WhatsAppRequest>
export type WhatsAppOutputT = z.infer<typeof WhatsAppOutput>
