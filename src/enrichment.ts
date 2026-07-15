// =============================================================================
// ARIA Enrichment Orchestrator — Identity → Contact → Work → Projects → Skills → SIGNALS → Completeness
// =============================================================================

import { createHash } from 'crypto';
import type { SourceCandidate, SourceType, CandidateRecord, DomainSignals, EnrichmentStage, EnrichmentStatus, EnrichmentResult, SearchParams, CandidateInsert } from './types-v2.js';
import { store } from './store-v2.js';
import { detectSignals } from './signal-detect.js';
import { extractSkillTokens } from './skill-lexicon.js';
import CONFIG from './config.js';

// =============================================================================
// Helpers
// =============================================================================

function createId(): string {
  return createHash('sha256').update(`${Date.now()}-${Math.random()}`).digest('hex').slice(0, 32);
}

function sleep(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

// =============================================================================
// Stage 1: Identity Discovery
// =============================================================================

async function enrichIdentity(candidate: CandidateRecord): Promise<void> {
  const sourceUrl = candidate.source_url || '';

  // Extract LinkedIn
  const liMatch = sourceUrl.match(/linkedin\.com\/in\/([^/?#]+)/);
  if (liMatch) {
    await store.upsertIdentities([{
      id: createId(),
      candidate_id: candidate.id,
      platform: 'linkedin',
      handle: liMatch[1],
      url: `https://linkedin.com/in/${liMatch[1]}`,
      verified: false,
      created_at: new Date().toISOString(),
    }]);
  }

  // Extract GitHub
  const ghMatch = sourceUrl.match(/github\.com\/([^/?#]+)/);
  if (ghMatch) {
    await store.upsertIdentities([{
      id: createId(),
      candidate_id: candidate.id,
      platform: 'github',
      handle: ghMatch[1],
      url: `https://github.com/${ghMatch[1]}`,
      verified: false,
      created_at: new Date().toISOString(),
    }]);
  }

  // Extract Twitter/X
  const txMatch = sourceUrl.match(/(?:twitter\.com|x\.com)\/([^/?#]+)/);
  if (txMatch) {
    await store.upsertIdentities([{
      id: createId(),
      candidate_id: candidate.id,
      platform: 'twitter',
      handle: txMatch[1],
      url: `https://x.com/${txMatch[1]}`,
      verified: false,
      created_at: new Date().toISOString(),
    }]);
  }

  // Extract emails from raw text
  const emailMatches = (candidate.raw_text || '').match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g);
  if (emailMatches) {
    for (const email of [...new Set(emailMatches)]) {
      await store.upsertIdentities([{
        id: createId(),
        candidate_id: candidate.id,
        platform: 'email',
        handle: email,
        url: `mailto:${email}`,
        verified: false,
        created_at: new Date().toISOString(),
      }]);
    }
  }

  await store.insertEnrichmentLog([{
    id: createId(),
    candidate_id: candidate.id,
    stage: 'identity',
    status: 'ok',
    detail: 'Identities extracted from source URL and raw text',
    created_at: new Date().toISOString(),
  }]);
}

// =============================================================================
// Stage 2: Contact Discovery
// =============================================================================

async function enrichContacts(candidate: CandidateRecord): Promise<void> {
  const raw = candidate.raw_text || '';
  const contacts: any[] = [];

  // Email patterns with confidence
  const emailMatches = [...(candidate.raw_text || '').matchAll(/\b([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\.[A-Z|a-z]{2,})\b/g)];
  for (const match of emailMatches) {
    const email = match[0];
    let confidence = 0.5;
    if (match[1].includes('.') && !match[1].includes('noreply')) confidence = 0.7;
    if (candidate.headline && candidate.headline.toLowerCase().includes(match[1].toLowerCase())) confidence = 0.9;

    contacts.push({
      id: createId(),
      candidate_id: candidate.id,
      type: 'email',
      value: email,
      confidence,
      pii_consent: false,
      created_at: new Date().toISOString(),
    });
  }

  // LinkedIn URL
  const liUrl = candidate.source_url?.includes('linkedin.com') ? candidate.source_url : null;
  if (liUrl) {
    contacts.push({
      id: createId(),
      candidate_id: candidate.id,
      type: 'linkedin',
      value: liUrl,
      confidence: 0.9,
      pii_consent: false,
      created_at: new Date().toISOString(),
    });
  }

  // GitHub URL
  const ghUrl = candidate.source_url?.includes('github.com') ? candidate.source_url : null;
  if (ghUrl) {
    contacts.push({
      id: createId(),
      candidate_id: candidate.id,
      type: 'github',
      value: ghUrl,
      confidence: 0.9,
      pii_consent: false,
      created_at: new Date().toISOString(),
    });
  }

  // Twitter/X URL
  const txUrl = candidate.source_url?.includes('twitter.com') || candidate.source_url?.includes('x.com') ? candidate.source_url : null;
  if (txUrl) {
    contacts.push({
      id: createId(),
      candidate_id: candidate.id,
      type: 'twitter',
      value: txUrl,
      confidence: 0.7,
      pii_consent: false,
      created_at: new Date().toISOString(),
    });
  }

  if (contacts.length) {
    await store.upsertContacts(contacts);
  }

  await store.insertEnrichmentLog([{
    id: createId(),
    candidate_id: candidate.id,
    stage: 'contact',
    status: 'ok',
    detail: `Found ${contacts.length} contacts`,
    created_at: new Date().toISOString(),
  }]);
}

// =============================================================================
// Stage 3: Work Experience Parsing
// =============================================================================

const COMPANY_PATTERNS = [
  /([A-Z][A-Za-z0-9\s&.]+)\s*[—-]\s*([A-Z][A-Za-z\s]+)/g,
  /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+at\s+([A-Z][A-Za-z0-9\s&.]+)/g,
  /([A-Z][A-Za-z0-9\s&.]+)\s*\|\s*([A-Z][A-Za-z\s]+)/g,
];

const DATE_PATTERNS = [
  /(\d{4})\s*[-–]\s*(\d{4}|present|current)/gi,
  /(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}\s*[-–]\s*(?:\d{4}|present|current)/gi,
  /\d{1,2}\/\d{4}\s*[-–]\s*(?:\d{1,2}\/\d{4}|present|current)/gi,
];

const SENIORITY_TITLES = [
  'principal', 'staff', 'lead', 'senior', 'director', 'vp', 'vice president',
  'head of', 'chief', 'cto', 'cfo', 'ceo', 'coo', 'founder', 'co-founder',
  'architect', 'manager', 'engineering manager', 'tech lead',
];

function parseWorkExperience(rawText: string): any[] {
  const experiences: any[] = [];
  const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);

  for (const line of lines) {
    for (const pattern of COMPANY_PATTERNS) {
      let match;
      while ((match = pattern.exec(line)) !== null) {
        const [, company, title] = match;
        if (company && title && company.length > 2 && title.length > 2) {
          let startDate: string | undefined;
          let endDate: string | undefined;
          let current = false;

          const dateContext = rawText.slice(Math.max(0, rawText.indexOf(line) - 200), rawText.indexOf(line) + 200);
          for (const dPattern of DATE_PATTERNS) {
            const dMatch = dPattern.exec(dateContext);
            if (dMatch) {
              startDate = dMatch[1];
              endDate = dMatch[2].toLowerCase().includes('present') || dMatch[2].toLowerCase().includes('current') ? undefined : dMatch[2];
              current = dMatch[2].toLowerCase().includes('present') || dMatch[2].toLowerCase().includes('current');
              break;
            }
          }

          const seniority = SENIORITY_TITLES.some(s => title.toLowerCase().includes(s)) ? 'senior' : 'mid';

          experiences.push({
            company: company.trim(),
            title: title.trim(),
            start_date: startDate ? `${startDate}-01` : undefined,
            end_date: endDate ? `${endDate}-01` : undefined,
            tenure_months: startDate ? (current ? (new Date().getFullYear() - parseInt(startDate)) * 12 : (parseInt(endDate || new Date().getFullYear().toString()) - parseInt(startDate)) * 12) : undefined,
            current: current || false,
            description: line,
            seniority,
          });
        }
      }
    }
  }

  // Deduplicate by company+title
  const seen = new Set<string>();
  return experiences.filter(e => {
    const key = `${e.company}|${e.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function enrichWorkExperience(candidate: CandidateRecord): Promise<void> {
  const raw = candidate.raw_text || '';
  const experiences = parseWorkExperience(raw);

  if (experiences.length) {
    await store.upsertWorkExperience(experiences.map(e => ({
      id: createId(),
      candidate_id: candidate.id,
      company: e.company,
      title: e.title,
      start_date: e.start_date,
      end_date: e.end_date,
      tenure_months: e.tenure_months,
      current: e.current,
      description: e.description,
      created_at: new Date().toISOString(),
    })));
  }

  // Infer seniority and years_experience
  const maxTenure = Math.max(...experiences.map(e => e.tenure_months || 0), 0);
  const yearsExp = Math.round(maxTenure / 12);
  const seniority = experiences.some(e => SENIORITY_TITLES.some(s => e.title.toLowerCase().includes(s))) ? 'senior' : (yearsExp >= 5 ? 'mid' : 'junior');

  await store.updateCandidate(candidate.id, {
    seniority,
    years_experience: yearsExp,
  });

  await store.insertEnrichmentLog([{
    id: createId(),
    candidate_id: candidate.id,
    stage: 'work',
    status: 'ok',
    detail: `Parsed ${experiences.length} roles, ${yearsExp}yrs exp, seniority: ${seniority}`,
    created_at: new Date().toISOString(),
  }]);
}

// =============================================================================
// Stage 4: Project Extraction
// =============================================================================

const PROJECT_KEYWORDS = [
  'built', 'developed', 'created', 'designed', 'architected', 'implemented',
  'launched', 'shipped', 'delivered', 'maintains', 'maintained', 'contributed to',
  'open source', 'oss', 'github.com',
];

async function enrichProjects(candidate: CandidateRecord): Promise<void> {
  const raw = candidate.raw_text || '';
  const projects: any[] = [];

  const sentences = (candidate.raw_text || '').split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    if (PROJECT_KEYWORDS.some(kw => lower.includes(kw))) {
      const techStack = extractSkillTokens(sentence);
      
      projects.push({
        id: createId(),
        candidate_id: candidate.id,
        name: sentence.slice(0, 100),
        description: sentence,
        tech_stack: extractSkillTokens(sentence),
        impact_signals: extractImpactSignals(sentence),
        url: candidate.source_url,
        source: candidate.source || 'enrichment',
        created_at: new Date().toISOString(),
      });
    }
  }

  // Deduplicate
  const seen = new Set<string>();
  const unique = projects.filter(p => {
    const key = p.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  if (unique.length) {
    await store.upsertProjects(unique);
  }

  await store.insertEnrichmentLog([{
    id: createId(),
    candidate_id: candidate.id,
    stage: 'project',
    status: 'ok',
    detail: `Extracted ${unique.length} projects`,
    created_at: new Date().toISOString(),
  }]);
}

function extractImpactSignals(text: string): string[] {
  const signals: string[] = [];
  const patterns = [
    /\b\d+\s*(?:TB|GB|MB|PB)\b/gi,
    /\b\d+\s*(?:nodes?|instances?|clusters?|servers?)\b/gi,
    /\b(?:reduced|improved|increased|decreased|optimized)\s+\d+%/gi,
    /\b(?:latency|throughput|performance)\s+(?:improved|reduced|optimized)/gi,
    /\b\d+x\s+(?:faster|speedup|improvement)\b/gi,
  ];
  
  for (const pattern of patterns) {
    const matches = text.match(pattern);
    if (matches) signals.push(...matches);
  }
  return signals;
}

// =============================================================================
// Stage 5: Skill Mining
// =============================================================================

async function enrichSkills(candidate: CandidateRecord): Promise<void> {
  const tokens = extractSkillTokens(candidate.raw_text || '');
  
  if (tokens.length) {
    // Get taxonomy skills
    const taxonomy = await store.getSkillsTaxonomy();
    const taxonomyMap = new Map(taxonomy.map(t => [t.skill.toLowerCase(), t.skill]));
    
    const candidateSkills = tokens
      .map(t => taxonomyMap.get(t.toLowerCase()) || t)
      .filter((v, i, a) => a.indexOf(v) === i) // dedupe
      .map(skill => ({
        candidate_id: candidate.id,
        skill_id: skill,
        evidence: [`Found in raw text: ${(candidate.raw_text || '').slice(0, 200)}`],
        created_at: new Date().toISOString(),
      }));

    if (candidateSkills.length) {
      await store.upsertCandidateSkills(candidateSkills);
    }

    // Update candidate skills array
    const allSkills = Array.from(new Set([...(candidate.skills || []), ...tokens]));
    await store.updateCandidate(candidate.id, { skills: allSkills });

    await store.insertEnrichmentLog([{
      id: createId(),
      candidate_id: candidate.id,
      stage: 'skill',
      status: 'ok',
      detail: `Mined ${tokens.length} skills, ${candidateSkills.length} mapped to taxonomy`,
      created_at: new Date().toISOString(),
    }]);
  } else {
    await store.insertEnrichmentLog([{
      id: createId(),
      candidate_id: candidate.id,
      stage: 'skill',
      status: 'skipped',
      detail: 'No skills found in raw text',
      created_at: new Date().toISOString(),
    }]);
  }
}

// =============================================================================
// Stage 6: SIGNAL DETECTION (THE CRITICAL STAGE)
// =============================================================================

async function enrichSignals(candidate: CandidateRecord): Promise<DomainSignals> {
  const raw = candidate.raw_text || '';
  const company = (candidate as any).current_company || null;
  const sourceType = (candidate.source as SourceType) || 'unknown';
  
  const signals = detectSignals(raw, company, candidate.source as SourceType);
  
  // Persist signals to candidate record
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
    data_completeness: calculateCompleteness(candidate, signals),
    enrichment_status: 'complete',
    last_enriched_at: new Date().toISOString(),
  });

  await store.insertEnrichmentLog([{
    id: createId(),
    candidate_id: candidate.id,
    stage: 'signal',
    status: 'ok',
    detail: `Signals detected: pool=${signals.pool}, role=${signals.platform_role}, customer_facing=${signals.customer_facing}`,
    created_at: new Date().toISOString(),
  }]);

  return signals;
}

function calculateCompleteness(candidate: CandidateRecord, signals: DomainSignals): number {
  let score = 0;
  const hasIdentity = (candidate.raw_text || '').length > 50;
  const hasContact = (candidate.raw_text || '').includes('@');
  const hasWork = (candidate.raw_text || '').includes('at ') || (candidate.raw_text || '').includes(' at ');
  const hasProject = (candidate.raw_text || '').includes('built') || (candidate.raw_text || '').includes('developed');
  const hasSkill = (candidate.skills || []).length > 0;
  const hasSignal = signals.pool !== 'unknown';
  
  if (hasIdentity) score += 0.15;
  if (candidate.raw_text?.includes('@')) score += 0.15;
  if (hasWork) score += 0.25;
  if (hasProject) score += 0.10;
  if ((candidate.skills || []).length > 0) score += 0.15;
  if (signals.pool !== 'unknown') score += 0.20;
  
  return Math.round(score * 100) / 100;
}

// =============================================================================
// Main Enrichment Pipeline
// =============================================================================

export async function enrichCandidate(sourceCandidate: SourceCandidate, sourceType: SourceType, roleKey?: string): Promise<any> {
  // 1. Upsert base candidate
  const candidateInsert = {
    name: sourceCandidate.name,
    full_name: sourceCandidate.name,
    headline: sourceCandidate.headline,
    location: sourceCandidate.location,
    seniority: undefined,
    years_experience: undefined,
    data_completeness: 0.0,
    source: sourceCandidate.source_type,
    source_url: sourceCandidate.source_url,
    raw_text: sourceCandidate.raw_text,
    skills: [],
    industry: [],
    embedding: [],
    enrichment_status: 'pending',
    pool: undefined,
    platform_role: undefined,
    scale_signals: [],
    linux_depth: undefined,
    customer_facing: undefined,
    domains: [],
    conference_speaker: false,
    known_enterprise_accounts: [],
    emerging_tech: [],
    role_key: roleKey,
    current_company: sourceCandidate.current_company,
    raw_payload: sourceCandidate.raw_payload || {},
  };

  const candidate = await store.upsertCandidate(candidateInsert);

  // Persist source
  await store.upsertSources([{
    id: createId(),
    candidate_id: candidate.id,
    source_type: sourceCandidate.source_type,
    source_url: sourceCandidate.source_url,
    raw_payload: sourceCandidate.raw_payload || {},
    collected_at: new Date().toISOString(),
  }]);

  // Run enrichment pipeline
  await enrichIdentity(candidate);
  await enrichContacts(candidate);
  await enrichWorkExperience(candidate);
  await enrichProjects(candidate);
  await enrichSkills(candidate);
  const signals = await enrichSignals(candidate);

  // Re-fetch candidate with updates
  const enriched = await store.getCandidate(candidate.id);
  if (!enriched) throw new Error('Candidate not found after enrichment');

  return {
    candidateId: candidate.id,
    signals,
    completeness: enriched.data_completeness,
  };
}

export async function enrichBatch(candidateIds: string[], roleKey: string, batchSize = 10): Promise<any[]> {
  const results: any[] = [];
  
  for (let i = 0; i < candidateIds.length; i += batchSize) {
    const batch = candidateIds.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(id => store.getCandidate(id).then(c => c ? {
        name: c.name,
        headline: c.headline,
        location: c.location,
        source_url: c.source_url,
        source_type: c.source as SourceType,
        raw_text: c.raw_text,
        source: c.source,
        current_company: (c as any).current_company,
        current_title: (c as any).current_title,
      } as any : null))
    );
    
    results.push(...batchResults.filter(Boolean));
    
    if (i + batchSize < candidateIds.length) {
      await sleep(CONFIG.llm.throttle.minSpacingMs);
    }
  }
  
  return results;
}

export default { enrichCandidate, enrichBatch };