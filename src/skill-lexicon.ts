// =============================================================================
// ARIA Skill Lexicon — 80+ tech tokens + multiword phrases for skill extraction
// =============================================================================

// Core tech tokens (word-boundary matched)
export const SKILL_TOKENS = [
  // Languages
  'Python', 'Java', 'Scala', 'Go', 'Golang', 'Rust', 'C++', 'C#', 'TypeScript', 'JavaScript', 'SQL', 'Bash', 'Shell',
  
  // Data & Stream Processing
  'Spark', 'PySpark', 'Spark SQL', 'Spark Streaming', 'Structured Streaming',
  'Flink', 'Flink SQL', 'Flink State',
  'Kafka', 'Kafka Streams', 'Kafka Connect', 'KRaft',
  'Airflow', 'MWAA', 'DAG',
  'Trino', 'Presto', 'PrestoSQL', 'PrestoDB',
  'ClickHouse', 'Druid', 'Pinot',
  'Iceberg', 'Delta Lake', 'Delta', 'Hudi',
  'Polaris', 'Nessie', 'Catalog',
  'Parquet', 'Avro', 'ORC', 'Arrow',
  
  // Infrastructure & Cloud
  'Kubernetes', 'K8s', 'EKS', 'GKE', 'AKS', 'Helm', 'ArgoCD', 'Flux', 'GitOps',
  'Docker', 'Containerd', 'Podman',
  'AWS', 'GCP', 'Azure', 'EC2', 'S3', 'RDS', 'Lambda', 'ECS', 'Fargate',
  'Terraform', 'Ansible', 'Pulumi',
  'Prometheus', 'Grafana', 'Alertmanager', 'Thanos', 'VictoriaMetrics',
  'Hadoop', 'HDFS', 'YARN', 'MapReduce', 'Hive', 'Impala',
  
  // Observability & Governance
  'Data Observability', 'Data Quality', 'Data Lineage', 'Data Governance', 'Data Catalog',
  'Column-level Lineage', 'Data Stewardship', 'Data Contracts',
  'Great Expectations', 'dbt', 'SQLMesh',
  
  // ML/AI
  'MLflow', 'Kubeflow', 'Ray', 'TensorFlow', 'PyTorch', 'Scikit-learn', 'XGBoost', 'LightGBM',
  'Feature Store', 'Feature Engineering', 'Model Serving', 'MLOps',
  
  // Roles
  'Technical Account Manager', 'TAM', 'Solutions Architect', 'SA', 'Customer Success Manager', 'CSM',
  'Sales Engineer', 'SE', 'Pre-sales Engineer', 'Platform Engineer', 'Site Reliability Engineer', 'SRE',
  'Staff Engineer', 'Principal Engineer', 'Data Engineer', 'Data Platform Engineer',
  
  // Linux & Systems
  'strace', 'perf', 'tcpdump', 'cgroups', 'sysctl', 'kernel tuning', 'NUMA', 'hugepages',
  'bpftrace', 'eBPF', 'iovisor', 'systemtap',
  'partition reassignment', 'ISR', 'broker config', 'kerberos', 'kerberized',
  'multi-DC replication', 'multi-datacenter',
  
  // Business/Enterprise
  'SOW', 'Statement of Work', 'Success Plan', 'Migration Runbook', 'Named Account', 'Strategic Account',
  'Enterprise Account', 'Account Expansion', 'Churn Reduction', 'Renewal', 'Upsell', 'Cross-sell',
  'BFSI', 'Pharma', 'FinTech', 'AdTech',
  
  // Conferences & Speaking
  'Speaker', 'Keynote', 'Conference Speaker', 'Meetup Speaker', 'Workshop Leader',
  'Kafka Summit', 'Spark+AI Summit', 'Data Council', 'Strata', 'KubeCon', 'Flink Forward',
  
  // Emerging Tech
  'Iceberg', 'Delta Lake', 'Polaris', 'Druid', 'Pinot', 'ClickHouse', 'Trino', 'Flink SQL', 'KRaft', 'eBPF', 'GitOps', 'Wasm',
] as const;

