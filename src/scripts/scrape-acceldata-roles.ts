// =============================================================================
// ARIA Scraper — Acceldata Careers Page (Lever)
// =============================================================================

import type { OpenRoleRecord, RoleProfile, PoolTier } from '../types-v2.js';
import { getEmbedding } from '../llm.js';
import { extractSkillTokens } from '../skill-lexicon.js';
import CONFIG from '../config.js';

const LEVER_API = 'https://api.lever.co/v0/postings/acceldata?mode=json';

interface LeverPosting {
  id: string;
  text: string;
  hostedUrl: string;
  applyUrl: string;
  description: string;
  descriptionPlain: string;
  categories: {
    team: string;
    location: string;
    commitment: string;
    level: string;
  };
  createdAt: number;
  updatedAt: number;
  state: string;
  tags: string[];
}

function parseLeverPosting(posting: LeverPosting): {
  role_key: string;
  title: string;
  team: string;
  location: string;
  work_type: string;
  jd_raw: string;
} | null {
  // Filter for technical roles only
  const technicalKeywords = [
    'engineer', 'developer', 'architect', 'scientist', 'analyst',
    'tam', 'technical account manager', 'solutions architect',
    'sales engineer', 'field engineer', 'support engineer',
    'platform', 'infrastructure', 'devops', 'sre', 'reliability',
    'data', 'ml', 'ai', 'backend', 'frontend', 'fullstack',
    'kafka', 'spark', 'flink', 'iceberg', 'druid', 'trino',
    'observability', 'monitoring', 'pipeline', 'etl'
  ];
  
  const text = `${posting.text} ${posting.descriptionPlain}`.toLowerCase();
  const isTechnical = technicalKeywords.some(kw => text.includes(kw));
  
  if (!isTechnical) return null;
  
  // Generate role key
  const roleKey = `acceldata:${posting.text.toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 60)}`;
  
  return {
    role_key: roleKey,
    title: posting.text,
    team: posting.categories?.team || 'Engineering',
    location: posting.categories?.location || 'Remote',
    work_type: (posting.categories?.commitment === 'Full-time' ? 'full-time' : 
                posting.categories?.commitment?.toLowerCase() || 'remote'),
    jd_raw: posting.descriptionPlain || posting.description,
  };
}

function buildRoleProfile(jdRaw: string): RoleProfile {
  const jdSkills = extractSkillTokens(jdRaw);
  
  const seniority = jdRaw.toLowerCase().includes('senior') || 
                    jdRaw.toLowerCase().includes('lead') ||
                    jdRaw.toLowerCase().includes('principal') ||
                    jdRaw.toLowerCase().includes('staff')
    ? 'senior'
    : jdRaw.toLowerCase().includes('junior') ? 'junior' : 'mid';
  
  let customer_facing_level: 'high' | 'medium' | 'low' | 'none' = 'none';
  const jdLower = jdRaw.toLowerCase();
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
  
  const emergingTech = [
    'iceberg', 'delta lake', 'polaris', 'druid', 'pinot', 'trino', 
    'flink sql', 'kafka kraft', 'kubernetes operator', 'gitops', 'ebpf', 'wasm'
  ].filter(tech => jdLower.includes(tech));
  
  const targetCompanies = [
    'Databricks', 'Confluent', 'Cloudera', 'Dremio', 'Tabular', 'Onehouse',
    'Snowflake', 'Monte Carlo', 'Fivetran', 'dbt Labs', 'Atlan', 'Alation',
    'Hashicorp', 'Rancher', 'Nutanix', 'Cockroach Labs', 'SingleStore',
    'Apple', 'LinkedIn', 'Uber', 'Pinterest', 'Lyft', 'Airbnb', 'Stripe',
    'Square', 'Salesforce', 'Splunk', 'Nvidia', 'NetApp', 'Oracle', 'IBM'
  ];
  
  const pool_strategy: Record<PoolTier, 'primary' | 'secondary' | 'opportunistic'> = { A: 'primary', B: 'secondary', C: 'opportunistic', unknown: 'opportunistic' };
  
  const search_queries = [
    `site:linkedin.com/in "Technical Account Manager" Cloudera OR Confluent OR Databricks`,
    `site:linkedin.com/in "Solutions Architect" "Apache Kafka" OR "Apache Spark"`,
    `site:linkedin.com/in "Platform Engineer" "25 node" OR "50 node" OR "100 node"`,
  ];
  
  return {
    required_skills: jdSkills.slice(0, 15),
    nice_skills: jdSkills.slice(15, 30),
    seniority,
    customer_facing_level,
    emerging_tech: emergingTech,
    target_companies: targetCompanies,
    pool_strategy,
    search_queries,
  };
}

export async function scrapeAcceldataRoles(): Promise<OpenRoleRecord[]> {
  console.log('[SCRAPER] Fetching Acceldata roles from Lever...');
  
  try {
    const response = await fetch(LEVER_API, {
      headers: { 'Accept': 'application/json' },
    });
    
    if (!response.ok) {
      throw new Error(`Lever API ${response.status}: ${await response.text()}`);
    }
    
    const postings: LeverPosting[] = await response.json();
    console.log(`[SCRAPER] Found ${postings.length} total postings`);
    
    const roles: OpenRoleRecord[] = [];
    
    for (const posting of postings) {
      // Skip closed/archived
      if (posting.state !== 'published') continue;
      
      const parsed = parseLeverPosting(posting);
      if (!parsed) continue;
      
      // Build role profile
      const roleProfile = buildRoleProfile(parsed.jd_raw);
      
      // Embedding
      const jdText = `${parsed.title} ${parsed.jd_raw} ${roleProfile.required_skills.join(' ')}`;
      const embedding = await getEmbedding(jdText);
      
      // Hash
      const encoder = new TextEncoder();
      const data = encoder.encode(parsed.jd_raw);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer as ArrayBuffer));
      const jd_hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      
      const roleRecord: Partial<OpenRoleRecord> = {
        role_key: parsed.role_key,
        title: parsed.title,
        team: parsed.team,
        location: parsed.location,
        work_type: parsed.work_type as any,
        jd_raw: parsed.jd_raw,
        jd_hash,
        role_profile: roleProfile,
        status: 'active',
        embedding,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      
      // Upsert to database
      const { data: roleData, error } = await (await import('../store-v2.js')).store.getAdmin()
        .from('open_roles')
        .upsert(roleRecord, { onConflict: 'role_key' })
        .select()
        .single();
      
      if (error) {
        console.warn(`[SCRAPER] Failed to upsert ${parsed.role_key}:`, error.message);
        continue;
      }
      
      console.log(`[SCRAPER] Upserted role: ${parsed.title} (${parsed.role_key})`);
      roles.push(roleData);
    }
    
    console.log(`[SCRAPER] Successfully processed ${roles.length} technical roles`);
    return roles;
    
  } catch (error) {
    console.error('[SCRAPER] Failed:', error);
    throw error;
  }
}

// CLI entry point
async function main() {
  try {
    const roles = await scrapeAcceldataRoles();
    console.log(`[SCRAPER] Complete. Synced ${roles.length} roles.`);
    process.exit(0);
  } catch (error) {
    console.error('[SCRAPER] Fatal:', error);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default { scrapeAcceldataRoles };