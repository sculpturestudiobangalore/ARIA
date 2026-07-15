// =============================================================================
// ARIA Signal Detection — 9 pure-TS domain detectors
// =============================================================================

import type { DomainSignals, SourceType, PoolTier, PlatformRole, LinuxDepth, CustomerFacing } from './types-v2.js';

// =============================================================================
// Pool A Companies — Vendor Alumni (Primary)
// =============================================================================
const POOL_A_COMPANIES = new Set([
  // Core vendor alumni
  'cloudera', 'mapr', 'hortonworks', 'pivotal', 'ezmeral', 'aws emr', 'amazon emr',
  'databricks', 'confluent', 'striim', 'data artisans', 'ververica',
  // Extended from target company map
  'dremio', 'tabular', 'onehouse', 'streamnative', 'imply', 'starburst',
  'ververica', 'redpanda', 'warpstream', 'aiven', 'decodable',
  'deltastream', 'risingwave', 'celerdata', 'startree', 'clickhouse',
  'firebolt', 'upsolver', 'influxdata', 'ahana', 'varada', 'e6data',
  'puppygraph', 'collibra', 'estuary', 'arcion', 'streamsets', 'nexla',
  'select star', 'marquez', 'astronomer', 'matillion', 'secoda', 'stemma',
  'risingwave', 'bauplan', 'timeplus',
]);

// =============================================================================
// Pool B Companies — Enterprise Operators (Secondary)
// =============================================================================
const POOL_B_COMPANIES = new Set([
  // BFSI
  'jpmorgan', 'jp morgan', 'jpmc', 'chase', 'goldman sachs', 'gs', 'morgan stanley',
  'citibank', 'citi', 'rbc', 'royal bank of canada', 'bank of america', 'bofa',
  'wells fargo', 'wells', 'capital one', 'american express', 'amex',
  'pfizer', 'merck', 'novartis', 'roche', 'johnson & johnson', 'jnj',
  'unitedhealth', 'united health', 'cigna', 'anthem', 'cv health',
  // Tech enterprises running platforms at scale
  'apple', 'linkedin', 'uber', 'pinterest', 'lyft', 'airbnb', 'stripe', 'block',
  'salesforce', 'splunk', 'nvidia', 'netapp', 'oracle', 'ibm', 'twitter', 'x.com',
]);

// =============================================================================
// Scale signal patterns
// =============================================================================
const SCALE_PATTERNS = [
  /\b\d{2,3}[-+]?\s?node\b/i,
  /\b\d{2,3}[-+]?\s?node\s+cluster\b/i,
  /\bpetabyte\b/i,
  /\bmulti-?DC\b/i,
  /\bmulti-?datacenter\b/i,
  /\b100-node\b/i,
  /\b50-node\b/i,
  /\b25-node\b/i,
  /\b1000-node\b/i,
];

// =============================================================================
// Linux depth keywords
// =============================================================================
const LINUX_DEEP_KEYWORDS = [
  'strace', 'perf', 'tcpdump', 'cgroups', 'sysctl', 'kernel tuning',
  'numa', 'hugepages', 'bpftrace', 'eBPF', 'iovisor', 'systemtap',
];

const LINUX_MODERATE_KEYWORDS = [
  'linux admin', 'system admin', 'sysadmin', 'bash scripting',
  'shell scripting', 'grep', 'awk', 'sed', 'cron', 'systemd',
];

// =============================================================================
// Platform role keywords
// =============================================================================
const OPERATOR_KEYWORDS = [
  'broker config', 'zookeeper', 'partition reassignment', 'isr',
  'cluster tuning', 'kerberos', 'kerberized', 'multi-dc replication',
  'multi-datacenter', 'kafka admin', 'flink admin', 'spark admin',
  'platform engineer', 'site reliability', 'sre', 'devops',
];

const ARCHITECT_KEYWORDS = [
  'solution architect', 'solutions architect', 'platform architect',
  'data architect', 'enterprise architect', 'technical architect',
];

// =============================================================================
// Customer-facing keywords
// =============================================================================
const DIRECT_CUSTOMER_KEYWORDS = [
  'technical account manager', 'tam', 'solutions architect', 'sa',
  'customer success manager', 'csm', 'sales engineer', 'pre-sales engineer',
  'named account', 'strategic account', 'enterprise account',
  'account expansion', 'churn reduction', 'renewal', 'upsell', 'cross-sell',
  'statement of work', 'sow', 'success plan', 'migration runbook',
  'customer-facing', 'client-facing', 'direct customer', 'managed accounts',
];

const INDIRECT_CUSTOMER_KEYWORDS = [
  'conference speaker', 'keynote', 'meetup speaker', 'workshop leader',
  'blog post', 'technical blog', 'documentation', 'open source contributor',
  'mentored', 'training', 'enablement', 'customer advisory board',
];

// =============================================================================
// Domain keywords
// =============================================================================
const BFSI_KEYWORDS = [
  'jpmorgan', 'jp morgan', 'goldman sachs', 'morgan stanley', 'citibank', 'citi',
  'rbc', 'royal bank', 'bank of america', 'bofa', 'wells fargo', 'capital one',
  'american express', 'amex', 'financial services', 'banking', 'fintech',
  'payments', 'trading', 'risk management', 'compliance', 'regulatory',
];

const PHARMA_KEYWORDS = [
  'pfizer', 'merck', 'novartis', 'roche', 'johnson & johnson', 'jnj',
  'unitedhealth', 'united health', 'cigna', 'anthem', 'cv health',
  'pharma', 'pharmaceutical', 'biotech', 'life sciences', 'clinical trials',
  'fda', 'hipaa', 'drug discovery', 'genomics',
];

