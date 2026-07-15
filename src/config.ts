// =============================================================================
// ARIA Config — Environment loading, provider selection, model IDs, rate limits
// =============================================================================

import dotenv from 'dotenv';
dotenv.config();

// Load .env from project root
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

import type { SourceType } from './types-v2.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: resolve(__dirname, '../../.env') });

export interface LLMProviderConfig {
  provider: 'nvidia' | 'openrouter';
  model: string;
  rpm?: number;
  apiKey: string;
  baseUrl: string;
}

export interface SourceConfig {
  enabled: boolean;
  freeTierLimit: number;
  configJson: Record<string, unknown>;
}

export type SourcesConfig = Record<SourceType, SourceConfig>;

export const CONFIG = {
  // Supabase
  supabase: {
    url: process.env.SUPABASE_URL || '',
    anonKey: process.env.SUPABASE_ANON_PUBLIC_KEY || '',
    serviceKey: process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    poolerUrl: process.env.SUPABASE_POOLER_URL || 'postgresql://postgres.blzwxpwjjuyikdagxvak:AIGTi9SX1UNYM0Kj@aws-0-ap-southeast-2.pooler.supabase.com:6543/postgres',
    projectId: 'blzwxpwjjuyikdagxvak',
  },

  // LLM Providers
  llm: {
    primary: {
      provider: 'nvidia' as const,
      model: 'nvidia/nemotron-3-ultra-550b-a55b',
      rpm: 40,
      apiKey: process.env.NVIDIA_API_KEY || '',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
    },
    fallback: {
      provider: 'openrouter' as const,
      model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
      apiKey: process.env.OPENROUTER_API_KEY || '',
      baseUrl: 'https://openrouter.ai/api/v1',
    },
    embeddings: {
      provider: 'openrouter' as const,
      model: 'nvidia/llama-nemotron-embed-vl-1b-v2:free',
      dim: 2048,
      apiKey: process.env.OPENROUTER_API_KEY || '',
      baseUrl: 'https://openrouter.ai/api/v1',
    },
    throttle: {
      minSpacingMs: 2500,
      maxRetries: 4,
      backoffBaseMs: 1500,
    },
  },

  // Source configurations
  sources: {
    github: {
      enabled: true,
      freeTierLimit: 5000,
      configJson: {
        token: process.env.GITHUB_TOKEN || '',
        orgs: ['Acceldata', 'MonteCarloData', 'Bigeye', 'SodaCore', 'dbt-labs'],
        apacheRepos: ['spark', 'airflow', 'iceberg', 'flink', 'kafka', 'trino', 'druid', 'pinot'],
      },
    },
    arxiv: {
      enabled: true,
      freeTierLimit: 999999,
      configJson: {
        categories: ['cs.DC', 'cs.LG'],
        keywords: ['observability', 'iceberg', 'flink', 'kafka', 'spark', 'trino', 'druid', 'pinot'],
      },
    },
    stackexchange: {
      enabled: true,
      freeTierLimit: 300,
      configJson: {
        tags: ['spark', 'kafka', 'airflow', 'kubernetes', 'data-engineering', 'observability'],
      },
    },
    devto: {
      enabled: true,
      freeTierLimit: 999999,
      configJson: {
        tags: ['data-engineering', 'observability', 'apache-spark', 'apache-kafka', 'apache-flink', 'apache-iceberg'],
      },
    },
    hackernews: {
      enabled: true,
      freeTierLimit: 999999,
      configJson: {
        queries: ['who is hiring', 'launch', 'show hn'],
      },
    },
    exa: {
      enabled: true,
      freeTierLimit: 1000,
      configJson: {
        categories: ['people', 'company', 'research paper', 'news'],
        searchTypes: ['instant', 'fast', 'auto', 'deep'],
      },
    },
    google_dork: {
      enabled: true,
      freeTierLimit: 100,
      configJson: {
        dorks: [
          'site:linkedin.com/in "data observability" engineer',
          'site:linkedin.com/in "technical account manager" Cloudera',
          'site:linkedin.com/in "solutions architect" Databricks',
        ],
      },
    },
    proxycurl: {
      enabled: false, // disabled until key added
      freeTierLimit: 100,
      configJson: {},
    },
    firecrawl: {
      enabled: true,
      freeTierLimit: 500,
      configJson: {
        modes: ['scrape', 'crawl', 'map', 'search', 'extract'],
      },
    },
    linkedin_dork: {
      enabled: true,
      freeTierLimit: 100,
      configJson: {
        dorks: [
          'site:linkedin.com/in "data observability" engineer',
          'site:linkedin.com/in "technical account manager" Cloudera',
          'site:linkedin.com/in "solutions architect" Databricks',
        ],
      },
    },
  },

  // Daily budgets
  budgets: {
    dailyEnrichment: 500,
    dailyHarvest: 200,
    dailyReasoning: 100,
  },

  // Network constraints
  network: {
    githubBlocked: true,
    youtubeBlocked: true,
    poolerOnly: true,
  },

  // Match thresholds
  match: {
    minValidCandidates: 20,
    validityThreshold: 0.4,
    scoreThreshold: 0.35,
  },

  // Dry run
  dryRun: process.env.DRY_RUN === 'true',
};

// Validate required keys
function validateConfig(): void {
  const required = [
    { key: 'SUPABASE_URL', value: CONFIG.supabase.url },
    { key: 'SUPABASE_ANON_KEY', value: CONFIG.supabase.anonKey },
    { key: 'SUPABASE_SERVICE_KEY', value: CONFIG.supabase.serviceKey },
    { key: 'NVIDIA_API_KEY', value: CONFIG.llm.primary.apiKey },
    { key: 'OPENROUTER_API_KEY', value: CONFIG.llm.fallback.apiKey },
    { key: 'EXA_API_KEY', value: CONFIG.sources.exa.configJson },
    { key: 'SERPAPI_API_KEY', value: CONFIG.sources.google_dork.configJson },
    { key: 'GITHUB_TOKEN', value: process.env.GITHUB_TOKEN },
    { key: 'FIRECRAWL_API_KEY', value: process.env.FIRECRAWL_API_KEY },
    { key: 'SUPERMEMORY_API_KEY', value: process.env.SUPERMEMORY_API_KEY },
  ];

  const missing = required.filter(r => !r.value).map(r => r.key);
  if (missing.length > 0) {
    console.warn(`[CONFIG] Missing environment variables: ${missing.join(', ')}`);
  } else {
    console.log('[CONFIG] All required keys present');
  }
}

validateConfig();

export default CONFIG;