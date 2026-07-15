# ARIA BUILD BIBLE — Autonomous Recruiting Intelligence Agent
## Complete Phase-by-Phase Build Instructions with Tracking, Testing & Handoff Protocol

> **Project:** ARIA — Autonomous Recruiting Intelligence Agent for Acceldata  
> **Profile:** `aria` → `/Users/developer/.hermes/profiles/aria/ARIA/`  
> **Supabase:** `iappfsvqgqsvnhdtpbjb` (ap-southeast-1) → Pooler `aws-0-ap-southeast-1.pooler.supabase.com:6543`  
> **Recruiter:** Praveen (Acceldata internal)  
> **Test Role:** Technical Account Manager (TAM) — `acceldata:tam` (ONE test case — system must be role-agnostic)  
> **Started:** 2026-07-15

---

## 🎯 BUILD PHILOSOPHY (NON-NEGOTIABLE)

| Principle | Implementation |
|-----------|----------------|
| **Never rebuild working code** | Read first, fix only what's broken |
| **Zero paid APIs** | Free tiers only: OpenRouter, NVIDIA NIM, EXA, SerpAPI, GitHub, Firecrawl, Supabase |
| **Single Hermes instance, multiple Skills** | No separate profiles |
| **All business logic in Supabase** | Company rules, role profiles, signal weights — DB-driven, dashboard-editable |
| **Rediscovery before fresh sourcing** | Check pool first, burn external quota only when exhausted |
| **20 valid candidates minimum** | Autonomous expansion triggers if below threshold |
| **Valid candidate definition** | Name + source URL + enrichment_completeness > 0.4 + role-relevant evidence + not duplicate |
| **Audit everything** | Every run, rule change, decision → DB + ARIA-BUILD-LOG.md |
| **Deterministic fallback for every external call** | Engine works fully offline |
| **Rate limits respected** | 2.5s min spacing, exponential backoff 1.5s→3s→6s→12s, max 4 retries |

---

## 📋 PHASE TRACKING TEMPLATE

**After EVERY phase, update this document with:**

```markdown
## Phase N — [Phase Name]
**Status:** ✅ Complete / ⚠️ Partial / ❌ Failed / 🔄 In Progress  
**Started:** [timestamp]  
**Completed:** [timestamp]  
**Files Created/Modified:** [list]  

### What Was Built
[2-5 sentences on what you created, modified, or fixed]

### Key Decisions
[Any design choices made and why]

### Verification Results
[Command outputs, query results, test passes that confirm it works]

### Anomalies / Issues Found
[Null data, API failures, schema conflicts, network blocks, etc.]

### What Comes Next
[One sentence on next phase goal]

### Handoff Notes for Next LLM
[Critical context so next agent can pick up seamlessly]
```

---

## 🚀 PHASE 0 — FOUNDATION & ENVIRONMENT (Day 1)
**Goal:** Infrastructure ready, memory configured, project scaffolded, build log started, Supabase schema applied.

### 0.1 — Supermemory Setup (MUST DO FIRST)
```bash
# Configure Supermemory as Hermes memory provider
hermes memory setup
# Select: Supermemory
# Verify write/read to both contexts:
#   - acceldata-company-intelligence
#   - aria-operational-state
```

### 0.2 — Create Project Directory Structure
```bash
mkdir -p /Users/developer/.hermes/profiles/aria/ARIA/{src/{sources,scripts},frontend/app/{tabs,lib},sql,.cache/embeddings}
```

### 0.3 — Initialize ARIA-BUILD-LOG.md
```bash
cat > /Users/developer/.hermes/profiles/aria/ARIA/ARIA-BUILD-LOG.md << 'EOF'
# ARIA Build Log
**Started:** 2026-07-15  
**Profile:** aria  
**Project:** /Users/developer/.hermes/profiles/aria/ARIA/  
**Supabase:** iappfsvqgqsvnhdtpbjb (ap-southeast-1)  

---

## Phase 0 — Foundation & Environment
**Status:** 🔄 In Progress  
**Started:** 2026-07-15T[HH:MM:SS]  

### What Was Built
[To be filled after completion]

### Key Decisions
[To be filled]

### Verification Results
[To be filled]

### Anomalies / Issues Found
[To be filled]

### What Comes Next
Phase 1 — Core Engine: Harvest + Enrich + Signals

### Handoff Notes
[To be filled]
EOF
```

### 0.4 — Copy .env from Profile Root
```bash
cp /Users/developer/.hermes/profiles/aria/.env /Users/developer/.hermes/profiles/aria/ARIA/.env
# Verify all 12 keys present
```

### 0.5 — npm init + Dependencies
```bash
cd /Users/developer/.hermes/profiles/aria/ARIA
npm init -y

# Core dependencies
npm install @supabase/supabase-js openai axios cheerio date-fns js-yaml zod tsx typescript \
  next react react-dom @mantine/core@7 @mantine/hooks@7 @mantine/notifications@7 @tabler/icons-react \
  @mantine/next postcss-simple-vars autoprefixer

# Dev dependencies
npm install -D @types/node @types/react @types/react-dom eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin
```

### 0.6 — TypeScript Config (Strict)
```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "frontend"]
}
```

### 0.7 — Apply Supabase Schema via Pooler
```bash
# Create sql/schema.sql (15 tables + RPCs + RLS + seeds) — see Phase 1 for full DDL
psql -h aws-0-ap-southeast-1.pooler.supabase.com -p 6543 \
  -U postgres.iappfsvqgqsvnhdtpbjb -d postgres \
  -f sql/schema.sql

# Verify
psql ... -c "SELECT count(*) FROM candidates;"
psql ... -c "SELECT count(*) FROM company_rules;"
psql ... -c "SELECT count(*) FROM source_registry;"
```

### 0.8 — Seed Initial Data
```bash
# Seed company_rules (signal tiers, hard filters, pool strategy)
npx tsx src/scripts/seed-rules.ts

# Seed skills_taxonomy (80+ canonical skills)
npx tsx src/scripts/seed-skills.ts

# Register 9 sources in source_registry
npx tsx src/scripts/seed-sources.ts
```

