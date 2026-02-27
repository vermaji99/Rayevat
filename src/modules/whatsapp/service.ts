import { db } from '../../storage/db'
import { WhatsAppOutput, WhatsAppOutputT, WhatsAppRequestT } from '../../domain/schemas'
import { logAI } from '../../infra/logger'

function detectIntent(msg: string) {
  const t = msg.toLowerCase()
  if (/(refund|chargeback|legal|lawyer|escalate)/.test(t)) return 'refund_or_escalation'
  if (/(order|status|tracking|shipment|delivery)/.test(t)) return 'order_status'
  if (/(return policy|return|exchange)/.test(t)) return 'return_policy'
  return 'general_support'
}

export function handleWhatsApp(req: WhatsAppRequestT, promptText?: string): WhatsAppOutputT {
  const intent = detectIntent(req.customer_message)
  let priority: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW'
  let requiresHuman = false
  if (intent === 'refund_or_escalation') {
    priority = 'HIGH'
    requiresHuman = true
  } else if (intent === 'order_status') {
    priority = 'MEDIUM'
  }
  let message = 'Thank you for reaching out. How can we assist you today?'
  if (intent === 'order_status') {
    message = 'Please share your order ID to check the latest status.'
  } else if (intent === 'return_policy') {
    message = req.return_policy_text
      ? req.return_policy_text
      : 'You can initiate returns within 7 days for unused items in original packaging.'
  } else if (intent === 'refund_or_escalation') {
    message =
      'We are prioritizing your request. A support specialist will contact you shortly to assist with your refund or escalation.'
  }
  const output: WhatsAppOutputT = {
    intent_detected: intent,
    response_message: message,
    priority_level: priority,
    requires_human_escalation: requiresHuman
  }
  const prompt =
    promptText ??
    JSON.stringify({
      module: 'whatsapp-support',
      strategy: 'rules-intents',
      request: req
    })
  logAI({
    module: 'whatsapp-support',
    model: 'heuristic-v1',
    prompt,
    response: JSON.stringify(output),
    status: 'success'
  })
  const ins = db.prepare(
    'INSERT INTO ai_conversations(user_ref, message, intent, response, priority_level, requires_human) VALUES (?, ?, ?, ?, ?, ?)'
  )
  ins.run(req.user_ref ?? null, req.customer_message, output.intent_detected, output.response_message, output.priority_level, output.requires_human_escalation ? 1 : 0)
  WhatsAppOutput.parse(output)
  return output
}
