// =============================================================================
// ARIA Matching Engine — JD Embedding → Hybrid Scoring → Rules Engine
// =============================================================================

import { getEmbedding } from './llm.js';
import type { CandidateRecord, DomainSignals, OpenRoleRecord, RoleProfile, MatchResult, CompanyRuleRecord, WorkType, PoolTier } from './types-v2.js';
import { store } from './store-v2.js';
import CONFIG from './config.js';
import { detectSignals } from './signal-detect.js';
import { extractSkillTokens } from './skill-lexicon.js';

// =============================================================================
// Hybrid Scoring Weights
// =============================================================================

const SCORE_WEIGHTS = {
  semantic: 0.45,
  skillOverlap: 0.30,
  location: 0.10,
  stability: 0.15,
};

// =============================================================================
// Cosine Similarity (exact, no HNSW)
// =============================================================================

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// =============================================================================
// Apply Company Rules
// =============================================================================

function applyRules(
  baseScore: number,
  candidate: CandidateRecord,
  roleProfile: RoleProfile,
  rules: CompanyRuleRecord[]
): { score: number; boosts: string[]; penalties: string[]; knockout: boolean; autoKeep: boolean } {
  let score = baseScore;
  const boosts: string[] = [];
  const penalties: string[] = [];
  let knockout = false;
  let autoKeep = false;
  
  const signals = detectSignals(
    candidate.raw_text || '',
    candidate.current_company || null,
    candidate.source as any
  );
  
  for (const rule of rules) {
    if (!rule.enabled) continue;
    
    const condition = rule.condition_json as Record<string, any>;
    let matches = true;
    
    // Evaluate conditions
    for (const [key, expected] of Object.entries(condition)) {
      if (key === 'pool' && signals.pool !== expected) matches = false;
      else if (key === 'customer_facing' && signals.customer_facing !== expected) matches = false;
      else if (key === 'conference_speaker' && signals.conference_speaker !== expected) matches = false;
      else if (key === 'linux_depth' && signals.linux_depth !== expected) matches = false;
      else if (key === 'scale_signals_contains' && !signals.scale_signals?.includes(expected)) matches = false;
      else if (key === 'domains_contains' && !signals.domains?.includes(expected)) matches = false;
      else if (key === 'emerging_tech_contains' && !signals.emerging_tech?.includes(expected)) matches = false;
      else if (key === 'platform_role' && signals.platform_role !== expected) matches = false;
      else if (key === 'platform_role_not' && signals.platform_role === expected) matches = false;
      else if (key === 'known_enterprise_accounts_gt' && (signals.known_enterprise_accounts?.length || 0) <= expected) matches = false;
      else if (key === 'years_experience_lt' && (candidate.years_experience || 0) >= expected) matches = false;
      else if (key === 'scale_signals_empty' && signals.scale_signals?.length) matches = false;
    }
    
    if (!matches) continue;
    
    // Apply adjustment
    if (rule.rule_group === 'signal_boost') {
      score += rule.adjustment_value;
      boosts.push(`${rule.rule_name}: +${rule.adjustment_value}`);
    } else if (rule.rule_group === 'signal_penalty') {
      score += rule.adjustment_value; // negative
      penalties.push(`${rule.rule_name}: ${rule.adjustment_value}`);
    } else if (rule.rule_group === 'knockout') {
      knockout = true;
    } else if (rule.rule_group === 'auto_keep') {
      autoKeep = true;
    }
  }
  
  return { score: Math.max(0, Math.min(1, score)), boosts, penalties, knockout, autoKeep };
}

// =============================================================================
// Main Match Function
// =============================================================================

export async function matchCandidates(roleKey: string, topK = 50): Promise<MatchResult[]> {
  // 1. Get role with embedding
  const roles = await store.getOpenRoles();
  const role = roles.find(r => r.role_key === roleKey);
  if (!role) throw new Error(`Role not found: ${roleKey}`);
  
  if (!role.embedding || role.embedding.length === 0) {
    throw new Error(`Role ${roleKey} has no embedding`);
  }
  
  // 2. Get all candidates with embeddings
  const { data: candidates, error } = await store.getAdmin()
    .from('candidates')
    .select('*')
    .not('embedding', 'is', null)
    .neq('enrichment_status', 'failed');
  
  if (error) throw error;
  if (!candidates || candidates.length === 0) return [];
  
  // 3. Compute hybrid scores
  const results: MatchResult[] = [];
  const rules = await store.getCompanyRules();
  
  for (const candidate of candidates) {
    if (!candidate.embedding || candidate.embedding.length === 0) continue;
    
    // Semantic similarity
    const semantic = cosineSimilarity(role.embedding, candidate.embedding);
    
    // Skill overlap
    const requiredSkills = new Set(role.role_profile.required_skills.map((s: string) => s.toLowerCase()));
    const candidateSkills = new Set((candidate.skills || []).map((s: string) => s.toLowerCase()));
    const matched = [...requiredSkills].filter(s => candidateSkills.has(s)).length;
    const skillOverlap = requiredSkills.size > 0 ? matched / requiredSkills.size : 0;
    
    // Location match
    const locationMatch = candidate.location && role.location 
      ? (candidate.location.toLowerCase().includes(role.location.toLowerCase()) 
         || role.location.toLowerCase().includes(candidate.location.toLowerCase()) ? 1 : 0)
      : 0.5;
    
    // Stability
    const stability = candidate.years_experience 
      ? Math.min(1, candidate.years_experience / 10)
      : 0.3;
    
    // Base hybrid score
    let baseScore = 
      semantic * SCORE_WEIGHTS.semantic +
      skillOverlap * SCORE_WEIGHTS.skillOverlap +
      locationMatch * SCORE_WEIGHTS.location +
      stability * SCORE_WEIGHTS.stability;
    
    // Apply rules
    const { score, boosts, penalties, knockout, autoKeep } = applyRules(
      baseScore,
      candidate,
      role.role_profile,
      rules
    );
    
    // Get signals for output
    const signals = detectSignals(
      candidate.raw_text || '',
      candidate.current_company || null,
      candidate.source as any
    );
    
    results.push({
      candidate_id: candidate.id,
      name: candidate.name,
      headline: candidate.headline,
      location: candidate.location,
      score,
      skill_overlap_pct: Math.round(skillOverlap * 100),
      location_match: locationMatch,
      stability,
      pool: signals.pool,
      platform_role: signals.platform_role,
      customer_facing: signals.customer_facing,
      knockout,
      auto_keep: autoKeep,
      rule_boosts: boosts,
      rule_penalties: penalties,
    });
  }
  
  // Sort by score descending
  results.sort((a, b) => b.score - a.score);
  
  // Log match run
  await store.getAdmin().from('match_runs').insert({
    role_key: roleKey,
    jd_text: role.jd_raw,
    embedding_model: CONFIG.llm.embeddings.model,
    top_k: topK,
    created_at: new Date().toISOString(),
    duration_ms: 0, // Would track actual duration
  });
  
  return results.slice(0, topK);
}

