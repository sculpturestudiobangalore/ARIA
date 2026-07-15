// =============================================================================
// ARIA Types v2 — Relational data model mirroring Supabase schema (20 tables)
// =============================================================================

export type SourceType = 
  | 'github' 
  | 'arxiv' 
  | 'stackexchange' 
  | 'devto' 
  | 'hackernews' 
  | 'linkedin_dork' 
  | 'google_dork'
  | 'firecrawl' 
  | 'proxycurl' 
  | 'exa';

export type PlatformType = 
  | 'linkedin' 
  | 'github' 
  | 'twitter' 
  | 'devto' 
  | 'arxiv' 
  | 'wellfound' 
  | 'personal'
  | 'email';

export type EnrichmentStage =
  | 'identity' 
  | 'contact' 
  | 'work' 
  | 'project' 
  | 'skill' 
  | 'signal' 
  | 'complete';

export type EnrichmentStatus = 'ok' | 'skipped' | 'failed';

export type PoolTier = 'A' | 'B' | 'C' | 'unknown';

export type PlatformRole = 'operator' | 'consumer' | 'architect' | 'unknown';

export type LinuxDepth = 'deep' | 'moderate' | 'shallow' | 'unknown';

export type CustomerFacing = 'direct' | 'indirect' | 'none' | 'unknown';

export type SkillCategory = 
  | 'lang' 
  | 'data' 
  | 'stream' 
  | 'cloud' 
  | 'ml' 
  | 'obs' 
  | 'governance' 
  | 'infra' 
  | 'ui' 
  | 'other';

export type ContactType = 'email' | 'linkedin' | 'github' | 'twitter' | 'phone';

export type RuleGroup = 
  | 'signal_boost' 
  | 'signal_penalty' 
  | 'knockout' 
  | 'auto_keep' 
  | 'exclude_group';

export type RecomputeScope = 're_rank' | 're_enrich' | 're_match' | 'full_rebuild';

export type ChangeType = 'insert' | 'update' | 'delete';

export type RecruiterAction = 
  | 'approved' 
  | 'rejected' 
  | 'shortlisted' 
  | 'interviewed' 
  | 'hired';

export type RoleStatus = 'pending_review' | 'active' | 'closed';

export type WorkType = 'remote' | 'hybrid' | 'onsite';

export type GapType = 'volume' | 'quality' | 'skill_depth' | 'seniority' | 'location';

export type SourceCandidate = {
  name: string;
  headline?: string;
  location?: string;
  source_url: string;
  source_type: SourceType;
  raw_text: string;
  raw_payload?: Record<string, unknown>;
  current_company?: string;
  current_title?: string;
};

export type CandidateInsert = {
  name: string;
  full_name?: string;
  headline?: string;
  location?: string;
  seniority?: string;
  years_experience?: number;
  data_completeness: number;
  source: string;
  source_url: string;
  raw_text: string;
  skills: string[];
  industry: string[];
  embedding?: number[];
  enrichment_status: string;
  pool?: PoolTier;
  platform_role?: PlatformRole;
  scale_signals?: string[];
  linux_depth?: LinuxDepth;
  customer_facing?: CustomerFacing;
  domains?: string[];
  conference_speaker?: boolean;
  known_enterprise_accounts?: string[];
  emerging_tech?: string[];
  role_key?: string;
  current_company?: string;
  raw_payload?: Record<string, unknown>;
};

export type CandidateRecord = CandidateInsert & {
  id: string;
  created_at: string;
  updated_at: string;
  last_enriched_at?: string;
};

export type IdentityRecord = {
  id: string;
  candidate_id: string;
  platform: PlatformType;
  handle: string;
  url?: string;
  verified: boolean;
  created_at: string;
};

export type ContactRecord = {
  id: string;
  candidate_id: string;
  type: ContactType;
  value: string;
  confidence: number;
  pii_consent: boolean;
  created_at: string;
};

export type WorkExperienceRecord = {
  id: string;
  candidate_id: string;
  company: string;
  title: string;
  start_date?: string;
  end_date?: string;
  tenure_months?: number;
  current: boolean;
  description?: string;
  created_at: string;
};

export type EducationRecord = {
  id: string;
  candidate_id: string;
  institution: string;
  degree?: string;
  field?: string;
  graduation_year?: number;
  created_at: string;
};

export type ProjectRecord = {
  id: string;
  candidate_id: string;
  name: string;
  description?: string;
  tech_stack: string[];
  impact_signals: string[];
  url?: string;
  source?: string;
  created_at: string;
};

export type SkillTaxonomyRecord = {
  skill: string;
  category: SkillCategory;
  aliases: string[];
};

export type CandidateSkillRecord = {
  candidate_id: string;
  skill_id: string;
  evidence: string[];
  created_at: string;
};

export type SourceRecord = {
  id: string;
  candidate_id: string;
  source_type: SourceType;
  source_url: string;
  raw_payload: Record<string, unknown>;
  collected_at: string;
};

export type EnrichmentLogRecord = {
  id: string;
  candidate_id: string;
  stage: EnrichmentStage;
  status: EnrichmentStatus;
  detail?: string;
  created_at: string;
};

export type DomainSignals = {
  pool: PoolTier;
  platform_role: PlatformRole;
  scale_signals: string[];
  linux_depth: LinuxDepth;
  customer_facing: CustomerFacing;
  domains: string[];
  conference_speaker: boolean;
  known_enterprise_accounts: string[];
  emerging_tech: string[];
};

export type ReasoningRecord = {
  id: string;
  candidate_id: string;
  role_key: string;
  technical_fit: number;
  stability_score: number;
  communication_fit: number;
  overall_score: number;
  red_flags: string[];
  strengths: string[];
  verdict: string;
  confidence: number;
  model_used: string;
  created_at: string;
};

