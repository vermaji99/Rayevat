# Rayevat — Sustainable Commerce AI

Production-ready AI services and a compact dashboard that reduce catalog effort, generate B2B proposals, estimate impact, and assist customers over WhatsApp — all with strict JSON, strong validation, and an auditable trail.

## Why this project
- Catalogs are messy, budgets are real, and sustainability claims must be defensible. This repo focuses on pragmatic, testable logic with optional LLM assist — not prompt magic.
- Designed to run anywhere: a single Node/Express service with a lightweight UI, SQLite by default (easy to swap for Postgres), and environment-driven AI providers.

## Getting started
- Requirements: Node 18+, npm
- Install & run:
```
npm install
npm run dev
```
- App: http://localhost:3000/
- API: http://localhost:3000/api
- Health: http://localhost:3000/health

Environment (.env):
```
PORT=3000
AI_PROVIDER=openai
AI_API_KEY=sk-xxxx
AI_MODEL=gpt-4o-mini
```
If `AI_PROVIDER` or `AI_API_KEY` are not set, the system uses deterministic logic and still enforces strict JSON schemas.

## Repository structure
```
src/
  ai/            # Optional LLM calls with JSON-only enforcement + retries
    engine.ts
  domain/        # Zod schemas (single source of truth for I/O)
    schemas.ts
  infra/         # Logging, cross-cutting concerns
    logger.ts
  modules/       # Business logic per module
    categoryTag/     route.ts, service.ts
    proposal/        route.ts, service.ts
    impactReport/    route.ts, service.ts
    whatsapp/        route.ts, service.ts
  prompts/       # System + user prompt builders
    production.ts
  storage/       # Database adapters and seed data
    db.ts, seed.ts
  web/           # API router & logs endpoint
    routes.ts, logs.ts
  server.ts      # Express app + security middleware
public/
  index.html     # React UI (UMD) + styles
  js/app.js
README.md
```

## Architecture at a glance
```
┌────────────┐    HTTP     ┌──────────────┐    calls     ┌─────────────┐
│   UI/SPA   │ ───────────▶│  Controllers │─────────────▶│   Services  │
│  (React)   │             │ (Express)    │ validate     │ (Business)  │
└────────────┘             └─────┬────────┘              └────┬────────┘
                                  │                           │
                                  │ prompts (optional)        │ SQL writes
                                  ▼                           ▼
                           ┌─────────────┐               ┌─────────────┐
                           │ AI Engine   │               │   Storage   │
                           │ (OpenAI/    │               │ (SQLite/PG) │
                           │  Fallback)  │               └─────────────┘
                           └─────────────┘                         ▲
                                  ▲                                │
                                  └─────── ai_logs for prompts/JSON┘
```

Design rules:
- Strict separation: controllers (I/O), services (business), AI (prompting), storage (persistence), infra (logging).
- AI responses must be valid JSON and pass Zod validation before persisting.
- All prompts and JSON responses are logged to `ai_logs` for auditing.

## Prompt design (concise reference)
All prompts end with a guard: “If output is not valid JSON, regenerate response in valid JSON format only. Do not include markdown.”

- Module 1 — Category & Tags
  - System: role as Sustainable Commerce AI; pick primary category from allowed list; generate sub-category, 5–10 lowercase SEO tags, sustainability filters when supported, confidence score.
  - User: Product Title, Description, Material, Certifications, Country of Origin + Allowed Categories list.
  - Output shape:
    ```
    { "primary_category":"", "sub_category":"", "seo_tags":[], "sustainability_filters":[], "confidence_score":0.0 }
    ```

- Module 2 — B2B Proposal
  - System: stay within budget, realistic allocation, impact positioning summary, JSON only.
  - User: Industry, Event Type, Budget, Goals, and Products (with pricing).
  - Output shape:
    ```
    {
      "recommended_products":[{"product_name":"","quantity":0,"unit_price":0,"total_price":0,"reason_for_selection":""}],
      "budget_summary":{"total_budget":0,"allocated_budget":0,"remaining_budget":0},
      "impact_positioning":{"plastic_reduction_estimate":"","carbon_reduction_note":"","brand_positioning_summary":""}
    }
    ```

