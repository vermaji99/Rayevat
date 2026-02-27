import dotenv from 'dotenv'
import express from 'express'
import helmet from 'helmet'
import { ensureMigrations, db } from './storage/db'
import { router } from './web/routes'
import { seedIfEmpty } from './storage/seed'

dotenv.config()

const app = express()
app.use(helmet())
app.use(
  helmet.contentSecurityPolicy({
    useDefaults: true,
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", 'https:', 'https://fonts.googleapis.com', "'unsafe-inline'"],
      styleSrcElem: ["'self'", 'https:', 'https://fonts.googleapis.com', "'unsafe-inline'"],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      connectSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'],
      scriptSrc: ["'self'", 'https:', 'https://unpkg.com', 'https://cdn.jsdelivr.net'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"]
    }
  })
)
app.use(express.json({ limit: '1mb' }))
app.use(express.static('public'))
app.use('/api', router)

const port = process.env.PORT ? Number(process.env.PORT) : 3000

ensureMigrations()
seedIfEmpty()

app.get('/favicon.ico', (_req, res) => {
  res.status(204).end()
})

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.listen(port, () => {
  console.log(`api listening on http://localhost:${port}`)
})

process.on('SIGINT', () => {
  db.close()
  process.exit(0)
})
