import { db } from '../../storage/db'
import {
  ClassificationOutput,
  ClassificationOutputT,
  ProductInputT
} from '../../domain/schemas'
import { logAI } from '../../infra/logger'

const categories: Record<
  string,
  { keywords: string[]; subs: Record<string, string[]> }
> = {
  'Food & Beverage': {
    keywords: ['snack', 'food', 'tea', 'coffee', 'drink', 'beverage', 'chocolate'],
    subs: {
      Beverages: ['tea', 'coffee', 'drink'],
      Snacks: ['snack', 'chips', 'bar', 'granola', 'cookie'],
      Pantry: ['sugar', 'salt', 'flour', 'spice', 'oil']
    }
  },
  'Personal Care': {
    keywords: ['soap', 'shampoo', 'toothbrush', 'toothpaste', 'lotion', 'skincare'],
    subs: {
      Oral: ['toothbrush', 'toothpaste', 'dental'],
      Hair: ['shampoo', 'conditioner'],
      Bath: ['soap', 'body', 'lotion', 'wash']
    }
  },
  'Home & Kitchen': {
    keywords: ['bottle', 'cup', 'cutlery', 'bag', 'towel', 'storage', 'container'],
    subs: {
      Drinkware: ['bottle', 'cup', 'mug', 'flask'],
      Storage: ['storage', 'container', 'jar'],
      Textiles: ['towel', 'cloth']
    }
  },
  'Office Supplies': {
    keywords: ['notebook', 'pen', 'paper', 'envelope', 'staple', 'folder'],
    subs: {
      Stationery: ['notebook', 'pen', 'paper'],
      Filing: ['folder', 'envelope']
    }
  },
  Apparel: {
    keywords: ['t-shirt', 'shirt', 'bag', 'cap', 'hoodie', 'apparel'],
    subs: {
      Tops: ['t-shirt', 'shirt', 'hoodie'],
      Accessories: ['bag', 'cap']
    }
  },
  Cleaning: {
    keywords: ['detergent', 'cleaner', 'brush', 'scrub', 'disinfectant'],
    subs: {
      Laundry: ['detergent'],
      Surface: ['cleaner', 'disinfectant'],
      Tools: ['brush', 'scrub']
    }
  },
  Packaging: {
    keywords: ['packaging', 'box', 'mailer', 'tape', 'wrap'],
    subs: {
      Mailers: ['mailer', 'envelope'],
      Boxes: ['box', 'carton'],
      Accessories: ['tape', 'wrap']
    }
  },
  Outdoors: {
    keywords: ['camp', 'outdoor', 'garden', 'bamboo', 'picnic'],
    subs: {
      Camping: ['camp', 'picnic'],
      Garden: ['garden']
    }
  }
}

const filterKeywords = [
  'plastic-free',
  'compostable',
  'biodegradable',
  'vegan',
  'recycled',
  'recyclable',
  'organic',
  'cruelty-free',
  'fair-trade'
]

function tokenize(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean)
}

function detectCategory(name: string, description: string) {
  const tokens = tokenize(`${name} ${description}`)
  let best: { cat: string; score: number } | null = null
  for (const [cat, data] of Object.entries(categories)) {
    const score = data.keywords.reduce((acc, kw) => acc + (tokens.includes(kw) ? 1 : 0), 0)
    if (!best || score > best.score) best = { cat, score }
  }
  const primaryCategory = best && best.score > 0 ? best.cat : 'Home & Kitchen'
  let subCategory: string | null = null
  const subs = categories[primaryCategory].subs
  for (const [sub, kws] of Object.entries(subs)) {
    const hit = kws.some((kw) => tokens.includes(kw))
    if (hit) {
      subCategory = sub
      break
    }
  }
  let confidence = best ? Math.min(1, best.score / 3) : 0.4
  if (!best || best.score === 0) confidence = 0.4
  return { primaryCategory, subCategory, confidence }
}

function makeTags(name: string, description: string) {
  const tokens = Array.from(new Set(tokenize(`${name} ${description}`)))
  const stop = new Set([
    'the',
    'and',
    'for',
    'with',
    'a',
    'an',
    'of',
    'to',
    'in',
    'on',
    'is',
    'it'
  ])
  const words = tokens.filter((t) => t.length >= 3 && !stop.has(t))
  const tags = words.slice(0, 10).map((w) => w.replace(/\s+/g, '-'))
  while (tags.length < 5) tags.push('sustainable')
  return tags.slice(0, 10)
}

function detectFilters(text: string) {
  const low = text.toLowerCase()
  const found = filterKeywords.filter((f) => low.includes(f))
  return Array.from(new Set(found))
}

export function classifyAndStore(input: ProductInputT, promptText?: string): ClassificationOutputT {
  let productId = input.productId
  if (!productId) {
    const stmt = db.prepare('INSERT INTO products(name, description, price) VALUES (?, ?, ?)')
    const info = stmt.run(input.name, input.description, input.price)
    productId = Number(info.lastInsertRowid)
  }
  const { primaryCategory, subCategory, confidence } = detectCategory(
    input.name,
    input.description
  )
  const tags = makeTags(input.name, input.description)
  const sustainabilityFilters = detectFilters(`${input.name} ${input.description}`)
  const output: ClassificationOutputT = {
    productId,
    primaryCategory,
    subCategory,
    tags,
    sustainabilityFilters,
    confidence
  }
  const prompt = promptText ?? JSON.stringify({ module: 'category-tag', strategy: 'keyword-heuristics', input })
  const response = JSON.stringify(output)
  logAI({
    module: 'category-tag',
    model: 'heuristic-v1',
    prompt,
    response,
    status: 'success'
  })
  const ins = db.prepare(
    'INSERT INTO product_classifications(product_id, primary_category, subcategory, tags, filters, confidence) VALUES (?, ?, ?, ?, ?, ?)'
  )
  ins.run(
    productId,
    primaryCategory,
    subCategory,
    JSON.stringify(tags),
    JSON.stringify(sustainabilityFilters),
    confidence
  )
  ClassificationOutput.parse(output)
  return output
}
