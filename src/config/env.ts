export const config = {
  port: process.env.PORT ? Number(process.env.PORT) : 3000,
  aiProvider: process.env.AI_PROVIDER || 'fallback',
  aiApiKey: process.env.AI_API_KEY || ''
}
