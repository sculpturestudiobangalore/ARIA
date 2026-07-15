# ARIA Build — Project Context for Hermes

## Project Root
`/Users/developer/.hermes/profiles/aria/ARIA/`

## Project Layout
```
ARIA/
├── sql/
│   └── schema.sql              # 15-table DDL + RPCs + RLS + seeds
├── src/
│   ├── config.ts               # Env loading, provider selection, model IDs, rate limits
│   ├── types-v2.ts             # TS interfaces mirroring all 15 tables
│   ├── store-v2.ts             # Supabase admin client wrapper, all CRUD + RPC helpers
│   ├── skill-lexicon.ts        # 80+ tech tokens + multiword phrases for skill extraction
│   ├── embeddings.ts           # OpenRouter Nemotron 2048-dim + SHA256 disk cache
│   ├── signal-detect.ts        # 9 pure-TS detectors (pool, scale, linux, operator, customer-facing, BFSI/Pharma, speaker, enterprise accounts, emerging tech)
│   ├── enrichment.ts           # Orchestrator: identity → contact → work → projects → skills → SIGNAL DETECTION → completeness
│   ├── sources/
│   │   ├── index.ts            # Registry + parallel executor with timeout/abort
│   │   ├── acceldata-github.ts # GitHub search: Acceldata/Monte Carlo/Bigeye/Soda/dbt + Apache Spark/Airflow/Iceberg
│   │   ├── arxiv.ts            # arXiv RSS/search for data observability/pipeline papers
│   │   ├── stackexchange.ts    # StackOverflow top answerers for spark/airflow/kafka/pipelines/observability
│   │   ├── devto.ts            # dev.to articles tagged data-engineering/observability
│   │   ├── hackernews.ts       # Algolia "who's hiring" + launch posts
│   │   ├── exa.ts              # EXA people search + content extraction (LinkedIn x-ray, conference speakers)
│   │   ├── google-dork.ts      # SerpAPI Google dorks: site:linkedin.com/in "data observability" engineer
│   │   ├── proxycurl.ts        # LinkedIn profile enrichment (disabled until key added)
│   │   └── firecrawl.ts        # Web scrape: conference pages, personal blogs, company team pages
│   ├── harvest.ts              # Parallel harvest → embed → upsert candidates + sources + enrichment_log
│   ├── llm.ts                  # Throttled NVIDIA NIM primary + OpenRouter fallback + JSON parsing tolerant
│   ├── reasoning.ts            # LLM + heuristic fit judgement (technical_fit, stability, communication, red_flags, strengths, verdict, confidence)
│   ├── match.ts                # JD → embedding → match_candidates_v3 RPC → top-K with hybrid score breakdown
│   ├── match-jobs.ts           # Role context injection, company_rules runtime compilation, signal adjustments
│   ├── strategy.ts             # Pool-aware outreach templates (Pool A: "You built the platforms...", Pool B: "You run what we observe...")
│   ├── orchestrator.ts         # CLI: --role --top --enrich-only --batch --dry-run; Kanban task creation at each stage
│   ├── kanban.ts               # Hermes Kanban CLI adapter: board `recruiting`, stages: intake→gap_check→expansion→enrichment→match_reason→human_review→outreach_draft
│   ├── gap-analysis.ts         # Diagnose shortage type (volume/quality/skill-depth/seniority/location) when valid count < 20
│   ├── search-planner.ts       # Generate source-specific queries per gap type, write to role_search_runs
│   ├── role-ingestion.ts       # Parse raw JD → structured role_profile JSONB
│   ├── scrape-acceldata-roles.ts # Lever public API crawler → upsert open_roles with jd_hash change detection
│   ├── rules-engine.ts         # Load company_rules at runtime → compile into adjustment functions (signal_boost, signal_penalty, knockout, auto_keep)
│   ├── weight-tuner.ts         # Weekly cron: feedback analysis → propose signal weight adjustments as pending company_rules
│   └── scripts/
│       ├── setup-db.mjs        # Schema apply via pooler (use psql directly)
│       ├── self-test-v2.ts     # End-to-end verification: harvest 10 → enrich → match → reason → outreach
│       ├── seed-rules.ts       # Initial company_rules seed (signal tiers, hard filters, pool strategy)
│       ├── seed-skills.ts      # Load skills_taxonomy from CSV
│       └── verify-tsc.sh       # Quick compile check wrapper
├── frontend/
│   ├── app/
│   │   ├── layout.tsx          # Root + Shell
│   │   ├── page.tsx            # Server component → fetches DashboardData → <Shell data={data} />
│   │   ├── shell.tsx           # Client: tab state + tab renderer
│   │   ├── globals.css         # Dark premium theme (CSS variables, conic gauges, glassmorphism)
│   │   ├── actions.ts          # Server actions for all mutations
│   │   ├── lib/
│   │   │   ├── data.ts         # Server fetchers (Supabase SSR, anon key, RLS-public reads)
│   │   │   └── ui.tsx          # Gauge, fitClass, poolBadge, signalIcons, indexByCandidate
│   │   └── tabs/
│   │       ├── overview.tsx    # KPI cards, pool distribution, active roles threshold status, pending approvals, recent match runs
│   │       ├── candidates.tsx  # Searchable table, filters (pool/role/score/seniority/customer_facing/has_email/source), detail drawer
│   │       ├── roles.tsx       # Role cards with status, valid count vs 20 threshold, "Run" button (triggers orchestrator via API), "Sync" button, run history
│   │       ├── pipeline.tsx    # Live Kanban from recruiting board, columns = stages, cards = tasks, stage counts, conversion rates
│   │       ├── outreach.tsx    # Per-candidate drafts with one-click copy, channel badge, pool template label, follow-up variant toggle
│   │       └── settings.tsx    # Company rules panel (inline edit, live DB persistence), source registry (enable/disable + yield metrics), source recommendations (approve/reject + API key input), model selector, manual run triggers
│   └── package.json
├── .env                        # All 12 API keys (copied from profile root .env)
├── package.json
├── tsconfig.json
├── ARIA-BUILD-LOG.md           # Living build log — updated after EVERY phase
└── README.md
```

