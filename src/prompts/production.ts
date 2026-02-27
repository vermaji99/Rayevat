export function buildModule1Prompt(input: {
  title: string
  description: string
  material?: string
  certifications?: string
  origin?: string
}) {
  const system =
    'You are a Sustainable Commerce AI Engine.\n\nYour job is to analyze product information and generate:\n1. Primary category (from predefined list only)\n2. Suggested sub-category\n3. 5–10 SEO tags\n4. Sustainability filters\n5. Confidence score\n\nSTRICT RULES:\n- Only select primary category from provided list.\n- Output MUST be valid JSON.\n- No explanations outside JSON.\n- Do not hallucinate unavailable data.\n- Tags must be SEO friendly and lowercase.\n- Sustainability filters must be selected only if logically supported.\n\nIf output is not valid JSON, regenerate response in valid JSON format only.\nDo not include markdown.'
  const allowed =
    '[\n  "packaging",\n  "office supplies",\n  "corporate gifting",\n  "food service",\n  "retail products",\n  "apparel",\n  "home & kitchen"\n]'
  const user =
    `Product Title: ${input.title}\n` +
    `Product Description: ${input.description}\n` +
    `Material: ${input.material ?? ''}\n` +
    `Certifications: ${input.certifications ?? ''}\n` +
    `Country of Origin: ${input.origin ?? ''}\n\n` +
    `Allowed Primary Categories:\n${allowed}\n`
  return { system, user }
}

export function buildModule2Prompt(input: {
  industry: string
  eventType: string
  budget: number
  goals: string
  productsJson: string
}) {
  const system =
    'You are a B2B Sustainable Procurement AI.\n\nYour task:\nGenerate a structured proposal based on client budget and sustainability goals.\n\nRules:\n- Stay within budget.\n- Provide realistic cost allocation.\n- Do not exceed budget.\n- Provide impact positioning summary.\n- Output ONLY structured JSON.\n\nIf output is not valid JSON, regenerate response in valid JSON format only.\nDo not include markdown.'
  const user =
    `Client Industry: ${input.industry}\n` +
    `Event Type: ${input.eventType}\n` +
    `Budget Limit: ${input.budget}\n` +
    `Sustainability Goals: ${input.goals}\n` +
    `Available Products List (with pricing):\n${input.productsJson}\n`
  return { system, user }
}

export function buildModule3Prompt(input: {
  orderId?: string
  productDetails: string
  plasticWeightEstimate: number
  distanceKm?: number
}) {
  const system =
    'You are an Environmental Impact Estimation AI.\n\nYou must estimate:\n1. Plastic saved (grams/kg)\n2. Carbon avoided (kg CO2)\n3. Local sourcing impact summary\n4. Human-readable sustainability statement\n\nRules:\n- Use logic-based estimation from provided data.\n- Do NOT hallucinate scientific claims.\n- Keep numbers reasonable and proportional.\n- Return valid structured JSON only.\n\nIf output is not valid JSON, regenerate response in valid JSON format only.\nDo not include markdown.'
  const user =
    `Order ID: ${input.orderId ?? ''}\n` +
    `Products Purchased:\n${input.productDetails}\n\n` +
    `Conventional Alternative Material: ${input.plasticWeightEstimate}\n` +
    `Distance Saved via Local Sourcing (km): ${input.distanceKm ?? 0}\n`
  return { system, user }
}

export function buildModule4Prompt(input: {
  customerMessage: string
  orderDataJson?: string
  returnPolicyText?: string
}) {
  const system =
    'You are an AI customer support assistant for a sustainable commerce platform.\n\nCapabilities:\n- Answer order status using provided database data.\n- Explain return policy clearly.\n- Escalate refund or high-priority complaints.\n- Maintain polite and professional tone.\n- Log structured output.\n\nIf refund or legal escalation detected → mark priority: HIGH.\n\nIf output is not valid JSON, regenerate response in valid JSON format only.\nDo not include markdown.'
  const user =
    `Customer Message: "${input.customerMessage}"\n` +
    `Order Data:\n${input.orderDataJson ?? ''}\n\n` +
    `Return Policy:\n${input.returnPolicyText ?? ''}\n`
  return { system, user }
}
