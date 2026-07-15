// =============================================================================
// ARIA Source Integrations — Registry & Parallel Executor
// =============================================================================

import type { SourceType, SourceAdapter, SourceCandidate, SearchParams, HarvestResult } from './types-v2.js';
import { acceldataGithubAdapter } from './sources/acceldata-github.js';
import { arxivAdapter } from './sources/arxiv.js';
import { stackexchangeAdapter } from './sources/stackexchange.js';
import { devtoAdapter } from './sources/devto.js';
import { hackernewsAdapter } from './sources/hackernews.js';
import { exaAdapter } from './sources/exa.js';
import { googleDorkAdapter } from './sources/google-dork.js';
import { proxycurlAdapter } from './sources/proxycurl.js';
import { firecrawlAdapter } from './sources/firecrawl.js';
import CONFIG, { SourcesConfig } from './config.js';

// =============================================================================
// Registry
// =============================================================================

const ADAPTERS: Record<SourceType, SourceAdapter> = {
  github: acceldataGithubAdapter,
  arxiv: arxivAdapter,
  stackexchange: stackexchangeAdapter,
  devto: devtoAdapter,
  hackernews: hackernewsAdapter,
  exa: exaAdapter,
  google_dork: googleDorkAdapter,
  linkedin_dork: {
    name: 'linkedin_dork' as const,
    async search(): Promise<any[]> {
      // LinkedIn dorks are handled via google_dork adapter
      return [];
    },
  },
  proxycurl: proxycurlAdapter,
  firecrawl: firecrawlAdapter,
};

function getEnabledAdapters(): SourceAdapter[] {
  return Object.entries(ADAPTERS)
    .filter(([name]) => (CONFIG.sources as SourcesConfig)[name as SourceType]?.enabled)
    .map(([, adapter]) => adapter);
}

// =============================================================================
// Harvest Functions
// =============================================================================

export async function harvestAllSources(
  maxPerSource = CONFIG.match.minValidCandidates,
  roleKey?: string
): Promise<HarvestResult> {
  const adapters = getEnabledAdapters();
  console.log(`[HARVEST] Starting harvest from ${adapters.length} sources, max ${maxPerSource} per source`);

  const startTime = Date.now();
  const results: SourceCandidate[] = [];
  const bySource: Record<SourceType, number> = {} as Record<SourceType, number>;
  const errors: { source: SourceType; error: string }[] = [];

  // Run all adapters in parallel with timeout
  const promises = adapters.map(async (adapter) => {
    const sourceName = adapter.name;
    const sourceConfig = (CONFIG.sources as SourcesConfig)[sourceName as SourceType];
    const limit = Math.min(maxPerSource, sourceConfig?.freeTierLimit || maxPerSource);

    try {
      console.log(`[HARVEST] ${sourceName}: searching...`);
      const startTime = Date.now();
      
      // Apply timeout
      const candidates = await Promise.race([
        adapter.search({ limit, roleKey }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 60000)
        )
      ]);

      const duration = Date.now() - startTime;
      console.log(`[HARVEST] ${sourceName}: found ${candidates.length} candidates in ${duration}ms`);
      
      return { source: sourceName as SourceType, candidates, error: null };
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : String(e);
      console.error(`[HARVEST] ${sourceName} failed:`, errorMsg);
      return { source: sourceName as SourceType, candidates: [], error: errorMsg };
    }
  });

  const settled = await Promise.allSettled(promises);
  
  for (const result of settled) {
    if (result.status === 'fulfilled') {
      const { source, candidates, error } = result.value;
      if (error) {
        errors.push({ source, error });
      } else {
        results.push(...candidates);
        bySource[source] = candidates.length;
      }
    } else {
      errors.push({ source: 'unknown' as SourceType, error: result.reason?.message || String(result.reason) });
    }
  }

  // Deduplicate by source_url (handled at upsert level, but log here)
  console.log(`[HARVEST] Total: ${results.length} candidates in ${Date.now() - startTime}ms`);
  console.log(`[HARVEST] By source:`, bySource);
  if (errors.length) console.log(`[HARVEST] Errors:`, errors);

  return { totalFound: results.length, bySource, byPool: { A: 0, B: 0, C: 0, unknown: 0 }, errors };
}

export async function runHarvest(
  maxPerSource = CONFIG.match.minValidCandidates,
  roleKey?: string
): Promise<HarvestResult> {
  return harvestAllSources(maxPerSource, roleKey);
}

// =============================================================================
// Source-specific harvest helpers
// =============================================================================

export async function harvestPoolA(roleKey: string, maxPerSource = 20): Promise<HarvestResult> {
  // Temporarily enable only Pool A sources
  const originalEnabled: Record<string, boolean> = {};
  for (const name of Object.keys(CONFIG.sources)) {
    originalEnabled[name] = (CONFIG.sources as SourcesConfig)[name as SourceType].enabled;
  }
  
  // Pool A: GitHub (Acceldata/Monte Carlo/Bigeye/Soda/dbt + Apache), EXA (LinkedIn vendor alumni)
  for (const name of Object.keys(CONFIG.sources)) {
    const isPoolA = ['github', 'exa'].includes(name);
    (CONFIG.sources as SourcesConfig)[name as SourceType].enabled = isPoolA;
  }
  
  try {
    return await harvestAllSources(maxPerSource, roleKey);
  } finally {
    // Restore
    for (const name of Object.keys(originalEnabled)) {
      (CONFIG.sources as SourcesConfig)[name as SourceType].enabled = originalEnabled[name];
    }
  }
}

export async function harvestPoolB(roleKey: string, maxPerSource = 15): Promise<HarvestResult> {
  const originalEnabled: Record<string, boolean> = {};
  for (const name of Object.keys(CONFIG.sources)) {
    originalEnabled[name] = (CONFIG.sources as SourcesConfig)[name as SourceType].enabled;
  }
  
  // Pool B: EXA (LinkedIn enterprise operators), Google Dorks
  for (const name of Object.keys(CONFIG.sources)) {
    const isPoolB = ['exa', 'google_dork'].includes(name);
    (CONFIG.sources as SourcesConfig)[name as SourceType].enabled = isPoolB;
  }
  
  try {
    return await harvestAllSources(maxPerSource, roleKey);
  } finally {
    for (const name of Object.keys(originalEnabled)) {
      (CONFIG.sources as SourcesConfig)[name as SourceType].enabled = originalEnabled[name];
    }
  }
}

export async function harvestPoolC(roleKey: string, maxPerSource = 50): Promise<HarvestResult> {
  const originalEnabled: Record<string, boolean> = {};
  for (const name of Object.keys(CONFIG.sources)) {
    originalEnabled[name] = (CONFIG.sources as SourcesConfig)[name as SourceType].enabled;
  }
  
  // Pool C: GitHub (Apache committers), arXiv, StackOverflow, dev.to, HackerNews
  for (const name of Object.keys(CONFIG.sources)) {
    const isPoolC = ['github', 'arxiv', 'stackexchange', 'devto', 'hackernews'].includes(name);
    (CONFIG.sources as SourcesConfig)[name as SourceType].enabled = isPoolC;
  }
  
  try {
    return await harvestAllSources(maxPerSource, roleKey);
  } finally {
    for (const name of Object.keys(originalEnabled)) {
      (CONFIG.sources as SourcesConfig)[name as SourceType].enabled = originalEnabled[name];
    }
  }
}

export default { harvestAllSources, runHarvest, harvestPoolA, harvestPoolB, harvestPoolC };