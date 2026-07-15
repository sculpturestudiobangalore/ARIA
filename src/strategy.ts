// =============================================================================
// ARIA Strategy Engine — Pool-Aware Outreach Templates
// =============================================================================

import { llmReason } from './llm.js';
import type { CandidateRecord, OpenRoleRecord, RoleProfile, OutreachStrategyRecord, DomainSignals, PoolTier } from './types-v2.js';
import CONFIG from './config.js';
import { detectSignals } from './signal-detect.js';

// =============================================================================
// Template Type
// =============================================================================

type PoolTemplate = {
  subjectLines: string[];
  pitchTemplates: string[];
  angle: string;
  channelPriority: string[];
};

const POOL_TEMPLATES: Record<PoolTier, PoolTemplate> = {
  A: {
    subjectLines: [
      'Your {company} experience + Acceldata\'s mission',
      'From {company} to Acceldata: scaling data observability',
      'Your work on {tech} at {company} caught my attention',
    ],
    pitchTemplates: [
      `Hi {name},

I came across your work at {company} — specifically your experience with {tech_stack}. 

At Acceldata, we're building the data observability platform that companies like Databricks, Confluent, and Cloudera alumni actually want to use. We monitor Spark, Kafka, Flink, Iceberg, Druid, Trino, and the modern data stack at enterprise scale (petabytes, 100+ node clusters).

Your background building/operating {tech} at {company} is exactly the profile we need for our {role_title} role. You understand the pain of silent data corruption, pipeline drift, and the 3 AM pages when a 50-node Kafka cluster goes sideways.

Would you be open to a brief conversation about how we're helping data platform teams catch issues before they hit production?

Best,
{recruiter_name}
Technical Recruiting, Acceldata`,
    ],
    angle: 'peer-to-peer platform builder',
    channelPriority: ['email', 'linkedin', 'github'],
  },
  B: {
    subjectLines: [
      'Running {scale} at {company} — Acceldata observes what you operate',
      'Your 25+ node cluster experience + Acceldata',
      'From operating platforms to observing them',
    ],
    pitchTemplates: [
      `Hi {name},

Your profile stood out — operating {scale} clusters at {company} is no small feat. 

Acceldata builds data observability for exactly the environments you've managed: Spark, Kafka, Flink, Iceberg, Trino at enterprise scale. We help platform teams like yours catch drift, schema changes, and performance regressions before they become incidents.

Your hands-on experience with {tech_stack} at {company} translates directly to helping our customers (Amex, JPMC, Pfizer, Roche) trust their data pipelines.

Open to a quick chat about the {role_title} role?

Best,
{recruiter_name}
Technical Recruiting, Acceldata`,
    ],
    angle: 'operator-to-operator credibility',
    channelPriority: ['email', 'linkedin'],
  },
  C: {
    subjectLines: [
      'Your {tech} contributions + Acceldata\'s data observability mission',
      'Open source impact at Acceldata',
      'From {github_project} to enterprise data observability',
    ],
    pitchTemplates: [
      `Hi {name},\n\nI noticed your contributions to {project} — specifically your work on {tech_detail}. \n\nAcceldata is the data observability platform monitoring the stack you know well: Spark, Kafka, Flink, Iceberg, Druid, Trino. We're looking for {role_title}s who understand these systems from the inside out.\n\nYour open-source work demonstrates the depth we value. Even if you're not actively looking, I'd love to keep you in our network for when the timing is right.\n\nBest,\n{recruiter_name}\nTechnical Recruiting, Acceldata`,
    ],
    angle: 'open source credibility',
    channelPriority: ['github', 'email', 'linkedin'],
  },
  unknown: {
    subjectLines: [
      'Your {tech} contributions + Acceldata\'s data observability mission',
      'Open source impact at Acceldata',
      'From {github_project} to enterprise data observability',
    ],
    pitchTemplates: [
      `Hi {name},\n\nI noticed your contributions to {project} — specifically your work on {tech_detail}. \n\nAcceldata is the data observability platform monitoring the stack you know well: Spark, Kafka, Flink, Iceberg, Druid, Trino. We're looking for {role_title}s who understand these systems from the inside out.\n\nYour open-source work demonstrates the depth we value. Even if you're not actively looking, I'd love to keep you in our network for when the timing is right.\n\nBest,\n{recruiter_name}\nTechnical Recruiting, Acceldata`,
    ],
    angle: 'open source credibility',
    channelPriority: ['github', 'email', 'linkedin'],
  },
} as const;

// =============================================================================
// Template Variables Extraction
// =============================================================================