- Module 3 — Impact Report
  - System: estimate plastic saved (g), carbon avoided (kg CO2), local sourcing impact, and a clear statement; logic-based, proportional numbers only.
  - User: Order ID, products, conventional plastic estimate, km saved.
  - Output shape:
    ```
    {
      "plastic_saved_grams":0,
      "carbon_avoided_kg":0,
      "local_sourcing_impact":"",
      "impact_statement":""
    }
    ```

- Module 4 — WhatsApp Support
  - System: answer status from provided data, explain returns, escalate refunds/legal as HIGH priority, JSON only.
  - User: Customer message, order data JSON, return policy text.
  - Output shape:
    ```
    {
      "intent_detected":"",
      "response_message":"",
      "priority_level":"LOW|MEDIUM|HIGH",
      "requires_human_escalation":true
    }
    ```

Full prompt builders live in [src/prompts/production.ts](file:///c:/Users/91738/OneDrive/Desktop/AI-27/src/prompts/production.ts).

## Implemented modules
- Module 1 — Category & Tags
  - Endpoint: `POST /api/category-tag`
  - Deterministic taxonomy with keyword scoring; lowercase tags; filters only if present in text; confidence score scaled by signal density.
  - Persists into `products` and `product_classifications`; logs to `ai_logs`.
- Module 2 — B2B Proposal
  - Endpoint: `POST /api/proposals`
  - Greedy allocator under budget with category/filter constraints; cost breakdown and impact themes.
  - Persists into `proposals`; logs to `ai_logs`.
- Module 3 — Impact Reporting
  - Endpoint: `POST /api/impact-reports`
  - Plastic saved = grams/item × qty; carbon avoided uses a simple distance × mass factor; concise statement.
  - Persists into `impact_reports`; logs to `ai_logs`.
- Module 4 — WhatsApp Support
  - Endpoint: `POST /api/whatsapp`
  - Rule-based intent detection; HIGH priority and human escalation for refund/legal; stored in `ai_conversations`; logged to `ai_logs`.

UI highlights:
- Dashboard + forms for all modules, with loading/error states and strict JSON result display.
- “Download Image” for results (PNG export) and a small impact bar chart.
- Logs page to inspect prompts and structured responses.

## Database model (SQLite by default)
- products(id, name, description, price)
- product_classifications(id, product_id, primary_category, subcategory, tags, filters, confidence, created_at)
- proposals(id, request_payload, budget, items, total_cost, category_breakdown, impact_summary, notes, created_at)
- impact_reports(id, request_payload, plastic_saved_grams, carbon_avoided_kg, local_sourcing_impact, impact_statement, created_at)
- ai_conversations(id, user_ref, message, intent, response, priority_level, requires_human, created_at)
- ai_logs(id, module, model, prompt, response, status, latency_ms, error, created_at)

## Security and reliability
- Content Security Policy via Helmet; script-src self + vetted CDNs; object-src 'none'.
- No secrets in logs; keys pulled from environment.
- Zod validation gates persistence and rejects malformed responses.
- Optional OpenAI provider uses `response_format: json_object` and retries on parse errors.

## Testing endpoints (quick examples)
Category & Tags:
```
curl -s http://localhost:3000/api/category-tag \
  -H 'Content-Type: application/json' \
  -d '{"name":"Bamboo Toothbrush","description":"Plastic-free bamboo toothbrush with soft bristles, vegan and biodegradable","price":79}'
```

Proposal:
```
curl -s http://localhost:3000/api/proposals \
  -H 'Content-Type: application/json' \
  -d '{"budget":1500,"preferences":{"categories":["home & kitchen","personal care"],"filters":["plastic-free","recycled"],"maxItems":10}}'
```

## Publishing to GitHub
If your target repository is `vermaji99/Rayevat`, initialize and push:
```
git init
git add .
git commit -m "Rayevat: sustainable commerce AI modules and dashboard"
git branch -M main
git remote add origin https://github.com/vermaji99/Rayevat.git
git push -u origin main
```

## License
MIT — use, adapt, and build on it. A credit link back is appreciated but not required.