### 0.9 — Verify Clean Compile
```bash
npx tsc --noEmit  # Must exit 0
```

---

## ✅ PHASE 0 VERIFICATION CHECKLIST
- [ ] Supermemory write/read works for both contexts
- [ ] Project directory structure exists
- [ ] ARIA-BUILD-LOG.md created with Phase 0 entry
- [ ] .env copied with all 12 keys
- [ ] npm install completes without errors
- [ ] tsconfig.json strict mode compiles clean
- [ ] Supabase schema applied via pooler (15 tables + RPCs + RLS)
- [ ] company_rules seeded (≥15 rules)
- [ ] skills_taxonomy seeded (≥80 skills)
- [ ] source_registry has 9 sources (7 enabled, Proxycurl disabled)
- [ ] `npx tsc --noEmit` exits 0

---

## 🔧 PHASE 1 — CORE ENGINE: HARVEST + ENRICH + SIGNALS (Days 2–3)
**Goal:** End-to-end candidate ingestion from all 9 sources, full enrichment with 9 signal detectors, persistence to Supabase.

### 1.1 — src/config.ts
**Purpose:** Env loading, provider selection, model IDs, rate-limit constants, budget config.

**Key Exports:**
```typescript
export const CONFIG = {
  supabase: { url, anonKey, serviceKey, poolerUrl, password },
  llm: {
    primary: { provider: 'nvidia', model: 'nvidia/nemotron-3-nano-30b-a3b', rpm: 40 },
    fallback: { provider: 'openrouter', model: 'openrouter/free' },
    embeddings: { provider: 'openrouter', model: 'nvidia/llama-nemotron-embed-vl-1b-v2:free', dim: 2048 },
    throttle: { minSpacingMs: 2500, maxRetries: 4, backoffBaseMs: 1500 }
  },
  sources: { /* per-source config with free tier limits */ },
  budgets: { dailyEnrichment: 500, dailyHarvest: 200, dailyReasoning: 100 },
  network: { githubBlocked: true, youtubeBlocked: true, poolerOnly: true }
};
```

### 1.2 — src/types-v2.ts
**Purpose:** TypeScript interfaces mirroring all 15 tables + enums + composite types.

**Must Include:**
- `CandidateRecord` (with all 9 signal columns)
- `IdentityRecord`, `ContactRecord`, `WorkExperienceRecord`, `ProjectRecord`
- `SkillTaxonomyRecord`, `CandidateSkillRecord` (with evidence[])
- `SourceRecord`, `EnrichmentLogRecord`
- `ReasoningRecord`, `OutreachStrategyRecord`, `MatchRunRecord`
- `OpenRoleRecord`, `CompanyRuleRecord`, `RuleChangeLogRecord`
- `SourceRegistryRecord`, `SourceRecommendationRecord`
- `CandidateFeedbackRecord`, `LearningWeightRecord`
- `DomainSignals` (output of signal-detect.ts)
- `RoleProfile` (JSONB structure for open_roles.role_profile)

### 1.3 — src/store-v2.ts
**Purpose:** Supabase admin client wrapper, all CRUD + RPC helpers, offline mode, batch ops.

**Required Methods:**
```typescript
class StoreV2 {
  // Candidates
  upsertCandidate(c: CandidateInsert): Promise<CandidateRecord>
  updateCandidate(id: string, patches: Partial<CandidateRecord>): Promise<void>
  getCandidate(id: string): Promise<CandidateRecord | null>
  getCandidatesForRole(roleKey: string, opts?: { minScore?, pool?, limit? }): Promise<CandidateRecord[]>
  
  // Relational inserts (batch)
  upsertIdentities(identities: IdentityInsert[]): Promise<void>
  upsertContacts(contacts: ContactInsert[]): Promise<void>
  upsertWorkExperience(work: WorkExperienceInsert[]): Promise<void>
  upsertProjects(projects: ProjectInsert[]): Promise<void>
  upsertCandidateSkills(skills: CandidateSkillInsert[]): Promise<void>
  
  // Provenance & audit
  upsertSources(sources: SourceInsert[]): Promise<void>
  insertEnrichmentLog(logs: EnrichmentLogInsert[]): Promise<void>
  
  // Intelligence
  upsertReasoning(r: ReasoningInsert): Promise<void>
  upsertOutreachStrategy(s: OutreachStrategyInsert): Promise<void>
  insertMatchRun(run: MatchRunInsert): Promise<void>
  
  // RPC
  matchCandidatesV3(embedding: number[], requiredSkills: string[], location: string, matchCount: number): Promise<MatchResult[]>
  
  // Control tables
  getOpenRoles(): Promise<OpenRoleRecord[]>
  getCompanyRules(): Promise<CompanyRuleRecord[]>
  getSourceRegistry(): Promise<SourceRegistryRecord[]>
  // ... etc
}
```

### 1.4 — src/skill-lexicon.ts
**Purpose:** 80+ tech tokens + multiword phrases for skill extraction.

**Exports:**
```typescript
export const SKILL_REX: RegExp;           // Word-boundary regex for 80+ tokens
export const SKILL_PHRASES: Record<string, string>;  // Multi-word → canonical
export function extractSkillTokens(text: string): string[];
export function normalizeSkill(token: string): string;
```

**Must Cover:** Spark, Kafka, Flink, Iceberg, Delta Lake, Hudi, Polaris, Druid, Pinot, ClickHouse, Trino, Presto, Kubernetes, Airflow, Hadoop, Hive, HDFS, Zookeeper, KRaft, eBPF, GitOps, Wasm, etc.

### 1.5 — src/sources/index.ts
**Purpose:** Source registry, unified interface, parallel executor with timeout/abort.