export type OutreachStrategyRecord = {
  id: string;
  candidate_id: string;
  role_key: string;
  primary_channel: 'email' | 'linkedin' | 'github' | 'twitter';
  subject_line: string;
  pitch: string;
  angle: string;
  follow_up: string;
  confidence: number;
  model_used: string;
  created_at: string;
};

export type MatchRunRecord = {
  id: string;
  role_key: string;
  jd_text: string;
  embedding_model: string;
  top_k: number;
  created_at: string;
  duration_ms: number;
};

export type MatchResult = {
  candidate_id: string;
  name: string;
  headline?: string;
  location?: string;
  score: number;
  skill_overlap_pct: number;
  location_match: number;
  stability: number;
  pool?: PoolTier;
  platform_role?: PlatformRole;
  customer_facing?: CustomerFacing;
  knockout?: boolean;
  auto_keep?: boolean;
  rule_boosts?: string[];
  rule_penalties?: string[];
};

export type RoleProfile = {
  required_skills: string[];
  nice_skills: string[];
  seniority: string;
  customer_facing_level: 'high' | 'medium' | 'low' | 'none';
  emerging_tech: string[];
  target_companies: string[];
  pool_strategy: Record<PoolTier, 'primary' | 'secondary' | 'opportunistic'>;
  search_queries: string[];
};

export type OpenRoleRecord = {
  id: string;
  role_key: string;
  title: string;
  team?: string;
  location?: string;
  work_type?: WorkType;
  jd_raw: string;
  jd_hash: string;
  role_profile: RoleProfile;
  status: RoleStatus;
  embedding?: number[];
  created_at: string;
  updated_at: string;
};

export type CompanyRuleRecord = {
  id: string;
  rule_group: RuleGroup;
  rule_name: string;
  condition_json: Record<string, unknown>;
  adjustment_value: number;
  enabled: boolean;
  created_at: string;
  updated_by?: string;
};

export type RuleChangeLogRecord = {
  id: string;
  rule_id?: string;
  change_type: ChangeType;
  old_value?: Record<string, unknown>;
  new_value?: Record<string, unknown>;
  recompute_scope: RecomputeScope;
  triggered_by?: string;
  created_at: string;
};

export type SourceRegistryRecord = {
  id: string;
  source_name: string;
  adapter_module: string;
  enabled: boolean;
  free_tier_limit: number;
  config_json: Record<string, unknown>;
  last_run_at?: string;
  yield_rate?: number;
  enrichment_rate?: number;
  failure_rate?: number;
};

export type SourceRecommendationRecord = {
  id: string;
  source_name: string;
  description: string;
  api_key_required: boolean;
  config_schema: Record<string, unknown>;
  status: 'pending' | 'approved' | 'rejected';
  requested_by?: string;
  reviewed_by?: string;
  reviewed_at?: string;
};

export type CandidateFeedbackRecord = {
  id: string;
  candidate_id: string;
  role_key: string;
  recruiter_action: RecruiterAction;
  notes?: string;
  score_at_feedback: number;
  created_at: string;
};

export type LearningWeightRecord = {
  id: string;
  role_key: string;
  signal_name: string;
  weight: number;
  evidence_strength: number;
  last_updated: string;
};

export type RoleSearchRunRecord = {
  id: string;
  role_key: string;
  gap_type: GapType;
  source_type: SourceType;
  query: string;
  candidates_found: number;
  candidates_enriched: number;
  executed_at: string;
};

export type SearchParams = {
  query?: string;
  limit?: number;
  roleKey?: string;
};

export type HarvestResult = {
  totalFound: number;
  bySource: Record<SourceType, number>;
  byPool: Record<PoolTier, number>;
  errors: Array<{ source: SourceType; error: string }>;
};

export type EnrichmentResult = {
  candidateId: string;
  signals: DomainSignals;
  completeness: number;
  stagesCompleted: EnrichmentStage[];
  errors: string[];
};

export type LLMConfig = {
  primary: { provider: 'nvidia'; model: string; rpm: number; apiKey: string; baseUrl: string };
  fallback: { provider: 'openrouter'; model: string; apiKey: string; baseUrl: string };
  embeddings: { provider: 'openrouter'; model: string; dim: number; apiKey: string; baseUrl: string };
  throttle: { minSpacingMs: number; maxRetries: number; backoffBaseMs: number };
};

export type NetworkConfig = {
  githubBlocked: boolean;
  youtubeBlocked: boolean;
  poolerOnly: boolean;
};

export type BudgetConfig = {
  dailyEnrichment: number;
  dailyHarvest: number;
  dailyReasoning: number;
};

export type MatchConfig = {
  minValidCandidates: number;
  validityThreshold: number;
  scoreThreshold: number;
};

export type SourceConfig = {
  enabled: boolean;
  freeTierLimit: number;
  configJson: Record<string, unknown>;
};

export type SourceAdapter = {
  name: SourceType;
  search: (params: SearchParams) => Promise<SourceCandidate[]>;
  enrich?: (candidate: SourceCandidate) => Promise<Partial<CandidateRecord>>;
};

export type LLMProvider = {
  name: string;
  available: () => boolean;
  call: (prompt: string, opts?: { maxTokens?: number; responseFormat?: 'json' }) => Promise<string | null>;
};

export type Config = {
  supabase: {
    url: string;
    anonKey: string;
    serviceKey: string;
    poolerUrl: string;
    projectId: string;
  };
  llm: LLMConfig;
  sources: Record<SourceType, SourceConfig>;
  budgets: BudgetConfig;
  network: NetworkConfig;
  match: MatchConfig;
  dryRun: boolean;
};