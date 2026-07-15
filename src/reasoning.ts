// =============================================================================
// ARIA Reasoning Engine — LLM + Heuristic Fit Judgement
// =============================================================================

import { llmReason } from './llm.js';
import type { CandidateRecord, OpenRoleRecord, RoleProfile, ReasoningRecord, DomainSignals } from './types-v2.js';
import CONFIG from './config.js';
import { detectSignals } from './signal-detect.js';

// =============================================================================
// Heuristic Scoring (deterministic fallback)
// =============================================================================

function heuristicScore(candidate: CandidateRecord, role: OpenRoleRecord, roleProfile: RoleProfile): ReasoningRecord {
  const signals = detectSignals(
    candidate.raw_text || '',
    candidate.current_company || null,
    candidate.source as any
  );
  
  // Technical fit: skill overlap
  const requiredSkills = new Set(roleProfile.required_skills.map(s => s.toLowerCase()));
  const candidateSkills = new Set((candidate.skills || []).map(s => s.toLowerCase()));
  const matchedRequired = [...requiredSkills].filter(s => candidateSkills.has(s)).length;
  const technicalFit = requiredSkills.size > 0 ? matchedRequired / requiredSkills.size : 0.3;
  
  // Stability score
  let stabilityScore = 0.5;
  const yoe = candidate.years_experience || 0;
  if (yoe >= 10) stabilityScore = 0.9;
  else if (yoe >= 5) stabilityScore = 0.7;
  else if (yoe >= 2) stabilityScore = 0.5;
  else stabilityScore = 0.3;
  
  // Communication fit
  let communicationFit = 0.5;
  if (signals.conference_speaker) communicationFit = 0.9;
  else if (signals.customer_facing === 'direct') communicationFit = 0.8;
  else if (signals.customer_facing === 'indirect') communicationFit = 0.6;
  
  // Red flags
  const redFlags: string[] = [];
  if (signals.pool === 'C') redFlags.push('Pool C - opportunistic only');
  if (signals.customer_facing === 'none' && roleProfile.customer_facing_level === 'high') {
    redFlags.push('No customer-facing experience for high-touch role');
  }
  if (signals.linux_depth === 'unknown' && roleProfile.required_skills.some(s => s.toLowerCase().includes('linux'))) {
    redFlags.push('No Linux depth signals');
  }
  
  // Strengths
  const strengths: string[] = [];
  if (signals.pool === 'A') strengths.push('Vendor alumni (Pool A)');
  if (signals.platform_role === 'operator') strengths.push('Platform operator DNA');
  if (signals.scale_signals?.length) strengths.push(`Scale: ${signals.scale_signals.join(', ')}`);
  if (signals.linux_depth === 'deep') strengths.push('Deep Linux expertise');
  if (signals.conference_speaker) strengths.push('Conference speaker');
  if (signals.known_enterprise_accounts?.length) strengths.push(`Enterprise accounts: ${signals.known_enterprise_accounts.join(', ')}`);
  if (signals.emerging_tech?.length) strengths.push(`Emerging tech: ${signals.emerging_tech.join(', ')}`);
  
  // Overall score
  const overallScore = Math.round((
    technicalFit * 0.50 +
    stabilityScore * 0.20 +
    communicationFit * 0.20 +
    (1 - redFlags.length * 0.1) * 0.10
  ) * 100) / 100;
  
  const verdict = overallScore >= 0.75 ? 'strong_fit' : overallScore >= 0.55 ? 'potential_fit' : 'weak_fit';
  
  return {
    id: '',
    candidate_id: candidate.id,
    role_key: role.role_key,
    technical_fit: Math.round(technicalFit * 100) / 100,
    stability_score: Math.round(stabilityScore * 100) / 100,
    communication_fit: Math.round(communicationFit * 100) / 100,
    overall_score: overallScore,
    red_flags: redFlags,
    strengths: strengths,
    verdict,
    confidence: 0.6,
    model_used: 'deterministic-heuristic',
    created_at: new Date().toISOString(),
  };
}

// =============================================================================
// LLM-Based Reasoning
// =============================================================================

const REASONING_SYSTEM_PROMPT = `You are ARIA, an expert technical recruiter for Acceldata (Data Observability Platform).
Evaluate candidate fit for a specific role. Output ONLY valid JSON.

Company Context:
- Acceldata: Data Observability Platform monitoring Spark, Kafka, Flink, Iceberg, Druid, Trino, Databricks, Snowflake, K8s
- Internal Stack: Kotlin, VictoriaMetrics, PostgreSQL, ClickHouse, Java, Scala, GraphQL, Python, Elastic, AWS, MongoDB, Grafana, Keycloak, Terraform, Docker, Airflow, Kubernetes, Vault, Jenkins, Go, Solr, Kafka, Amberflo
- Target Roles: Engineering, Customer Success, Sales Engineering, Field Engineering, Support, TAM

Evaluation Criteria:
1. technical_fit (0-1): Match of required skills, platform experience, scale experience
2. stability_score (0-1): Tenure, career progression, not job-hopping
3. communication_fit (0-1): Customer-facing evidence, conference talks, writing
4. red_flags: Concerns (job hopping, skill gaps, no scale, no customer exposure)
5. strengths: Specific evidence (exact companies, projects, scale metrics)
6. verdict: "strong_fit" | "potential_fit" | "weak_fit"
7. confidence: 0-1 (your certainty in this assessment)`;

