// =============================================================================
// ARIA Database Setup — Applies schema and seeds initial data
// =============================================================================

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function applySchema() {
  console.log('[SETUP] Reading schema.sql...');
  const schemaPath = path.join(__dirname, '../../sql/schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  
  // Split by semicolon and execute each statement
  const statements = schema.split(';').map(s => s.trim()).filter(s => s.length > 0);
  
  console.log(`[SETUP] Applying ${statements.length} statements...`);
  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    if (!stmt || stmt.startsWith('--')) continue;
    
    try {
      const { error } = await supabase.rpc('exec_sql', { sql: stmt });
      if (error && !error.message.includes('already exists')) {
        console.warn(`[SETUP] Statement ${i} warning:`, error.message);
      }
    } catch (e) {
      // Ignore "already exists" errors
      const msg = e?.message || String(e);
      if (!msg.includes('already exists')) {
        console.warn(`[SETUP] Statement ${i} error:`, msg);
      }
    }
  }
  
  console.log('[SETUP] Schema applied');
}

async function seedSkills() {
  console.log('[SETUP] Seeding skills taxonomy...');
  
  const skills = [
    // Languages
    ['TypeScript', 'lang', ['ts']],
    ['JavaScript', 'lang', ['js', 'node.js', 'nodejs']],
    ['Python', 'lang', ['py', 'pandas', 'numpy']],
    ['Java', 'lang', ['jvm', 'spring', 'spring boot']],
    ['Scala', 'lang', ['akka', 'spark scala']],
    ['Go', 'lang', ['golang', 'gin', 'gorm']],
    ['Rust', 'lang', ['tokio', 'actix']],
    ['SQL', 'lang', ['postgresql', 'mysql', 'sqlite']],
    ['Kotlin', 'lang', ['kt', 'ktor']],
    ['C++', 'lang', ['cpp', 'cxx']],
    
    // Data
    ['Apache Spark', 'data', ['spark', 'pyspark', 'spark sql', 'spark streaming']],
    ['Apache Kafka', 'data', ['kafka', 'kafka streams', 'ksql', 'ksqldb', 'confluent']],
    ['Apache Flink', 'data', ['flink', 'flink sql', 'flink streaming']],
    ['Apache Iceberg', 'data', ['iceberg', 'apache iceberg', 'iceberg table format']],
    ['Delta Lake', 'data', ['delta lake', 'delta table', 'databricks delta']],
    ['Apache Hudi', 'data', ['hudi', 'apache hudi', 'upsert', 'merge on read']],
    ['Apache Druid', 'data', ['druid', 'real-time analytics', 'olap']],
    ['Apache Pinot', 'data', ['pinot', 'real-time olap', 'star-tree index']],
    ['ClickHouse', 'data', ['clickhouse', 'merge tree', 'analytical db']],
    ['Trino', 'data', ['trino', 'prestodb', 'presto sql', 'federated query']],
    ['Apache Hadoop', 'data', ['hadoop', 'hdfs', 'yarn', 'mapreduce', 'hive', 'pig']],
    ['Apache Hive', 'data', ['hive', 'hql', 'metastore']],
    ['Presto', 'data', ['presto', 'presto sql']],
    ['Airflow', 'data', ['apache airflow', 'dag', 'airflow operator']],
    ['dbt', 'data', ['dbt', 'data build tool', 'dbt core', 'dbt cloud']],
    ['Snowflake', 'data', ['snowflake', 'snowpark', 'snowflake sql']],
    ['Databricks', 'data', ['databricks', 'unity catalog', 'delta live tables']],
    ['BigQuery', 'data', ['bigquery', 'google bigquery', 'bq']],
    ['Redshift', 'data', ['redshift', 'amazon redshift', 'redshift spectrum']],
    ['PostgreSQL', 'data', ['postgres', 'psql', 'pg']],
    ['MongoDB', 'data', ['mongodb', 'mongo', 'nosql', 'document db']],
    ['Redis', 'data', ['redis', 'valkey', 'in-memory', 'cache']],
    ['Elasticsearch', 'data', ['elasticsearch', 'es', 'elk stack', 'opensearch']],
    
    // Streaming
    ['Kafka Connect', 'stream', ['kafka connect', 'source connector', 'sink connector']],
    ['Kafka Streams', 'stream', ['kafka streams', 'ks', 'stream processing']],
    ['ksqlDB', 'stream', ['ksqldb', 'ksql', 'streaming sql']],
    ['Apache Pulsar', 'stream', ['pulsar', 'pulsar functions']],
    ['Apache Flink', 'stream', ['flink', 'flink streaming', 'event processing']],
    ['Debezium', 'stream', ['debezium', 'cdc', 'change data capture']],
    
    // Cloud
    ['AWS', 'cloud', ['amazon web services', 'ec2', 's3', 'lambda', 'rds', 'ecs', 'eks', 'fargate']],
    ['GCP', 'cloud', ['google cloud platform', 'cloud run', 'cloud functions', 'pub/sub']],
    ['Azure', 'cloud', ['microsoft azure', 'azure functions', 'aks', 'cosmos db']],
    ['Kubernetes', 'cloud', ['k8s', 'k3s', 'eks', 'gke', 'aks', 'helm', 'kubectl']],
    ['Docker', 'cloud', ['docker', 'containerd', 'container', 'dockerfile']],
    ['Terraform', 'cloud', ['terraform', 'iac', 'infrastructure as code', 'tf']],
    ['GitOps', 'cloud', ['gitops', 'argocd', 'flux', 'argo cd']],
    ['Prometheus', 'cloud', ['prometheus', 'promql', 'metrics', 'monitoring']],
    ['Grafana', 'cloud', ['grafana', 'dashboard', 'visualization', 'loki', 'tempo']],
    ['Datadog', 'cloud', ['datadog', 'apm', 'application performance monitoring']],
    ['New Relic', 'cloud', ['new relic', 'observability']],
    
    // ML
    ['TensorFlow', 'ml', ['tensorflow', 'tf', 'keras']],
    ['PyTorch', 'ml', ['pytorch', 'torch', 'lightning']],
    ['Scikit-learn', 'ml', ['sklearn', 'scikit learn', 'machine learning']],
    ['MLflow', 'ml', ['mlflow', 'model registry', 'experiment tracking']],
    ['Kubeflow', 'ml', ['kubeflow', 'ml pipeline', 'kubernetes ml']],
    
    // Observability
    ['OpenTelemetry', 'obs', ['opentelemetry', 'otel', 'distributed tracing']],
    ['Jaeger', 'obs', ['jaeger', 'tracing', 'distributed tracing']],
    ['Zipkin', 'obs', ['zipkin', 'tracing']],
    ['Data Observability', 'obs', ['data observability', 'data quality', 'data monitoring', 'freshness', 'schema drift', 'anomaly detection']],
    ['Acceldata', 'obs', ['acceldata', 'xobserve', 'pulse', 'data observability platform']],
    ['Monte Carlo', 'obs', ['monte carlo', 'data observability']],
    ['Bigeye', 'obs', ['bigeye', 'data observability']],
    ['Soda', 'obs', ['soda', 'soda core', 'data quality']],
    
    // Governance
    ['Data Governance', 'governance', ['data governance', 'data catalog', 'data lineage', 'privacy']],
    ['OpenLineage', 'governance', ['openlineage', 'lineage', 'data lineage']],
    ['Amundsen', 'governance', ['amundsen', 'data discovery', 'metadata']],
    ['DataHub', 'governance', ['datahub', 'metadata platform', 'acryl data']],
    ['Atlas', 'governance', ['apache atlas', 'atlas', 'metadata', 'governance']],
    ['Unity Catalog', 'governance', ['unity catalog', 'databricks unity catalog', 'governance']],
    
    // Infra
    ['Linux', 'infra', ['linux', 'ubuntu', 'centos', 'rhel', 'debian', 'kernel']],
    ['Systemd', 'infra', ['systemd', 'service', 'unit file']],
    ['Networking', 'infra', ['tcp/ip', 'dns', 'load balancer', 'nginx', 'haproxy', 'envoy']],
    ['CI/CD', 'infra', ['jenkins', 'gitlab ci', 'github actions', 'circleci', 'buildkite', 'argo']],
    ['Vault', 'infra', ['hashicorp vault', 'vault', 'secrets management']],
    ['Consul', 'infra', ['consul', 'service mesh', 'service discovery']],
    
    // UI
    ['React', 'ui', ['react', 'reactjs', 'jsx', 'tsx', 'next.js', 'nextjs']],
    ['TypeScript', 'ui', ['typescript', 'ts', 'type safety']],
    ['GraphQL', 'ui', ['graphql', 'apollo', 'relay', 'schema stitching']],
    ['REST API', 'ui', ['rest', 'restful', 'openapi', 'swagger']],
  ];
  
  for (const [skill, category, aliases] of skills) {
    const { error } = await supabase
      .from('skills_taxonomy')
      .upsert({ skill, category, aliases }, { onConflict: 'skill' });
    if (error) console.warn(`Skill ${skill}:`, error.message);
  }
  
  console.log('[SETUP] Skills taxonomy seeded');
}