// =============================================================================
// Conference speaker keywords
// =============================================================================
const CONFERENCE_KEYWORDS = [
  'speaker', 'keynote', 'presented at', 'spoke at', 'talk at',
  'kafka summit', 'spark+ai summit', 'data council', 'strata',
  'kubecon', 'flink forward', 'flink forward', 'data+ai summit',
  'airflow summit', 'dbt coalesce', 'iceberg summit',
];

// =============================================================================
// Enterprise account names (for known_enterprise_accounts)
// =============================================================================
const ENTERPRISE_ACCOUNT_NAMES = new Set([
  ...BFSI_KEYWORDS,
  ...PHARMA_KEYWORDS,
  'walmart', 'target', 'home depot', 'lowes', 'best buy',
  'amazon', 'aws', 'google cloud', 'gcp', 'azure', 'microsoft',
  'meta', 'facebook', 'netflix', 'uber', 'airbnb', 'doordash',
]);

// =============================================================================
// Emerging tech keywords
// =============================================================================
const EMERGING_TECH_KEYWORDS = [
  'iceberg', 'delta lake', 'delta', 'polaris', 'druid', 'pinot',
  'clickhouse', 'trino', 'flink sql', 'kraft', 'kr aft',
  'kubernetes operator', 'operator', 'gitops', 'argo', 'flux',
  'ebpf', 'eBPF', 'bpftrace', 'wasm', 'webassembly',
];

// =============================================================================
// Main detection function
// =============================================================================

export function detectSignals(
  rawText: string,
  currentCompany: string | null,
  sourceType: SourceType
): DomainSignals {
  const text = (rawText || '').toLowerCase();
  const company = (currentCompany || '').toLowerCase();

  // Pool detection
  let pool: PoolTier = 'unknown';
  if (POOL_A_COMPANIES.has(company) || text.includes('cloudera') || text.includes('confluent') || text.includes('databricks')) {
    pool = 'A';
  } else if (POOL_B_COMPANIES.has(company)) {
    pool = 'B';
  } else if (sourceType === 'github' || sourceType === 'arxiv' || sourceType === 'stackexchange' || sourceType === 'devto' || sourceType === 'hackernews') {
    pool = 'C';
  }

  // Scale signals
  const scaleSignals: string[] = [];
  for (const pattern of SCALE_PATTERNS) {
    if (pattern.test(rawText)) {
      const match = rawText.match(pattern);
      if (match) scaleSignals.push(match[0]);
    }
  }

  // Linux depth
  let linuxDepth: LinuxDepth = 'unknown';
  if (LINUX_DEEP_KEYWORDS.some(k => text.includes(k))) {
    linuxDepth = 'deep';
  } else if (LINUX_MODERATE_KEYWORDS.some(k => text.includes(k))) {
    linuxDepth = 'moderate';
  } else if (text.includes('linux') || text.includes('unix')) {
    linuxDepth = 'shallow';
  }

  // Platform role
  let platformRole: PlatformRole = 'unknown';
  if (OPERATOR_KEYWORDS.some(k => text.includes(k))) {
    platformRole = 'operator';
  } else if (ARCHITECT_KEYWORDS.some(k => text.includes(k))) {
    platformRole = 'architect';
  } else if (text.includes('data engineer') || text.includes('data scientist') || text.includes('ml engineer')) {
    platformRole = 'consumer';
  }

  // Customer-facing DNA
  let customerFacing: CustomerFacing = 'unknown';
  if (DIRECT_CUSTOMER_KEYWORDS.some(k => text.includes(k))) {
    customerFacing = 'direct';
  } else if (INDIRECT_CUSTOMER_KEYWORDS.some(k => text.includes(k))) {
    customerFacing = 'indirect';
  } else if (text.includes('customer') || text.includes('client')) {
    customerFacing = 'indirect';
  }

  // Domains
  const domains: string[] = [];
  if (BFSI_KEYWORDS.some(k => text.includes(k) || company.includes(k.replace(' ', '')))) {
    domains.push('bfsi');
  }
  if (PHARMA_KEYWORDS.some(k => text.includes(k) || company.includes(k.replace(' ', '')))) {
    domains.push('pharma');
  }
  if (text.includes('adtech') || text.includes('ad tech') || text.includes('advertising')) {
    domains.push('adtech');
  }
  if (text.includes('fintech') || text.includes('fin tech')) {
    domains.push('fintech');
  }

  // Conference speaker
  const conferenceSpeaker = CONFERENCE_KEYWORDS.some(k => text.includes(k));

  // Known enterprise accounts
  const knownEnterpriseAccounts: string[] = [];
  for (const account of ENTERPRISE_ACCOUNT_NAMES) {
    if (text.includes(account.toLowerCase()) || company.includes(account.toLowerCase())) {
      knownEnterpriseAccounts.push(account);
    }
  }

  // Emerging tech
  const emergingTech: string[] = [];
  for (const tech of EMERGING_TECH_KEYWORDS) {
    if (text.includes(tech.toLowerCase())) {
      emergingTech.push(tech);
    }
  }

  return {
    pool,
    platform_role: platformRole,
    scale_signals: [...new Set(scaleSignals)],
    linux_depth: linuxDepth,
    customer_facing: customerFacing,
    domains: [...new Set(domains)],
    conference_speaker: conferenceSpeaker,
    known_enterprise_accounts: [...new Set(knownEnterpriseAccounts)],
    emerging_tech: [...new Set(emergingTech)],
  };
}

// =============================================================================
// Helper to get pool from company name alone
// =============================================================================
export function getPoolFromCompany(company: string): PoolTier {
  const normalized = company.toLowerCase();
  if (POOL_A_COMPANIES.has(normalized)) return 'A';
  if (POOL_B_COMPANIES.has(normalized)) return 'B';
  return 'unknown';
}

export default detectSignals;