```typescript
export type SourceType = 'github' | 'arxiv' | 'stackexchange' | 'devto' | 'hackernews' | 'exa' | 'google_dork' | 'proxycurl' | 'firecrawl';

export interface SourceAdapter {
  name: SourceType;
  search(params: SearchParams): Promise<SourceCandidate[]>;
  enrich?(candidate: SourceCandidate): Promise<Partial<CandidateRecord>>;
}

export async function harvestAllSources(maxPerSource: number, roleKey?: string): Promise<HarvestResult> {
  // Parallel execution with timeout, abort controller, error isolation
}
```

### 1.6 — 9 Source Adapters (src/sources/*.ts)
Each implements `SourceAdapter` interface:

| Adapter | Key Implementation Details |
|---------|---------------------------|
| `acceldata-github.ts` | Search: `org:Acceldata OR org:MonteCarloData OR org:Bigeye OR org:SodaCore OR org:dbt-labs language:Java OR language:Scala OR language:Go OR language:Python` + Apache repos |
| `arxiv.ts` | RSS + search API for `cat:cs.DC OR cat:cs.LG` + keywords: observability, iceberg, flink, kafka, spark, trino |
| `stackexchange.ts` | `/tags/spark/top-answerers`, `/tags/kafka/top-answerers`, etc. (300/day limit) |
| `devto.ts` | `/articles?tag=data-engineering&tag=observability&tag=apache-spark` |
| `hackernews.ts` | Algolia: `tags=story` + `query="who is hiring" OR "launch" OR "show hn"` |
| `exa.ts` | **Critical:** People search (`category: "people"`) + content extraction (`/contents`) for LinkedIn x-ray + conference speakers |
| `google-dork.ts` | SerpAPI: `site:linkedin.com/in "data observability" engineer`, `site:linkedin.com/in "technical account manager" Cloudera` |
| `proxycurl.ts` | LinkedIn profile enrichment — **disabled until key added** |
| `firecrawl.ts` | `/v2/scrape` + `/v2/crawl` for conference pages, personal blogs, company team pages |

### 1.7 — src/embeddings.ts
**Purpose:** OpenRouter Nemotron 2048-dim + SHA256 disk cache.

```typescript
export async function getEmbedding(text: string): Promise<number[]> {
  // 1. Check .cache/embeddings/<sha256>.json
  // 2. If miss → call OpenRouter, cache result
  // 3. Validate: exactly 2048 dimensions, no NaN
}

export async function embedBatch(texts: string[], maxBatch = 100): Promise<number[][]> {
  // Batch ≤100 texts per request
}
```

### 1.8 — src/signal-detect.ts (THE CRITICAL MODULE)
**Purpose:** 9 pure-TS detectors returning typed `DomainSignals`. **Must be called in enrichment.ts.**

```typescript
export interface DomainSignals {
  pool: 'A' | 'B' | 'C' | 'unknown';
  platform_role: 'operator' | 'consumer' | 'architect' | 'unknown';
  scale_signals: string[];           // ['25+ nodes', 'petabyte', 'multi-DC']
  linux_depth: 'deep' | 'moderate' | 'shallow' | 'unknown';
  customer_facing: 'direct' | 'indirect' | 'none' | 'unknown';
  domains: string[];                 // ['bfsi', 'pharma', 'adtech', 'fintech']
  conference_speaker: boolean;
  known_enterprise_accounts: string[]; // ['JPMC', 'Amex', 'Pfizer', 'Roche']
  emerging_tech: string[];           // ['iceberg', 'delta-lake', 'polaris', 'druid', 'pinot', 'trino', 'flink-sql', 'kraft', 'gitops', 'ebpf', 'wasm']
}

export function detectSignals(rawText: string, currentCompany: string | null, sourceType: SourceType): DomainSignals {
  // 9 detectors, pure regex/lexicon, deterministic, no network
}
```

**Detector Logic (from recruiter deep-dive):**
- **Pool A:** Company in `{Cloudera, MapR, Hortonworks, Pivotal, Ezmeral, AWS EMR, Databricks, Confluent, Striim, Data Artisans}` AND title in `{TAM, SA, CSM, SE}`
- **Pool B:** Company in `{Amex, JPMC, Citi, RBC, Goldman, Wells, BoA, Pfizer, Merck, Novartis, Roche, J&J, UnitedHealth, Cigna, Anthem}` AND title has `{Platform Architect, SRE, Staff Engineer}` + scale signals
- **Platform Role:** Keywords: `broker config`, `zookeeper`, `partition reassignment`, `ISR`, `cluster tuning`, `kerberos`, `multi-DC replication` → `operator`
- **Scale Signals:** Regex for `\b\d{2,3}[-+]?\s?node\b`, `petabyte`, `multi-DC`, `100-node`, `50-node`
- **Linux Depth:** `strace`, `perf`, `tcpdump`, `cgroups`, `sysctl`, `kernel tuning`, `NUMA`, `hugepages`
- **Customer-Facing:** Direct: `TAM`, `SA`, `CSM`, `SE`, `named account`, `strategic account`, `SOW`, `success plan`; Indirect: conference talks about customer problems, blog posts for business audience
- **Domains:** Company name matching against BFSI/Pharma lists
- **Conference Speaker:** `speaker`, `keynote`, `presented at`, conference names in bio/projects
- **Enterprise Accounts:** Named account references in work descriptions
- **Emerging Tech:** Lexicon of 12 terms (Iceberg, Delta, Polaris, Druid, Pinot, Trino, Flink SQL, KRaft, GitOps, eBPF, Wasm, etc.)

### 1.9 — src/enrichment.ts (ORCHESTRATOR)
**Purpose:** Identity → Contact → Work → Projects → Skills → **SIGNAL DETECTION** → Completeness.