// =============================================================================
// JD Ingestion
// =============================================================================

export async function ingestRole(roleData: {
  role_key: string;
  title: string;
  team?: string;
  location?: string;
  work_type?: string;
  jd_raw: string;
}): Promise<OpenRoleRecord> {
  // Extract skills from JD
  const jdSkills = extractSkillTokens(roleData.jd_raw);
  
  // Determine seniority
  const seniority = roleData.jd_raw.toLowerCase().includes('senior') || 
                    roleData.jd_raw.toLowerCase().includes('lead') ||
                    roleData.jd_raw.toLowerCase().includes('principal') ||
                    roleData.jd_raw.toLowerCase().includes('staff')
    ? 'senior'
    : roleData.jd_raw.toLowerCase().includes('junior') ? 'junior' : 'mid';
  
  // Customer facing level
  let customer_facing_level: 'high' | 'medium' | 'low' | 'none' = 'none';
  const jdLower = roleData.jd_raw.toLowerCase();
  if (jdLower.includes('customer facing') || jdLower.includes('customer-facing') || 
      jdLower.includes('tam') || jdLower.includes('technical account manager') || 
      jdLower.includes('solutions architect') || jdLower.includes('sales engineer')) {
    customer_facing_level = 'high';
  } else if (jdLower.includes('support') || jdLower.includes('success') || 
             jdLower.includes('field engineer') || jdLower.includes('customer success')) {
    customer_facing_level = 'medium';
  } else if (jdLower.includes('collaborate') || jdLower.includes('stakeholder')) {
    customer_facing_level = 'low';
  }
  
  // Emerging tech
  const emergingTech = [
    'iceberg', 'delta lake', 'polaris', 'druid', 'pinot', 'trino', 
    'flink sql', 'kafka kraft', 'kubernetes operator', 'gitops', 'ebpf', 'wasm'
  ].filter(tech => jdLower.includes(tech));
  
  // Target companies
  const targetCompanies = [
    'Databricks', 'Confluent', 'Cloudera', 'Dremio', 'Tabular', 'Onehouse',
    'Snowflake', 'Monte Carlo', 'Fivetran', 'dbt Labs', 'Atlan', 'Alation',
    'Hashicorp', 'Rancher', 'Nutanix', 'Cockroach Labs', 'SingleStore',
    'Apple', 'LinkedIn', 'Uber', 'Pinterest', 'Lyft', 'Airbnb', 'Stripe',
    'Square', 'Salesforce', 'Splunk', 'Nvidia', 'NetApp', 'Oracle', 'IBM'
  ];
  
  // Pool strategy
  const pool_strategy: Record<PoolTier, 'primary' | 'secondary' | 'opportunistic'> = { A: 'primary', B: 'secondary', C: 'opportunistic', unknown: 'opportunistic' };
  
  // Search queries
  const search_queries = [
    `site:linkedin.com/in "Technical Account Manager" Cloudera OR Confluent OR Databricks`,
    `site:linkedin.com/in "Solutions Architect" "Apache Kafka" OR "Apache Spark"`,
    `site:linkedin.com/in "Platform Engineer" "25 node" OR "50 node" OR "100 node"`,
  ];
  
  const roleProfile: RoleProfile = {
    required_skills: jdSkills.slice(0, 15),
    nice_skills: jdSkills.slice(15, 30),
    seniority,
    customer_facing_level,
    emerging_tech: emergingTech,
    target_companies: targetCompanies,
    pool_strategy,
    search_queries,
  };
  
  // Embedding
  const jdText = `${roleData.title} ${roleData.jd_raw} ${jdSkills.join(' ')}`;
  const embedding = await getEmbedding(jdText);
  
  // Hash
  const encoder = new TextEncoder();
  const data = encoder.encode(roleData.jd_raw);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const jd_hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  
  // Upsert role
  const roleRecord: Partial<OpenRoleRecord> = {
    role_key: roleData.role_key,
    title: roleData.title,
    team: roleData.team,
    location: roleData.location,
    work_type: roleData.work_type as any,
    jd_raw: roleData.jd_raw,
    jd_hash,
    role_profile: roleProfile,
    status: 'active',
    embedding,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  
  const { data: role, error } = await store.getAdmin()
    .from('open_roles')
    .upsert(roleRecord, { onConflict: 'role_key' })
    .select()
    .single();
  
  if (error) throw error;
  return role;
}

export default { matchCandidates, ingestRole };