## LLM Configuration
| Provider | Model | Purpose | RPM |
|----------|-------|---------|-----|
| NVIDIA NIM | `nvidia/nemotron-3-nano-30b-a3b` | Primary reasoning (clean JSON) | 40 |
| OpenRouter | `openrouter/free` (auto-router) | Fallback reasoning + embeddings | Bursty |
| OpenRouter | `nvidia/llama-nemotron-embed-vl-1b-v2:free` | Embeddings (2048-dim) | — |

**Throttling:** Global 2.5s min spacing + exponential backoff (1.5s→3s→6s→12s), max 4 retries.

## Free-Tier API Inventory (All Verified Working)
| Service | Key in `.env` | Free Limit | Status |
|---------|---------------|------------|--------|
| OpenRouter | `OPENROUTER_API_KEY` | 23 free models | ✅ |
| NVIDIA NIM | `NVIDIA_API_KEY` | 40 RPM, 1k credits | ✅ |
| EXA.ai | `EXA_API_KEY` | 1k req/mo (search + contents) | ✅ |
| SerpAPI | `SERPAPI_API_KEY` | 100 searches/mo | ✅ |
| GitHub | `GITHUB_TOKEN` | 5k req/hr (auth) | ✅ |
| Firecrawl | `FIRECRAWL_API_KEY` | 500 credits/mo | ✅ |
| Supermemory | `SUPERMEMORY_API_KEY` | — | ✅ |
| Parallel | `PARALLEL_API_KEY` | — | ❌ 401/422 |
| RapidAPI | `RAPIDAPI_KEY` | Per-API subscription | ❌ Not subscribed |
| Proxycurl | `PROXYCURL_API_KEY` | 100/mo | ❌ NOT SET |
| YouTube Data | `YOUTUBE_API_KEY` | 10k units/day | ❌ NOT SET |

## Database
- **Provider:** Supabase (PostgreSQL + pgvector)
- **Project:** `iappfsvqgqsvnhdtpbjb` (ap-southeast-1)
- **Pooler:** `aws-0-ap-southeast-1.pooler.supabase.com:6543`
- **User:** `postgres.iappfsvqgqsvnhdtpbjb`
- **Direct DB (5432) BLOCKED** — must use pooler
- **Schema:** 15 tables, 3 RPCs, RLS public read, HNSW not available (2048 > 2000 free cap) → exact cosine via `<=>`