```typescript
export async function enrichCandidate(sourceCandidate: SourceCandidate, sourceType: SourceType, roleKey?: string): Promise<EnrichmentResult> {
  const candidate = await upsertCandidate({ ... });
  
  try {
    // 1. Identity discovery
    await enrichIdentity(candidate);
    
    // 2. Contact discovery
    await enrichContacts(candidate);
    
    // 3. Work history parsing
    await enrichWorkExperience(candidate);
    
    // 4. Project extraction
    await enrichProjects(candidate);
    
    // 5. Skill mining
    await enrichSkills(candidate);
    
    // 6. 🔴 CRITICAL: SIGNAL DETECTION (was missing in previous build)
    const signals = detectSignals(candidate.raw_text, candidate.current_company, sourceType);
    await store.updateCandidate(candidate.id, {
      pool: signals.pool,
      platform_role: signals.platform_role,
      scale_signals: signals.scale_signals,
      linux_depth: signals.linux_depth,
      customer_facing: signals.customer_facing,
      domains: signals.domains,
      conference_speaker: signals.conference_speaker,
      known_enterprise_accounts: signals.known_enterprise_accounts,
      emerging_tech: signals.emerging_tech,
      data_completeness: calculateCompleteness(candidate)
    });
    
    // 7. Completeness scoring
    await updateCompleteness(candidate.id);
    
  } catch (e) {
    await logEnrichmentFailure(candidate.id, e);
  }
}
```

### 1.10 — src/harvest.ts
**Purpose:** Parallel harvest → embed → upsert candidates + sources + enrichment_log.

```typescript
export async function runHarvest(maxPerSource = 20, roleKey?: string): Promise<HarvestSummary> {
  // 1. harvestAllSources(maxPerSource, roleKey)
  // 2. For each candidate: embed(raw_text) → upsertCandidate({ ..., embedding, role_key })
  // 3. Insert sources + enrichment_log entries
  // 4. Return summary: { totalFound, bySource, byPool, errors }
}
```

### 1.11 — src/scripts/setup-db.mjs
**Purpose:** Schema apply via pooler (idempotent). Use psql directly, not this — but keep for reference.

### 1.12 — src/scripts/self-test-v2.ts
**Purpose:** Live DB test: harvest 10 candidates from 3 sources → enrich → verify all tables populated + signals non-null.

```typescript
// Test flow:
const result = await runHarvest(10, 'test-role');
await enrichBatch(result.candidateIds);
const candidates = await store.getCandidatesForRole('test-role');
assert(candidates.every(c => c.pool !== null && c.platform_role !== null), 'Signals not populated!');
```

---

## ✅ PHASE 1 VERIFICATION CHECKLIST
- [ ] `npx tsc --noEmit` exits 0
- [ ] `npm run self-test` passes: writes to all 10 core tables, signals non-null
- [ ] Query: `SELECT pool, platform_role, customer_facing, linux_depth, COUNT(*) FROM candidates GROUP BY 1,2,3,4` → shows distribution across A/B/C/unknown
- [ ] Harvest from 3+ sources works in parallel
- [ ] Embeddings cached to `.cache/embeddings/`
- [ ] Enrichment log shows all 7 stages (identity, contact, work, project, skill, signal, complete)
- [ ] No TypeScript errors, no runtime exceptions

---

## 🧠 PHASE 2 — MATCH + REASONING + OUTREACH (Day 4)
**Goal:** Hybrid scoring, fit judgement, personalized outreach drafts.

### 2.1 — src/llm.ts
**Purpose:** Throttled NVIDIA NIM primary + OpenRouter fallback, 2.5s spacing, exp backoff, JSON parsing tolerant of fences/prose/reasoning field.

```typescript
export async function callLLM(cfg: LLMConfig, prompt: string, opts: { maxTokens: number; responseFormat?: 'json' }): Promise<string | null> {
  // 1. Wait for min spacing since last call
  // 2. POST to provider (NIM primary, OpenRouter fallback)
  // 3. On 429/5xx → retry with exponential backoff (max 4)
  // 4. Extract content from `message.content` OR `message.reasoning` (Nemotron)
  // 5. Strip markdown fences, return raw string or null
}

export async function parseLLMJson<T>(raw: string): Promise<T | null> {
  // Tolerates: ```json\n{...}\n```, prose wrapping, reasoning field extraction
}
```

### 2.2 — src/reasoning.ts
**Purpose:** `reason(candidate, role_profile)` → LLM prompt with company intelligence + candidate evidence + role reqs → structured JSON. Heuristic fallback identical schema.

**Output Schema:**
```typescript
interface ReasoningResult {
  technical_fit: number;        // 0-1
  stability_score: number;      // 0-1
  communication_fit: number;    // 0-1
  overall_score: number;        // 0-1
  red_flags: string[];
  strengths: string[];
  verdict: 'exceptional' | 'strong' | 'good' | 'weak' | 'poor';
  confidence: number;           // 0-1
  model_used: string;           // 'llm:nvidia/nemotron-3-nano' | 'deterministic-heuristic'
}
```

**LLM Prompt:** Few-shot style, injects candidate evidence (projects, GitHub, talks, tenure) + role requirements, demands ONLY JSON.

**Heuristic Fallback:**
```typescript
technical_fit = min(1, skill_coverage + seniority_boost + signal_weights)
stability_score = avg(tenure_months) normalized
communication_fit = speaker ? 0.8 : writer ? 0.6 : 0.4
overall = 0.5*tech + 0.2*stability + 0.2*comm + 0.1*(1-red_flag_penalty)
```

### 2.3 — src/match.ts
**Purpose:** JD text → embedding → `match_candidates_v3` RPC → returns top-K with hybrid score breakdown.

```typescript
export async function matchCandidates(jdText: string, roleProfile: RoleProfile, topK = 50): Promise<MatchResult[]> {
  const embedding = await getEmbedding(jdText);
  return store.matchCandidatesV3(embedding, roleProfile.requiredSkills, roleProfile.location, topK);
}
```

### 2.4 — src/match-jobs.ts
**Purpose:** Role context injection: load `open_roles.role_profile`, build JD embedding, run match, apply `company_rules` adjustments from DB.

