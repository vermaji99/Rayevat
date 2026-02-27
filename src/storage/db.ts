import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const dataDir = path.join(process.cwd(), 'data')
const dbPath = path.join(dataDir, 'app.db')
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })

export const db = new Database(dbPath)

export function ensureMigrations() {
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL
    );
    CREATE TABLE IF NOT EXISTS product_classifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      primary_category TEXT NOT NULL,
      subcategory TEXT,
      tags TEXT NOT NULL,
      filters TEXT NOT NULL,
      confidence REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(product_id) REFERENCES products(id)
    );
    CREATE TABLE IF NOT EXISTS proposals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_payload TEXT NOT NULL,
      budget REAL NOT NULL,
      items TEXT NOT NULL,
      total_cost REAL NOT NULL,
      category_breakdown TEXT NOT NULL,
      impact_summary TEXT NOT NULL,
      notes TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS ai_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module TEXT NOT NULL,
      model TEXT,
      prompt TEXT NOT NULL,
      response TEXT,
      status TEXT NOT NULL,
      latency_ms INTEGER,
      error TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS impact_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_payload TEXT NOT NULL,
      plastic_saved_grams REAL NOT NULL,
      carbon_avoided_kg REAL NOT NULL,
      local_sourcing_impact TEXT NOT NULL,
      impact_statement TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS ai_conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_ref TEXT,
      message TEXT NOT NULL,
      intent TEXT NOT NULL,
      response TEXT NOT NULL,
      priority_level TEXT NOT NULL,
      requires_human INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)
}
