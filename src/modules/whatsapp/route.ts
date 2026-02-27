import { Router } from 'express'
import { WhatsAppRequest } from '../../domain/schemas'
import { handleWhatsApp } from './service'
import { buildModule4Prompt } from '../../prompts/production'

export const whatsappRouter = Router()

whatsappRouter.post('/', (req, res) => {
  const parsed = WhatsAppRequest.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid_input', details: parsed.error.flatten() })
    return
  }
  try {
    const r = parsed.data
    const { system, user } = buildModule4Prompt({
      customerMessage: r.customer_message,
      orderDataJson: r.order_data_json ? JSON.stringify(r.order_data_json, null, 2) : undefined,
      returnPolicyText: r.return_policy_text
    })
    const promptText = `System:\n${system}\n\nUser:\n${user}`
    const out = handleWhatsApp(r, promptText)
    res.json(out)
  } catch {
    res.status(500).json({ error: 'internal_error' })
  }
})
