// =============================================================================
// ARIA Orchestrator — Autonomous Loop CLI with Kanban Integration
// =============================================================================

import { store } from './store-v2.js';
import { enrichCandidate, enrichBatch } from './enrichment.js';
import { matchCandidates, ingestRole } from './match.js';
import { reasonAboutCandidate, reasonBatch } from './reasoning.js';
import { generateOutreachStrategy, generateOutreachBatch } from './strategy.js';
import { harvestAllSources, harvestPoolA, harvestPoolB, harvestPoolC } from './harvest.js';
import { scrapeAcceldataRoles } from './scripts/scrape-acceldata-roles.js';
import type { SourceCandidate, OpenRoleRecord, RoleProfile, MatchResult } from './types-v2.js';
import CONFIG from './config.js';

// =============================================================================
// Kanban Integration
// =============================================================================

const KANBAN_STAGES = [
  'sourced',
  'enriched',
  'matched',
  'reasoned',
  'outreach_drafted',
  'contacted',
  'replied',
  'placed',
];

async function pushToKanban(candidateId: string, stage: string, metadata: any = {}) {
  const taskId = `cand-${candidateId}-${stage}`;
  try {
    // This would call Hermes Kanban CLI in real deployment
    console.log(`[KANBAN] ${stage.toUpperCase()}: ${taskId}`, metadata);
  } catch (e) {
    console.warn('[KANBAN] Failed to push:', (e as Error).message);
  }
}

// =============================================================================
// Autonomous Loop for a Single Role
// =============================================================================

interface LoopOptions {
  roleKey: string;
  topK?: number;
  enrichOnly?: boolean;
  batchSize?: number;
  dryRun?: boolean;
  maxHarvest?: number;
}

export async function runAutonomousLoop(options: LoopOptions): Promise<void> {
  const { roleKey, topK = 50, enrichOnly = false, batchSize = 10, dryRun = false, maxHarvest = 20 } = options;
  
  console.log(`[ORCHESTRATOR] Starting autonomous loop for role: ${roleKey}`);
  console.log(`[ORCHESTRATOR] Options: topK=${topK}, enrichOnly=${enrichOnly}, batchSize=${batchSize}, dryRun=${dryRun}`);
  
  const startTime = Date.now();
  
  try {
    // 1. Ensure role exists and has embedding
    let role = await getOrCreateRole(roleKey);
    if (!role) {
      throw new Error(`Role ${roleKey} not found and could not be created`);
    }
    
    if (!role.embedding || role.embedding.length === 0) {
      console.log(`[ORCHESTRATOR] Role missing embedding, regenerating...`);
      role = await ingestRole({
        role_key: role.role_key,
        title: role.title,
        team: role.team,
        location: role.location,
        work_type: role.work_type,
        jd_raw: role.jd_raw,
      });
    }
    
    // 2. Check current candidate pool
    const { data: existingCandidates } = await store.getAdmin()
      .from('candidates')
      .select('id')
      .eq('role_key', roleKey)
      .neq('enrichment_status', 'failed');
    
    const currentCount = existingCandidates?.length || 0;
    console.log(`[ORCHESTRATOR] Current candidates for ${roleKey}: ${currentCount}`);
    
    // 3. If enrichOnly, just re-enrich existing
    if (enrichOnly) {
      await enrichExistingCandidates(roleKey, batchSize);
      console.log('[ORCHESTRATOR] Enrichment complete');
      return;
    }
    
    // 4. Check if we need more candidates (threshold: 20 valid)
    const validCandidates = await countValidCandidates(roleKey);
    if (validCandidates < CONFIG.match.minValidCandidates) {
      console.log(`[ORCHESTRATOR] Only ${validCandidates} valid candidates, need ${CONFIG.match.minValidCandidates}. Starting harvest...`);
      await runHarvestPipeline(roleKey, role.role_profile, maxHarvest);
    }
    
    // 5. Match candidates
    console.log('[ORCHESTRATOR] Running match...');
    const matches = await matchCandidates(roleKey, topK);
    console.log(`[ORCHESTRATOR] Got ${matches.length} matches`);
    
    await pushToKanban(roleKey, 'matched', { matchCount: matches.length });
    
    // 6. Reason about top matches
    console.log('[ORCHESTRATOR] Running reasoning...');
    const candidateRecords = await getCandidateRecords(matches.map(m => m.candidate_id));
    const reasoningResults = await reasonBatch(candidateRecords, role, role.role_profile);
    
    // Persist reasoning
    for (const reasoning of reasoningResults) {
      await store.upsertReasoning(reasoning);
    }
    
    await pushToKanban(roleKey, 'reasoned', { reasonedCount: reasoningResults.length });
    
    // 7. Generate outreach for top candidates
    console.log('[ORCHESTRATOR] Generating outreach strategies...');
    const topMatches = matches.slice(0, Math.min(20, matches.length));
    const topCandidates = await getCandidateRecords(topMatches.map(m => m.candidate_id));
    const outreachResults = await generateOutreachBatch(topCandidates, role, role.role_profile);
    
    // Persist outreach
    for (const outreach of outreachResults) {
      await store.upsertOutreachStrategy(outreach);
    }
    
    await pushToKanban(roleKey, 'outreach_drafted', { outreachCount: outreachResults.length });
    
    // 8. Summary
    const duration = Date.now() - startTime;
    console.log(`[ORCHESTRATOR] Loop complete in ${duration}ms`);
    console.log(`  Matches: ${matches.length}`);
    console.log(`  Reasoned: ${reasoningResults.length}`);
    console.log(`  Outreach drafted: ${outreachResults.length}`);
    console.log(`  Top match: ${matches[0]?.name} (${matches[0]?.score})`);
    
  } catch (error) {
    console.error('[ORCHESTRATOR] Loop failed:', error);
    throw error;
  }
}