async function seedSources() {
  console.log('[SETUP] Seeding source registry...');
  
  const sources = [
    { source_name: 'github', adapter_module: 'acceldata-github', enabled: true, free_tier_limit: 5000, config_json: { orgs: ['Acceldata', 'MonteCarloData', 'Bigeye', 'SodaCore', 'dbt-labs'], apacheRepos: ['spark', 'airflow', 'iceberg', 'flink', 'kafka', 'trino', 'druid', 'pinot'] }},
    { source_name: 'arxiv', adapter_module: 'arxiv', enabled: true, free_tier_limit: 999999, config_json: { categories: ['cs.DC', 'cs.LG'], keywords: ['observability', 'iceberg', 'flink', 'kafka', 'spark', 'trino', 'druid', 'pinot'] }},
    { source_name: 'stackexchange', adapter_module: 'stackexchange', enabled: true, free_tier_limit: 300, config_json: { tags: ['spark', 'kafka', 'airflow', 'kubernetes', 'data-engineering', 'observability'] }},
    { source_name: 'devto', adapter_module: 'devto', enabled: true, free_tier_limit: 999999, config_json: { tags: ['data-engineering', 'observability', 'apache-spark', 'apache-kafka', 'apache-flink', 'apache-iceberg'] }},
    { source_name: 'hackernews', adapter_module: 'hackernews', enabled: true, free_tier_limit: 999999, config_json: { queries: ['who is hiring', 'launch', 'show hn'] }},
    { source_name: 'exa', adapter_module: 'exa', enabled: true, free_tier_limit: 1000, config_json: { categories: ['people', 'company', 'research paper', 'news'], searchTypes: ['instant', 'fast', 'auto', 'deep'] }},
    { source_name: 'google_dork', adapter_module: 'google-dork', enabled: true, free_tier_limit: 100, config_json: { dorks: ['site:linkedin.com/in "data observability" engineer', 'site:linkedin.com/in "technical account manager" Cloudera', 'site:linkedin.com/in "solutions architect" Databricks'] }},
    { source_name: 'proxycurl', adapter_module: 'proxycurl', enabled: false, free_tier_limit: 100, config_json: {} },
    { source_name: 'firecrawl', adapter_module: 'firecrawl', enabled: true, free_tier_limit: 500, config_json: { modes: ['scrape', 'crawl', 'map', 'search', 'extract'] }},
    { source_name: 'linkedin_dork', adapter_module: 'linkedin-dork', enabled: true, free_tier_limit: 100, config_json: { dorks: ['site:linkedin.com/in "data observability" engineer', 'site:linkedin.com/in "technical account manager" Cloudera', 'site:linkedin.com/in "solutions architect" Databricks'] }},
  ];
  
  for (const source of sources) {
    const { error } = await supabase
      .from('source_registry')
      .upsert(source, { onConflict: 'source_name' });
    if (error) console.warn(`Source ${source.source_name}:`, error.message);
  }
  
  console.log('[SETUP] Source registry seeded');
}