```typescript
export async function matchCandidatesForRole(roleKey: string, topK = 50): Promise<MatchResult[]> {
  const role = await store.getOpenRole(roleKey);
  const rules = await store.getCompanyRules();
  const matches = await matchCandidates(role.jd_text, role.role_profile, topK);
  
  // Apply rule adjustments at runtime
  return matches.map(m => applyRuleAdjustments(m, rules, role.role_profile));
}
```

### 2.5 — src/strategy.ts
**Purpose:** Pool-aware outreach templates (Pool A / Pool B / Pool C). Hook selection from candidate projects. Channel priority: email → LinkedIn → GitHub → Twitter.

```typescript
export async function generateOutreach(candidate: CandidateProfile, reasoning: ReasoningResult, role: RoleContext): Promise<OutreachStrategy> {
  // 1. Select hook: scans projects for "open source", "speaker", "maintainer", "published", "scale"
  // 2. Channel priority: email (conf>0.7) → LinkedIn → GitHub → Twitter
  // 3. Pool-specific template:
  //    Pool A: "You built the platforms our customers run — Acceldata is the observability layer on top"
  //    Pool B: "You run massive clusters under compliance — Acceldata gives you visibility without the toil"
  //    Pool C: "Your work on [specific project] caught our eye..."
  // 4. Generate: primary_channel, subject_line, pitch (3-5 para), angle, follow_up, confidence
}
```

---

## ✅ PHASE 2 VERIFICATION CHECKLIST
- [ ] `npx tsc --noEmit` exits 0
- [ ] Self-test extended: 10 candidates → 10 reasoning rows + 10 outreach rows, `model_used` logged
- [ ] Score distribution shows spread (not all same value)
- [ ] LLM reasoning rate > 50% when APIs work; heuristic fills gaps
- [ ] Outreach drafts reference specific candidate work (project names, talks, tenure)
- [ ] Pool A/B templates distinct and appropriate

---

## ⚙️ PHASE 3 — ORCHESTRATOR + KANBAN + ROLE SYSTEM (Day 5)
**Goal:** Autonomous loop CLI, Kanban visibility, role ingestion from careers page.

### 3.1 — src/orchestrator.ts
**CLI Flags:**
```bash
--role <key>           # RoleContext key (e.g., 'acceldata:tam')
--top <n>              # Limit candidates per run
--enrich-only          # Skip matching/reasoning/strategy
--batch <n>            # Enrichment batch size
--dry-run              # No DB writes
```

**Full Loop:**
```typescript
async function runAutonomousLoop(roleKey: string, topN: number): Promise<void> {
  // 1. Pool check: count valid candidates for role
  const validCount = await countValidCandidates(roleKey);
  
  // 2. Gap analysis if < 20
  if (validCount < 20) {
    await kanban.push(roleKey, 'gap_check', { validCount });
    const gap = await diagnoseGap(roleKey);  // volume/quality/skill-depth/seniority/location
    await kanban.push(roleKey, 'expansion', { gapType: gap.type });
    
    const plan = await buildSearchPlan(roleKey, gap);
    await runHarvest(plan.maxPerSource, roleKey);
    await enrichBatch(newCandidateIds, roleKey);
  }
  
  // 3. Match → Reason → Outreach
  const matches = await matchCandidatesForRole(roleKey, topN);
  for (const match of matches) {
    await kanban.push(match.candidateId, 'enrichment', { roleKey });
    
    const reasoning = await reason(match.profile, roleKey);
    const strategy = await generateOutreach(match.profile, reasoning, roleKey);
    
    await store.upsertReasoning(reasoning);
    await store.upsertOutreachStrategy(strategy);
    await kanban.push(match.candidateId, 'outreach_draft', { roleKey, fit: reasoning.overall_score, angle: strategy.angle });
  }
  
  // 4. Human review tasks (blocked until recruiter acts)
  const shortlisted = matches.filter(m => m.score >= THRESHOLD);
  for (const m of shortlisted) {
    await kanban.push(m.candidateId, 'human_review', { roleKey, status: 'blocked' });
  }
}
```

### 3.2 — src/kanban.ts
**Purpose:** Hermes Kanban CLI adapter.

```typescript
class KanbanSync {
  push(candidateId: string, name: string, { stage, roleKey, fit, summary, angle, channels }) {
    // hermes kanban create --board recruiting --idempotency-key "cand-{id}-{stage}"
    // --title "Name — {stage}" --body "Fit: {fit}% | Role: {roleKey} | Angle: {angle}"
    // --priority {high/med/low based on fit}
  }
}
```

**Board:** `recruiting`  
**Stages:** `intake` → `gap_check` → `expansion` → `enrichment` → `match_reason` → `human_review` → `outreach_draft`

### 3.3 — src/scripts/scrape-acceldata-roles.ts
**Purpose:** Lever public API crawler → upserts `open_roles` with `jd_hash` change detection.

```typescript
// Fetches: https://jobs.lever.co/acceldata
// Filters: technical roles (Engineering, Customer Success, Support, Sales Engineering, Field Engineering)
// Upserts: role_key, title, team, location, work_type, jd_raw, jd_hash, role_profile (parsed), status
```

### 3.4 — src/role-ingestion.ts
**Purpose:** Load company intelligence → parse JD → extract required/nice skills, seniority, location, customer_facing_level, emerging_tech, target_companies, pool_strategy, search_queries → write `role_profile` JSONB.

```typescript
export async function ingestRole(rawJD: string, company: string): Promise<RoleProfile> {
  // Uses company intelligence from Supermemory + LLM to structure
  // Returns: { requiredSkills, niceSkills, seniority, location, customerFacingLevel, emergingTech, targetCompanies, poolStrategy, searchQueries }
}
```

### 3.5 — src/scripts/seed-test-role.ts
**Purpose:** Manual test: create one `open_roles` entry, run orchestrator `--role test --top 20 --dry-run` → verify Kanban tasks created (7 stages, no duplicates on re-run).

---