// =============================================================================
// Helper Functions
// =============================================================================

async function getOrCreateRole(roleKey: string): Promise<OpenRoleRecord | null> {
  // Check if role exists
  const { data: roles } = await store.getAdmin()
    .from('open_roles')
    .select('*')
    .eq('role_key', roleKey)
    .limit(1);
  
  if (roles && roles.length > 0) return roles[0];
  
  // Try to scrape from Acceldata careers
  console.log(`[ORCHESTRATOR] Role ${roleKey} not found, scraping Acceldata...`);
  await scrapeAcceldataRoles();
  
  // Check again
  const { data: roles2 } = await store.getAdmin()
    .from('open_roles')
    .select('*')
    .eq('role_key', roleKey)
    .limit(1);
  
  return roles2?.[0] || null;
}

async function countValidCandidates(roleKey: string): Promise<number> {
  const { count } = await store.getAdmin()
    .from('candidates')
    .select('*', { count: 'exact', head: true })
    .eq('role_key', roleKey)
    .gte('data_completeness', CONFIG.match.validityThreshold)
    .neq('enrichment_status', 'failed');
  
  return count || 0;
}

async function runHarvestPipeline(roleKey: string, roleProfile: RoleProfile, maxPerSource: number): Promise<void> {
  // Harvest Pool A first (vendor alumni)
  console.log('[ORCHESTRATOR] Harvesting Pool A...');
  await harvestPoolA(roleKey, maxPerSource);
  await pushToKanban(roleKey, 'sourced', { pool: 'A' });
  
  // Check if enough
  let valid = await countValidCandidates(roleKey);
  if (valid >= CONFIG.match.minValidCandidates) return;
  
  // Harvest Pool B (enterprise operators)
  console.log('[ORCHESTRATOR] Harvesting Pool B...');
  await harvestPoolB(roleKey, maxPerSource);
  await pushToKanban(roleKey, 'sourced', { pool: 'B' });
  
  valid = await countValidCandidates(roleKey);
  if (valid >= CONFIG.match.minValidCandidates) return;
  
  // Harvest Pool C (opportunistic)
  console.log('[ORCHESTRATOR] Harvesting Pool C...');
  await harvestPoolC(roleKey, maxPerSource);
  await pushToKanban(roleKey, 'sourced', { pool: 'C' });
  
  // Enrich all newly harvested
  await enrichNewCandidates(roleKey);
}

async function enrichExistingCandidates(roleKey: string, batchSize: number): Promise<void> {
  const { data: candidates } = await store.getAdmin()
    .from('candidates')
    .select('id')
    .eq('role_key', roleKey)
    .neq('enrichment_status', 'complete');
  
  if (!candidates || candidates.length === 0) return;
  
  const ids = candidates.map(c => c.id);
  await enrichBatch(ids, roleKey, batchSize);
}

async function enrichNewCandidates(roleKey: string): Promise<void> {
  const { data: candidates } = await store.getAdmin()
    .from('candidates')
    .select('id')
    .eq('role_key', roleKey)
    .eq('enrichment_status', 'pending');
  
  if (!candidates || candidates.length === 0) return;
  
  const ids = candidates.map(c => c.id);
  await enrichBatch(ids, roleKey, 10);
}

async function getCandidateRecords(ids: string[]): Promise<any[]> {
  if (!ids.length) return [];
  
  const { data, error } = await store.getAdmin()
    .from('candidates')
    .select('*')
    .in('id', ids);
  
  if (error) throw error;
  return data || [];
}

// =============================================================================
// CLI Entry Point
// =============================================================================

async function main() {
  const args = process.argv.slice(2);
  const roleKey = args.find(a => a.startsWith('--role='))?.split('=')[1];
  const topK = parseInt(args.find(a => a.startsWith('--top='))?.split('=')[1] || '50');
  const enrichOnly = args.includes('--enrich-only');
  const batchSize = parseInt(args.find(a => a.startsWith('--batch='))?.split('=')[1] || '10');
  const dryRun = args.includes('--dry-run');
  const maxHarvest = parseInt(args.find(a => a.startsWith('--max-harvest='))?.split('=')[1] || '20');
  
  if (!roleKey) {
    console.error('Usage: npx tsx src/orchestrator.ts --role=<role_key> [--top=50] [--enrich-only] [--batch=10] [--dry-run] [--max-harvest=20]');
    process.exit(1);
  }
  
  try {
    await runAutonomousLoop({
      roleKey,
      topK,
      enrichOnly,
      batchSize,
      dryRun,
      maxHarvest,
    });
    console.log('[ORCHESTRATOR] Success!');
    process.exit(0);
  } catch (error) {
    console.error('[ORCHESTRATOR] Fatal:', error);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default { runAutonomousLoop, main };