// Multi-word phrases → canonical token
export const SKILL_PHRASES: Record<string, string> = {
  // Data observability synonyms
  'data observability': 'Data Observability',
  'data quality': 'Data Quality',
  'data lineage': 'Data Lineage',
  'data governance': 'Data Governance',
  'data catalog': 'Data Catalog',
  'column-level lineage': 'Column-level Lineage',
  'data contracts': 'Data Contracts',
  
  // Role synonyms
  'technical account manager': 'Technical Account Manager',
  'solutions architect': 'Solutions Architect',
  'customer success manager': 'Customer Success Manager',
  'sales engineer': 'Sales Engineer',
  'pre-sales engineer': 'Sales Engineer',
  'platform engineer': 'Platform Engineer',
  'site reliability engineer': 'Site Reliability Engineer',
  'staff engineer': 'Staff Engineer',
  'principal engineer': 'Principal Engineer',
  'data engineer': 'Data Engineer',
  'data platform engineer': 'Data Platform Engineer',
  
  // Tech synonyms
  'spark streaming': 'Spark Streaming',
  'structured streaming': 'Structured Streaming',
  'flink sql': 'Flink SQL',
  'flink state': 'Flink State',
  'kafka streams': 'Kafka Streams',
  'kafka connect': 'Kafka Connect',
  'kafka producer': 'Kafka Producer',
  'kafka raft': 'KRaft',
    'kafka on s3': 'Kafka on S3',
    'object storage': 'Object Storage',
    'byoc': 'BYOC',
    'gitops': 'GitOps',
    'argo cd': 'ArgoCD',
    'multi-dc replication': 'multi-DC replication',
    'multi-datacenter replication': 'multi-DC replication',
    'partition reassignment': 'partition reassignment',
    'isr': 'ISR',
    'broker config': 'broker config',
    'cluster tuning': 'cluster tuning',
    'kerberos': 'kerberos',
    'kerberized': 'kerberos',
    'kernel tuning': 'kernel tuning',
    'huge pages': 'hugepages',
    'hugepages': 'hugepages',
    'system tap': 'systemtap',
    'bpftrace': 'bpftrace',
    'ebpf': 'eBPF',
    'extended berkeley packet filter': 'eBPF',
    'iovisor': 'iovisor',
  
    // Emerging tech
    'delta lake': 'Delta Lake',
    'delta tables': 'Delta Lake',
    'apache iceberg': 'Iceberg',
    'iceberg catalog': 'Iceberg',
    'iceberg rest': 'Iceberg',
    'polaris catalog': 'Polaris',
    'nessie catalog': 'Nessie',
    'apache druid': 'Druid',
    'apache pinot': 'Pinot',
    'apache flink': 'Flink',
    'apache kafka': 'Kafka',
    'apache spark': 'Spark',
    'apache airflow': 'Airflow',
    'apache trino': 'Trino',
    'presto sql': 'Trino',
    'clickhouse': 'ClickHouse',
    'real-time olap': 'Druid',
    'streaming sql': 'Flink SQL',
    'kafka sql': 'Flink SQL',
    'kafka native': 'KRaft',
  'wasm': 'Wasm',
  'webassembly': 'Wasm',
  'git ops': 'GitOps',
  'argo': 'ArgoCD',
  'flux cd': 'GitOps',
  'ml ops': 'MLOps',
  'mlflow': 'MLflow',
  'kubeflow': 'Kubeflow',
  'ray': 'Ray',
  'feature store': 'Feature Store',
  'model serving': 'Model Serving',
  
  // Business
  'statement of work': 'SOW',
  'success plan': 'Success Plan',
  'migration runbook': 'Migration Runbook',
  'named account': 'Named Account',
  'strategic account': 'Strategic Account',
  'enterprise account': 'Enterprise Account',
  'account expansion': 'Account Expansion',
  'churn reduction': 'Churn Reduction',
  'renewal': 'Renewal',
  'upsell': 'Upsell',
  'cross-sell': 'Cross-sell',
  'conference speaker': 'Conference Speaker',
  'keynote': 'Keynote',
  'kafka summit': 'Kafka Summit',
  'spark+ai summit': 'Spark+AI Summit',
  'data council': 'Data Council',
  'kubecon': 'KubeCon',
  'flink forward': 'Flink Forward',
};

// Word-boundary regex for all tokens
const escapedTokens = SKILL_TOKENS.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
export const SKILL_REX = new RegExp(`\\b(${escapedTokens})\\b`, 'gi');

// Canonical form lookup
export function normalizeSkill(token: string): string {
  const lower = token.toLowerCase().trim();
  return SKILL_PHRASES[lower] || token;
}

// Extract all skill tokens from text
export function extractSkillTokens(text: string): string[] {
  if (!text) return [];
  const matches = text.match(SKILL_REX);
  if (!matches) return [];
  return Array.from(new Set(matches.map(normalizeSkill)));
}

// Check if text contains a specific skill (case-insensitive, word-boundary)
export function hasSkill(text: string, skill: string): boolean {
  const pattern = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
  return pattern.test(text);
}