## ✅ PHASE 3 VERIFICATION CHECKLIST
- [ ] `npx tsc --noEmit` exits 0
- [ ] `npx tsx src/scripts/scrape-acceldata-roles.ts` → `open_roles` populated (~25 technical roles)
- [ ] `npx tsx src/orchestrator.ts --role acceldata:tam --top 10 --dry-run` → Kanban shows 7 tasks (intake→outreach_draft), idempotent on re-run
- [ ] Human-review tasks show `blocked` status
- [ ] `hermes kanban list recruiting` shows tasks with correct idempotency keys

---

## 🎯 PHASE 4 — ADAPTIVE SEARCH PLANNER + THRESHOLD ENGINE (Day 6)
**Goal:** Autonomous expansion when pool < 20. Gap diagnosis → source selection → query generation → execution.

### 4.1 — src/gap-analysis.ts
**Purpose:** `candidate-gap-analysis` skill: count valid candidates for role (match RPC + validity filters). Diagnose shortage type: volume / quality / skill-depth / seniority / location.

```typescript
export type GapType = 'volume' | 'quality' | 'skill_depth' | 'seniority' | 'location';

export async function diagnoseGap(roleKey: string): Promise<GapDiagnosis> {
  const valid = await getValidCandidates(roleKey);
  const total = await getTotalCandidates(roleKey);
  
  if (total < 20) return { type: 'volume', severity: 'critical', action: 'expand_all_sources' };
  if (valid < 10) return { type: 'quality', severity: 'high', action: 're_enrich_and_prioritize_pool_a' };
  // ... skill depth, seniority, location analysis
}
```

### 4.2 — src/search-planner.ts
**Purpose:** `adaptive-search-planner` skill: given gap type + role_profile, select sources, generate role-specific queries, allocate budget. Write to `role_search_runs`.

```typescript
export async function buildSearchPlan(roleKey: string, gap: GapDiagnosis): Promise<SearchPlan> {
  const role = await store.getOpenRole(roleKey);
  const plan: SearchPlan = { roleKey, gapType: gap.type, queries: [] };
  
  switch (gap.type) {
    case 'volume':
      // Pool A: EXA LinkedIn vendor alumni queries
      // Pool B: EXA enterprise operator queries
      // Pool C: GitHub/arXiv broad harvest
      break;
    case 'quality':
      // Re-enrichment priority, deeper EXA content extraction
      break;
    // ...
  }
  
  await store.insertRoleSearchRun(plan);
  return plan;
}
```

### 4.3 — src/harvest-pool-a.ts
**Purpose:** Pool A harvest: EXA queries for Cloudera/Confluent/Databricks/MapR/Hortonworks/Pivotal/AWS EMR alumni with TAM/SA/CSM/SE titles.

### 4.4 — src/harvest-pool-b.ts
**Purpose:** Pool B harvest: EXA queries for JPMorgan/Amex/Citi/RBC/Goldman/MS/Wells/BoA/Pfizer/Merck/Novartis/Roche/J&J/UnitedHealth platform architects/SREs running 25+ node Hadoop/Kafka.

### 4.5 — src/harvest-pool-c.ts
**Purpose:** Pool C harvest: GitHub committers to Iceberg/Delta/Hudi/Spark/Flink/Kafka/Trino/Pinot/Druid, arXiv authors, conference speakers.

### 4.6 — Orchestrator Integration
Wire gap-analysis → search-planner → pool harvests into orchestrator loop. Auto-triggers when valid count < 20.

---

## ✅ PHASE 4 VERIFICATION CHECKLIST
- [ ] Create test role with only 5 candidates in DB
- [ ] Run orchestrator `--role test --top 30` → logs show gap detected → Pool A/B/C harvests execute → final count ≥ 20
- [ ] `role_search_runs` populated with query, source, candidate counts
- [ ] Pool A candidates have `customer_facing='direct'` or `'indirect'`, `platform_role='operator'` or `'architect'`, `overall_score` 0.7-1.0
- [ ] Original 245 Pool C candidates remain intact

---

## 📜 PHASE 5 — COMPANY RULES SYSTEM + DASHBOARD SETTINGS TAB (Day 7)
**Goal:** All business logic in DB, editable from dashboard, auto-recompute on change.

### 5.1 — src/rules-engine.ts
**Purpose:** Load `company_rules` at runtime → compile into adjustment functions (signal_boost, signal_penalty, knockout, auto_keep). Apply in `match-jobs.ts` and `reasoning.ts`.

```typescript
export function compileRules(rules: CompanyRuleRecord[]): RuleEngine {
  return {
    signalBoost: rules.filter(r => r.rule_group === 'signal_boost'),
    signalPenalty: rules.filter(r => r.rule_group === 'signal_penalty'),
    knockout: rules.filter(r => r.rule_group === 'knockout'),
    autoKeep: rules.filter(r => r.rule_group === 'auto_keep'),
    excludeGroup: rules.filter(r => r.rule_group === 'exclude_group'),
    
    apply(match: MatchResult, signals: DomainSignals): MatchResult {
      // Apply adjustments, return adjusted match
    }
  };
}
```

### 5.2 — DB Trigger
```sql
-- ON UPDATE/INSERT/DELETE ON company_rules
-- INSERT INTO rule_change_log (rule_id, change_type, old_value, new_value, recompute_scope, triggered_by)
-- recompute_scope derived from rule_group:
--   signal_boost/signal_penalty → 're_rank'
--   knockout/auto_keep → 're_match'
--   exclude_group → 'full_rebuild'
```

### 5.3 — src/scripts/seed-rules.ts
**Purpose:** Seed initial rules: signal tier weights, hard filters, pool bonuses, auto-keep for PMC committers, exclude groups (recruiter-only profiles).

### 5.4 — Frontend: frontend/app/tabs/settings.tsx
**Company Rules Panel:** Table with inline edit (rule_name, condition_json, adjustment, enabled toggle). Save → PATCH to Supabase → trigger fires → log appears.

**Source Registry Panel:** Enable/disable sources, view yield/enrichment/failure metrics per source.

**Source Recommendations Panel:** Approve/reject pending tool recommendations with API key input.