async function seedRules() {
  console.log('[SETUP] Seeding company rules...');
  
  const rules = [
    // Signal boosts
    { rule_group: 'signal_boost', rule_name: 'pool_a_vendor_alumni', condition_json: { pool: 'A' }, adjustment_value: 1.0, enabled: true },
    { rule_group: 'signal_boost', rule_name: 'pool_b_enterprise_operator', condition_json: { pool: 'B' }, adjustment_value: 0.8, enabled: true },
    { rule_group: 'signal_boost', rule_name: 'direct_customer_facing', condition_json: { customer_facing: 'direct' }, adjustment_value: 0.5, enabled: true },
    { rule_group: 'signal_boost', rule_name: 'indirect_customer_facing', condition_json: { customer_facing: 'indirect' }, adjustment_value: 0.3, enabled: true },
    { rule_group: 'signal_boost', rule_name: 'conference_speaker', condition_json: { conference_speaker: true }, adjustment_value: 0.4, enabled: true },
    { rule_group: 'signal_boost', rule_name: 'linux_deep', condition_json: { linux_depth: 'deep' }, adjustment_value: 0.3, enabled: true },
    { rule_group: 'signal_boost', rule_name: 'scale_25plus_nodes', condition_json: { scale_signals_contains: '25+ nodes' }, adjustment_value: 0.4, enabled: true },
    { rule_group: 'signal_boost', rule_name: 'bfsi_domain', condition_json: { domains_contains: 'bfsi' }, adjustment_value: 0.3, enabled: true },
    { rule_group: 'signal_boost', rule_name: 'emerging_tech_iceberg', condition_json: { emerging_tech_contains: 'iceberg' }, adjustment_value: 0.2, enabled: true },
    { rule_group: 'signal_boost', rule_name: 'platform_operator', condition_json: { platform_role: 'operator' }, adjustment_value: 0.3, enabled: true },
    { rule_group: 'signal_boost', rule_name: 'known_enterprise_account', condition_json: { known_enterprise_accounts_gt: 0 }, adjustment_value: 0.2, enabled: true },
    
    // Signal penalties
    { rule_group: 'signal_penalty', rule_name: 'pool_c_only', condition_json: { pool: 'C' }, adjustment_value: -0.3, enabled: true },
    { rule_group: 'signal_penalty', rule_name: 'no_customer_facing', condition_json: { customer_facing: 'none' }, adjustment_value: -0.2, enabled: true },
    { rule_group: 'signal_penalty', rule_name: 'linux_shallow', condition_json: { linux_depth: 'shallow' }, adjustment_value: -0.1, enabled: true },
    
    // Knockouts
    { rule_group: 'knockout', rule_name: 'no_scale_experience', condition_json: { scale_signals_empty: true, platform_role_not: 'operator' }, adjustment_value: -100, enabled: true },
    { rule_group: 'knockout', rule_name: 'junior_no_customer_facing', condition_json: { years_experience_lt: 5, customer_facing: 'none' }, adjustment_value: -100, enabled: true },
    
    // Auto-keep
    { rule_group: 'auto_keep', rule_name: 'vendor_architect_tam', condition_json: { pool: 'A', platform_role: 'architect' }, adjustment_value: 0, enabled: true },
    { rule_group: 'auto_keep', rule_name: 'conference_speaker_keep', condition_json: { conference_speaker: true }, adjustment_value: 0, enabled: true },
  ];
  
  for (const rule of rules) {
    const { error } = await supabase
      .from('company_rules')
      .upsert(rule, { onConflict: 'rule_group,rule_name' });
    if (error) console.warn(`Rule ${rule.rule_name}:`, error.message);
  }
  
  console.log('[SETUP] Company rules seeded');
}

async function main() {
  console.log('[SETUP] Starting database setup...');
  
  await applySchema();
  await seedSkills();
  await seedSources();
  await seedRules();
  
  console.log('[SETUP] Complete!');
  process.exit(0);
}

main().catch(e => {
  console.error('[SETUP] Failed:', e);
  process.exit(1);
});