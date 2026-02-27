import { db } from './db'

const samples = [
  {
    name: 'Bamboo Toothbrush',
    description: 'Plastic-free bamboo toothbrush with soft bristles, vegan and biodegradable',
    price: 79
  },
  {
    name: 'Compostable Garbage Bags',
    description: 'Cornstarch-based compostable trash bags for kitchen waste',
    price: 199
  },
  {
    name: 'Recycled Paper Notebook',
    description: 'A5 notebook made from 100% recycled paper',
    price: 149
  },
  {
    name: 'Stainless Steel Water Bottle',
    description: 'Reusable metal bottle, BPA-free and durable drinkware',
    price: 599
  },
  {
    name: 'Organic Tea Sampler',
    description: 'Assorted organic herbal tea blends, fair-trade sourced',
    price: 349
  },
  {
    name: 'Natural Dishwashing Liquid',
    description: 'Eco-friendly dish cleaner without harsh chemicals',
    price: 229
  }
]

export function seedIfEmpty() {
  const row = db.prepare('SELECT COUNT(1) as c FROM products').get() as { c: number }
  if (row.c > 0) return
  const ins = db.prepare('INSERT INTO products(name, description, price) VALUES (?, ?, ?)')
  const tx = db.transaction((items: typeof samples) => {
    for (const p of items) ins.run(p.name, p.description, p.price)
  })
  tx(samples)
}