**Model Selector:** Dropdown: NVIDIA NIM primary / OpenRouter fallback / Heuristic only.

---

## ✅ PHASE 5 VERIFICATION CHECKLIST
- [ ] Edit a rule in dashboard (e.g., Pool A boost 0.20 → 0.25) → `rule_change_log` entry with `recompute_scope='re_rank'`
- [ ] Next orchestrator run picks up new weight
- [ ] Source toggle in dashboard immediately affects harvest source selection
- [ ] Source recommendation approve/reject works with API key input
- [ ] Model selector persists and affects reasoning engine

---

## 🖥️ PHASE 6 — DASHBOARD COMPLETION (Days 8–9)
**Goal:** All 6 tabs functional with real data binding.

### Tab Specifications

| Tab | Component | Features |
|-----|-----------|----------|
| **Overview** | `overview.tsx` | KPI cards (total/enriched/matched/outreach-ready), pool distribution bar (A/B/C), active roles with threshold status (green≥20/yellow10-19/red<10), pending approval alerts, recent match runs timeline |
| **Candidates** | `candidates.tsx` | Searchable table: filters (pool, role, fit slider, seniority chips, customer_facing, has_email, has_linkedin, source, skill), detail drawer (profile, work history, skills with evidence, signal breakdown, reasoning verdict, outreach draft), **Accept/Reject/Maybe buttons → write candidate_feedback** |
| **Roles** | `roles.tsx` | Role cards from `open_roles`: title, team, location, status badge, valid_candidate_count vs 20 threshold, "Run" button (triggers orchestrator via API route), "Sync" button (triggers role sync), run history per role |
| **Pipeline** | `pipeline.tsx` | Live Kanban from `recruiting` board: columns = stages, cards = tasks, stage counts, conversion rates, per-role breakdown |
| **Outreach** | `outreach.tsx` | Per-candidate drafts with one-click copy, channel badge, pool template label, follow-up variant toggle, Acceldata platform context chips (xObserve, Pulse, lineage, Hadoop modernization, etc.) |
| **Settings** | `settings.tsx` | Rules panel, source registry, source recommendations, model selector, manual triggers (sync roles, run orchestrator, enrich batch) |

### Technical Requirements
- `frontend/app/actions.ts` — Server actions for all mutations (Supabase SSR client)
- `frontend/app/lib/data.ts` — Server fetchers with caching
- `frontend/app/lib/ui.tsx` — Gauge component, fitClass, pool badge, signal icons
- `frontend/app/shell.tsx` — Sidebar nav, tab router, no full-page reloads
- **Mantine v7 + Next.js 14** — Use `@mantine/next` PostCSS plugin, CSS layers via `@import` in globals.css

---

## ✅ PHASE 6 VERIFICATION CHECKLIST
- [ ] `cd frontend && npm run dev` → `http://localhost:3000` loads all 6 tabs with real data
- [ ] Accept/Reject on candidate → `candidate_feedback` row appears
- [ ] Run button on role → orchestrator executes → Kanban updates → candidates appear
- [ ] Rules edit in Settings → `rule_change_log` entry → next run uses new weight
- [ ] Morning briefing data structure ready for Telegram

---

## ⏰ PHASE 7 — CRON AUTOMATION (Day 10)
**Goal:** 6 Hermes cron jobs make engine fully autonomous.

### Job Definitions
```bash
# 1. Nightly Role Sync (01:00 IST daily)
hermes cron create --name "nightly-role-sync" --schedule "0 1 * * *" \
  --skill nightly-loop --prompt "Run role sync: scrape Acceldata careers, upsert open_roles, detect new/changed/closed"

# 2. Nightly Threshold Check (02:00 IST daily)
hermes cron create --name "nightly-threshold-check" --schedule "0 2 * * *" \
  --skill nightly-loop --prompt "For each active role: count valid candidates. If < 20, trigger gap analysis + expansion harvest"

# 3. Weekly Enrichment Refresh (03:00 IST Monday)
hermes cron create --name "weekly-enrichment-refresh" --schedule "0 3 * * 1" \
  --skill nightly-loop --prompt "Re-enrich candidates with last_enriched_at > 14 days. Update signals."

# 4. Weekly Source Audit (04:00 IST Monday)
hermes cron create --name "weekly-source-audit" --schedule "0 4 * * 1" \
  --skill nightly-loop --prompt "Compute yield/enrichment/failure per source. Update source_registry metrics. Demote underperformers (enabled=false)"

# 5. Daily Morning Briefing (08:00 IST daily)
hermes cron create --name "morning-briefing" --schedule "0 8 * * *" \
  --skill nightly-loop --prompt "Compile: roles status, pending human_review tasks, new candidates added, quota health, rule changes. Deliver to Telegram."

# 6. Rule Change Watchdog (every 30 min, no-agent shell)
hermes cron create --name "rule-watchdog" --schedule "*/30 * * * *" \
  --no-agent --script "check-rule-changes.sh" --deliver telegram
```

### check-rule-changes.sh
```bash
#!/bin/bash
psql $DATABASE_URL -t -c "SELECT 1 FROM rule_change_log WHERE processed_at IS NULL LIMIT 1" | grep -q 1 && exit 1 || exit 0
```

---

## ✅ PHASE 7 VERIFICATION CHECKLIST
- [ ] `hermes cron list` shows 6 active jobs
- [ ] Manually trigger each job → check logs → verify DB effects
- [ ] Morning briefing arrives in Telegram with structured summary
- [ ] Rule watchdog alerts on unprocessed rule changes

---

## 🧠 PHASE 8 — SELF-LEARNING LOOP (Day 11)
**Goal:** Feedback → weight tuning → supervised rule proposals.

### 8.1 — src/weight-tuner.ts (Skill: weight-tuner)
**Weekly cron:** Loads all `candidate_feedback`, groups by signal, computes correlation between signal presence and `recruiter_action=approved` vs `rejected`. Proposes weight adjustments as new `company_rules` with `enabled=false` (pending approval).