function buildReasoningPrompt(candidate: CandidateRecord, role: OpenRoleRecord, roleProfile: RoleProfile): string {
  const signals = detectSignals(
    candidate.raw_text || '',
    candidate.current_company || null,
    candidate.source as any
  );
  
  return `ROLE: ${role.title} (${role.role_key})
Team: ${role.team || 'N/A'}
Location: ${role.location || 'Remote'}
Work Type: ${role.work_type || 'Remote'}

JOB DESCRIPTION:
${role.jd_raw}

ROLE PROFILE:
- Required Skills: ${roleProfile.required_skills.join(', ')}
- Nice Skills: ${roleProfile.nice_skills.join(', ')}
- Seniority: ${roleProfile.seniority}
- Customer Facing: ${roleProfile.customer_facing_level}
- Emerging Tech: ${roleProfile.emerging_tech.join(', ')}
- Target Companies: ${roleProfile.target_companies.join(', ')}
- Pool Strategy: ${JSON.stringify(roleProfile.pool_strategy)}

CANDIDATE: ${candidate.name}
Headline: ${candidate.headline || 'N/A'}
Location: ${candidate.location || 'N/A'}
Seniority: ${candidate.seniority || 'N/A'}
Years Experience: ${candidate.years_experience || 'N/A'}
Current Company: ${candidate.current_company || 'N/A'}
Pool: ${signals.pool || 'unknown'}
Platform Role: ${signals.platform_role || 'unknown'}
Scale Signals: ${signals.scale_signals?.join(', ') || 'none'}
Linux Depth: ${signals.linux_depth || 'unknown'}
Customer Facing: ${signals.customer_facing || 'unknown'}
Domains: ${signals.domains?.join(', ') || 'none'}
Conference Speaker: ${signals.conference_speaker ? 'Yes' : 'No'}
Enterprise Accounts: ${signals.known_enterprise_accounts?.join(', ') || 'none'}
Emerging Tech: ${signals.emerging_tech?.join(', ') || 'none'}
Skills: ${(candidate.skills || []).slice(0, 30).join(', ')}

WORK EXPERIENCE:
${candidate.raw_text?.slice(0, 3000) || 'No details available'}

Output JSON with: technical_fit, stability_score, communication_fit, overall_score, red_flags[], strengths[], verdict, confidence`;
}

// =============================================================================
// Main Reasoning Function
// =============================================================================

export async function reasonAboutCandidate(
  candidate: CandidateRecord,
  role: OpenRoleRecord,
  roleProfile: RoleProfile
): Promise<ReasoningRecord> {
  
  // Try LLM first
  if (CONFIG.llm.primary.apiKey || CONFIG.llm.fallback.apiKey) {
    try {
      const prompt = buildReasoningPrompt(candidate, role, roleProfile);
      
      const result = await llmReason(REASONING_SYSTEM_PROMPT, prompt, true);
      
      // Validate and normalize
      return {
        id: '',
        candidate_id: candidate.id,
        role_key: role.role_key,
        technical_fit: Math.max(0, Math.min(1, result.technical_fit || 0)),
        stability_score: Math.max(0, Math.min(1, result.stability_score || 0)),
        communication_fit: Math.max(0, Math.min(1, result.communication_fit || 0)),
        overall_score: Math.max(0, Math.min(1, result.overall_score || 0)),
        red_flags: Array.isArray(result.red_flags) ? result.red_flags : [],
        strengths: Array.isArray(result.strengths) ? result.strengths : [],
        verdict: ['strong_fit', 'potential_fit', 'weak_fit'].includes(result.verdict) ? result.verdict : 'weak_fit',
        confidence: Math.max(0, Math.min(1, result.confidence || 0.7)),
        model_used: 'llm:nvidia',
        created_at: new Date().toISOString(),
      };
    } catch (e) {
      console.warn('[REASONING] LLM failed, using heuristic:', (e as Error).message);
    }
  }
  
  // Fallback to heuristic
  return heuristicScore(candidate, role, roleProfile);
}

// =============================================================================
// Batch Reasoning
// =============================================================================

export async function reasonBatch(
  candidates: CandidateRecord[],
  role: OpenRoleRecord,
  roleProfile: RoleProfile,
  concurrency = 3
): Promise<ReasoningRecord[]> {
  const results: ReasoningRecord[] = [];
  
  for (let i = 0; i < candidates.length; i += concurrency) {
    const batch = candidates.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(c => reasonAboutCandidate(c, role, roleProfile))
    );
    results.push(...batchResults);
    
    // Throttle between batches
    if (i + concurrency < candidates.length) {
      await new Promise(r => setTimeout(r, CONFIG.llm.throttle.minSpacingMs));
    }
  }
  
  return results;
}

export default { reasonAboutCandidate, reasonBatch };