function extractTemplateVars(candidate: CandidateRecord, role: OpenRoleRecord, roleProfile: RoleProfile): Record<string, string> {
  const signals = detectSignals(
    candidate.raw_text || '',
    candidate.current_company || null,
    candidate.source as any
  );
  
  const currentCompany = candidate.current_company || candidate.headline?.split(' at ')[1]?.split(' ')[0] || 'your current company';
  const techStack = (candidate.skills || []).slice(0, 5).join(', ') || 'data platforms';
  const scale = signals.scale_signals?.[0] || 'large-scale';
  const project = candidate.raw_text?.match(/github\.com\/[^\/]+\/([^\/\s]+)/)?.[1] || 'your projects';
  const techDetail = signals.emerging_tech?.[0] || signals.platform_role || 'distributed systems';
  
  return {
    name: candidate.name?.split(' ')[0] || 'there',
    full_name: candidate.name || 'Candidate',
    company: currentCompany,
    tech_stack: techStack,
    scale,
    project,
    tech_detail: techDetail,
    role_title: role.title,
    recruiter_name: 'Praveen',
    current_year: new Date().getFullYear().toString(),
  };
}

// =============================================================================
// Generate Outreach Strategy
// =============================================================================

export async function generateOutreachStrategy(
  candidate: CandidateRecord,
  role: OpenRoleRecord,
  roleProfile: RoleProfile
): Promise<OutreachStrategyRecord> {
  
  const signals = detectSignals(
    candidate.raw_text || '',
    candidate.current_company || null,
    candidate.source as any
  );
  
  const pool = signals.pool || 'C';
  const template = POOL_TEMPLATES[pool] || POOL_TEMPLATES.C;
  const vars = extractTemplateVars(candidate, role, roleProfile);
  
  // Try LLM for personalized outreach
  let subjectLine = template.subjectLines[0];
  let pitch = template.pitchTemplates[0];
  let followUp = '';
  let modelUsed = 'template';
  
  if (CONFIG.llm.primary.apiKey || CONFIG.llm.fallback.apiKey) {
    try {
      const prompt = `Generate personalized outreach for a ${role.title} role at Acceldata (Data Observability Platform).

CANDIDATE:
- Name: ${vars.name}
- Current: ${vars.company}
- Pool: ${pool} (${template.angle})
- Tech Stack: ${vars.tech_stack}
- Scale: ${vars.scale}
- Key Strengths: ${signals.known_enterprise_accounts?.join(', ') || 'enterprise experience'}, ${signals.emerging_tech?.join(', ') || 'modern data stack'}

ROLE: ${role.title}
- Customer Facing: ${roleProfile.customer_facing_level}
- Key Skills: ${roleProfile.required_skills.slice(0, 8).join(', ')}

Write:
1. Subject line (under 50 chars)
2. First outreach email (150-200 words, specific to their background)
3. Follow-up email (75-100 words)

Output JSON: {subject_line, pitch, follow_up, channel, angle}`;

      const result = await llmReason(
        'You are ARIA, an expert technical recruiter. Write personalized, non-generic outreach that references specific candidate work.',
        prompt,
        true
      );
      
      if (result.subject_line) subjectLine = result.subject_line;
      if (result.pitch) pitch = result.pitch;
      if (result.follow_up) followUp = result.follow_up;
      modelUsed = 'llm:nvidia';
    } catch (e) {
      console.warn('[STRATEGY] LLM failed, using template:', (e as Error).message);
    }
  }
  
  // Fill template variables
  const fillTemplate = (t: string) => t.replace(/\{(\w+)\}/g, (_, key) => vars[key] || `{${key}}`);
  
  const finalSubject = fillTemplate(subjectLine);
  const finalPitch = fillTemplate(pitch);
  const finalFollowUp = fillTemplate(followUp || template.pitchTemplates[0].replace('Would you be open', 'Following up — would you be open'));
  
  return {
    id: '',
    candidate_id: candidate.id,
    role_key: role.role_key,
    primary_channel: template.channelPriority[0] as 'email' | 'linkedin' | 'github' | 'twitter',
    subject_line: finalSubject,
    pitch: finalPitch,
    angle: template.angle,
    follow_up: finalFollowUp,
    confidence: modelUsed.startsWith('llm') ? 0.85 : 0.65,
    model_used: modelUsed,
    created_at: new Date().toISOString(),
  };
}

// =============================================================================
// Batch Outreach Generation
// =============================================================================

export async function generateOutreachBatch(
  candidates: CandidateRecord[],
  role: OpenRoleRecord,
  roleProfile: RoleProfile,
  concurrency = 3
): Promise<OutreachStrategyRecord[]> {
  const results: OutreachStrategyRecord[] = [];
  
  for (let i = 0; i < candidates.length; i += concurrency) {
    const batch = candidates.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(c => generateOutreachStrategy(c, role, roleProfile))
    );
    results.push(...batchResults);
    
    if (i + concurrency < candidates.length) {
      await new Promise(r => setTimeout(r, CONFIG.llm.throttle.minSpacingMs));
    }
  }
  
  return results;
}

export default { generateOutreachStrategy, generateOutreachBatch };