### 8.2 — Dashboard: Settings → Pending Rule Proposals
Shows proposed changes with evidence (e.g., "Pool A candidates accepted 3.2x more often than Pool C — proposed boost +0.05"). Recruiter clicks Approve → rule enabled → trigger fires.

### 8.3 — Crawl Priority Adapter
If Pool A accept rate > 2x Pool B, shift crawl budget 70/30 in search planner.

---

## ✅ PHASE 8 VERIFICATION CHECKLIST
- [ ] Seed `candidate_feedback` with test data (20 approved Pool A, 20 rejected Pool C)
- [ ] Run weight-tuner → pending rule appears in Settings
- [ ] Approve → next orchestrator run uses adjusted weights
- [ ] Crawl budget shift observable in search planner output

---

## 🔬 PHASE 9 — END-TO-END VERIFICATION + HARDENING (Day 12)
**Goal:** Full system test, all compile checks pass, all free-tier limits respected.

### 9.1 — Full Verification Suite
```bash
cd /Users/developer/.hermes/profiles/aria/ARIA

# 1. TypeScript clean compile
npx tsc --noEmit

# 2. Self-test (harvest 50 from 3 sources, enrich, match, reason, outreach)
npm run self-test

# 3. Apply schema (idempotent)
npx tsx src/scripts/setup-db.mjs

# 4. Sync roles from Acceldata careers
npx tsx src/scripts/scrape-acceldata-roles.ts

# 5. Run orchestrator on first active role (dry-run first)
DRY_RUN=true npx tsx src/orchestrator.ts --role acceldata:tam --top 50
DRY_RUN=false npx tsx src/orchestrator.ts --role acceldata:tam --top 50

# 6. Verify cron jobs
hermes cron list

# 7. Verify Kanban
hermes kanban list recruiting

# 8. Start dashboard
cd frontend && npm run dev
```

### Success Criteria
- [ ] All commands exit 0
- [ ] Dashboard loads all 6 tabs with real data
- [ ] 20+ valid candidates for test role
- [ ] Signals populated (no null pools)
- [ ] Outreach drafts reference specific candidate work
- [ ] Morning briefing would deliver to Telegram
- [ ] Rule edit in Settings → logged → next run uses new weight
- [ ] Accept/Reject on candidate → feedback recorded → weight tuner can analyze

---

## 📚 PHASE 10 — DOCUMENTATION + HANDOFF (Day 13)
**Goal:** Complete ARIA-BUILD-LOG.md, final architecture doc, recruiter quickstart, known limitations.

### Deliverables
| Document | Location |
|----------|----------|
| ARIA-BUILD-LOG.md (complete) | Project root |
| FINAL_ARCHITECTURE.md | `documents/system_notes/` |
| RECRUITER_QUICKSTART.md | `documents/system_notes/` — 5-min guide: open dashboard, sync roles, click Run, review candidates, give feedback |
| KNOWN_LIMITATIONS.md | `documents/system_notes/` — network constraints, free-tier caps, model fallback behavior, HNSW limitation |

---

## 🐛 ISSUE / BUG / LEARNING TRACKER
**Append to this section as issues arise:**

| ID | Phase | Type | Description | Status | Resolution |
|----|-------|------|-------------|--------|------------|
| | | | | | |

**Format for new entries:**
```
| BUG-001 | 1 | Bug | detectSignals() not called in enrichment.ts | Fixed | Added call after skill mining, before completeness calc |
| LEARN-001 | 1 | Learning | EXA people search returns 401 with old key | Resolved | Updated EXA_API_KEY in .env |
| ISSUE-001 | 3 | Issue | Kanban idempotency key format causes duplicates | Fixed | Changed to cand-{id}-{stage} |
```

---

## 📦 HANDOFF PROTOCOL FOR NEXT LLM
**When context limit reached or session ends, the next LLM must:**

1. **Read:** `SOUL.md` → `ARIA/AGENTS.md` → `BUILD_INSTRUCTION.md` (this file) → `ARIA-BUILD-LOG.md` (latest phase entry)
2. **Run:** `npx tsc --noEmit` to verify current compile state
3. **Check:** `hermes cron list`, `hermes kanban list recruiting`
4. **Resume:** From the phase marked 🔄 In Progress or the next ⏳ Pending phase
5. **Update:** This document's Phase Tracking section with new entry

**Critical Context to Preserve:**
- Supabase project: `iappfsvqgqsvnhdtpbjb` (ap-southeast-1)
- Pooler: `aws-0-ap-southeast-1.pooler.supabase.com:6543`
- Direct DB (5432) BLOCKED
- GitHub API (443) BLOCKED → heuristic fallback
- YouTube (443) BLOCKED → transcript mining deferred
- Free-tier only: OpenRouter, NVIDIA NIM, EXA, SerpAPI, GitHub, Firecrawl, Supermemory
- 2048-dim embeddings → exact cosine via `<=>` (no HNSW)
- Recruiter: Praveen, Acceldata TAM role `acceldata:tam`
- 9 signal detectors, 3 candidate pools, 20-candidate minimum

---

## 🚨 EMERGENCY ROLLBACK PROCEDURES
| Scenario | Action |
|----------|--------|
| Supabase migration fails | Check pooler connectivity, use psql directly, verify `sql/schema.sql` syntax |
| TypeScript compile fails after changes | `git diff`, revert last change, fix incrementally |
| LLM APIs all failing | Engine falls back to heuristic — verify `model_used = 'deterministic-heuristic'` in reasoning rows |
| Cron jobs not firing | `hermes gateway status`, check launchd service, verify `hermes cron list` |
| Dashboard shows no data | Verify Supabase anon key, RLS policies, `frontend/app/lib/data.ts` fetchers |

---

*This document is the single source of truth for the ARIA build. Update it after every phase. The next LLM should need zero additional context beyond this file, SOUL.md, AGENTS.md, and ARIA-BUILD-LOG.md.*