## Network Constraints (Verified)
| Host | Port | Status | Workaround |
|------|------|--------|------------|
| `api.github.com` | 443 | **BLOCKED** | Heuristic fallback in enrichment; EXA/Parallel for alt discovery |
| `openrouter.ai` | 443 | **WORKS** | Primary LLM + embeddings path |
| `integrate.api.nvidia.com` | 443 | **WORKS** | Primary reasoning + specialized models |
| `www.youtube.com` | 443 | **BLOCKED** | YouTube transcript mining deferred |
| `db.*.supabase.co` | 5432 | **BLOCKED** | Use pooler `aws-0-ap-southeast-1.pooler.supabase.com:6543` |
| `aws-0-ap-southeast-1.pooler.supabase.com` | 6543 | **WORKS** | All DDL + bulk writes via pg client |
| `api.firecrawl.dev` | 443 | **WORKS** | Scraping path |
| `api.exa.ai` | 443 | **WORKS** | Semantic search path |

## Verification Checklist (Run After Every Phase)
```bash
cd /Users/developer/.hermes/profiles/aria/ARIA

# 1. TypeScript strict compile
npx tsc --noEmit

# 2. Self-test (writes real rows, cleans up)
npm run self-test

# 3. Live enrich sample
DRY_RUN=false npx tsx src/orchestrator.ts --enrich-only --batch 10

# 4. Full loop sample
DRY_RUN=false npx tsx src/orchestrator.ts --role acceldata:tam --top 5

# 5. Frontend
cd frontend && npm run dev  # http://localhost:3000

# 6. Kanban
~/.hermes/hermes-agent/venv/bin/hermes kanban boards
~/.hermes/hermes-agent/venv/bin/hermes kanban list recruiting
```

## Key Files Quick Reference
| File | Purpose |
|------|---------|
| `sql/schema.sql` | 368 lines — full DDL + RPC + migration + seeds |
| `src/config.ts` | Env loading, model defaults, provider abstraction |
| `src/types-v2.ts` | TS interfaces mirroring schema |
| `src/store-v2.ts` | Relational Supabase client (offline-ready) |
| `src/skill-lexicon.ts` | SKILL_REX + SKILL_PHRASES (exported) |
| `src/enrichment.ts` | Provider-abstracted enrichment engine |
| `src/signal-detect.ts` | 9 domain signal detectors (~300 lines of regex lexicons) |
| `src/llm.ts` | Multi-provider with throttle/backoff |
| `src/reasoning.ts` | LLM + heuristic fit judgement |
| `src/strategy.ts` | Outreach plan generator |
| `src/orchestrator.ts` | Autonomous loop CLI |
| `src/kanban.ts` | Hermes kanban CLI adapter |
| `src/match-jobs.ts` | Hybrid matcher + role context + company_rules |
| `src/rules-engine.ts` | Runtime rule compilation + application |
| `frontend/app/**` | Next.js 14 dashboard (6 tabs, dark theme) |

## Design Principles (Codified)
1. **Offline-First** — Every external call has deterministic TS fallback. Engine produces real rows with zero keys and zero egress.
2. **Provider Abstraction** — Swap Proxycurl → Firecrawl → heuristic without touching engine logic.
3. **Audit Everything** — `enrichment_log`, `match_runs`, `reasoning.model_used`, `outreach_strategies.model_used` — full traceability.
4. **Rate-Limit Respect** — Global throttle (2.5s), exponential backoff, `max_tokens` budgets per call.
5. **Free-Tier Only** — No paid APIs; model selection via `openrouter/free` auto-router.
6. **Relational over Flat** — Skills with *evidence*, work history with *tenure*, contacts with *consent* — enables stability scoring & personalized outreach.
7. **Cron-Ready** — Orchestrator is pure function of (role, topN, batch); no hidden state.
8. **Human-in-the-Loop Dashboard** — Kanban + premium UI so recruiters *trust* and *steer* autonomy.

## Recruiter Workflow (Final State)
1. Open dashboard → Overview shows all live Acceldata roles synced from careers page
2. See threshold status per role (green ≥20, yellow 10-19, red <10 valid candidates)
3. Click "Run" on **any role** → ARIA autonomously: checks pool → diagnoses gap → expands search (Pool A/B/C) → enriches → scores → reasons → drafts outreach
4. Watch Pipeline tab → Kanban shows real-time progress through 7 stages
5. Review Candidates tab → Ranked by fit, detail drawer shows evidence, reasoning, outreach draft
6. Click Accept/Reject/Maybe → Feedback recorded, engine learns
7. Edit rules in Settings → Changes take effect on next run automatically
8. Receive Telegram morning briefing daily
9. Export CSV → Any candidate list, any filter combination

**The TAM role (`acceldata:tam`) is just ONE test case.** The system must work for ANY role from the Acceldata careers page (Engineering, Customer Success, Sales Engineering, Field Engineering, Support, etc.) — role-agnostic core, role-specific intelligence from JD parsing.