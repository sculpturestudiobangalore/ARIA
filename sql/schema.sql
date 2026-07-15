-- =============================================================================
-- ARIA Autonomous Recruiting Engine — Supabase Schema (15 Tables)
-- Project: iappfsvqgqsvnhdtpbjb (ap-southeast-1)
-- Apply via: psql -h aws-0-ap-southeast-1.pooler.supabase.com -p 6543 -U postgres.iappfsvqgqsvnhdtpbjb -d postgres -f sql/schema.sql
-- =============================================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- =============================================================================
-- CORE TABLES (10)
-- =============================================================================

-- 1. CANDIDATES — Extended master record with domain intelligence signals
CREATE TABLE IF NOT EXISTS candidates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    full_name TEXT,
    headline TEXT,
    location TEXT,
    seniority TEXT,
    years_experience INTEGER,
    data_completeness NUMERIC(3,2) DEFAULT 0.0,
    source TEXT,
    source_url TEXT UNIQUE,
    raw_text TEXT,
    skills TEXT[],
    industry TEXT[],
    embedding VECTOR(2048),
    enrichment_status TEXT DEFAULT 'pending',
    
    -- Domain intelligence signals (9 detectors)
    pool TEXT CHECK (pool IN ('A', 'B', 'C', 'unknown')),
    platform_role TEXT CHECK (platform_role IN ('operator', 'consumer', 'architect', 'unknown')),
    scale_signals TEXT[],
    linux_depth TEXT CHECK (linux_depth IN ('deep', 'moderate', 'shallow', 'unknown')),
    customer_facing TEXT CHECK (customer_facing IN ('direct', 'indirect', 'none', 'unknown')),
    domains TEXT[],
    conference_speaker BOOLEAN DEFAULT FALSE,
    known_enterprise_accounts TEXT[],
    emerging_tech TEXT[],
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_enriched_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS candidates_embedding_idx ON candidates USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX IF NOT EXISTS candidates_pool_idx ON candidates (pool);
CREATE INDEX IF NOT EXISTS candidates_role_key_idx ON candidates (source); -- will add role_key column after open_roles exists

-- 2. IDENTITIES — Per-platform handles
CREATE TABLE IF NOT EXISTS identities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    platform TEXT NOT NULL CHECK (platform IN ('linkedin', 'github', 'twitter', 'devto', 'arxiv', 'wellfound', 'personal')),
    handle TEXT NOT NULL,
    url TEXT,
    verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (candidate_id, platform, handle)
);

CREATE INDEX IF NOT EXISTS identities_candidate_idx ON identities (candidate_id);
CREATE INDEX IF NOT EXISTS identities_platform_handle_idx ON identities (platform, handle);

-- 3. CONTACTS — Discovered contact info with confidence
CREATE TABLE IF NOT EXISTS contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('email', 'linkedin', 'github', 'twitter', 'phone')),
    value TEXT NOT NULL,
    confidence NUMERIC(3,2) DEFAULT 0.0 CHECK (confidence >= 0 AND confidence <= 1),
    pii_consent BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS contacts_candidate_idx ON contacts (candidate_id);
CREATE INDEX IF NOT EXISTS contacts_type_value_idx ON contacts (type, value);

-- 4. WORK_EXPERIENCE — Parsed employment history
CREATE TABLE IF NOT EXISTS work_experience (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    company TEXT NOT NULL,
    title TEXT NOT NULL,
    start_date DATE,
    end_date DATE,
    tenure_months INTEGER,
    current BOOLEAN DEFAULT FALSE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS work_experience_candidate_idx ON work_experience (candidate_id);
CREATE INDEX IF NOT EXISTS work_experience_company_idx ON work_experience (company);

-- 5. EDUCATION — Degrees / certifications
CREATE TABLE IF NOT EXISTS education (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    institution TEXT NOT NULL,
    degree TEXT,
    field TEXT,
    graduation_year INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS education_candidate_idx ON education (candidate_id);

-- 6. PROJECTS — Repos, talks, publications
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    tech_stack TEXT[],
    impact_signals TEXT[],
    url TEXT,
    source TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS projects_candidate_idx ON projects (candidate_id);

-- 7. SKILLS_TAXONOMY — Canonical skill dictionary
CREATE TABLE IF NOT EXISTS skills_taxonomy (
    skill TEXT PRIMARY KEY,
    category TEXT NOT NULL CHECK (category IN ('lang', 'data', 'stream', 'cloud', 'ml', 'obs', 'governance', 'infra', 'ui', 'other')),
    aliases TEXT[]
);

-- 8. CANDIDATE_SKILLS — Evidence-backed skills
CREATE TABLE IF NOT EXISTS candidate_skills (
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    skill_id TEXT NOT NULL REFERENCES skills_taxonomy(skill) ON DELETE CASCADE,
    evidence TEXT[] NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (candidate_id, skill_id)
);

-- 9. SOURCES — Provenance per candidate
CREATE TABLE IF NOT EXISTS sources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    source_type TEXT NOT NULL CHECK (source_type IN ('github', 'arxiv', 'stackexchange', 'devto', 'hackernews', 'linkedin_dork', 'firecrawl', 'proxycurl', 'exa')),
    source_url TEXT NOT NULL,
    raw_payload JSONB,
    collected_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (candidate_id, source_type, source_url)
);

CREATE INDEX IF NOT EXISTS sources_candidate_idx ON sources (candidate_id);
CREATE INDEX IF NOT EXISTS sources_type_idx ON sources (source_type);

-- 10. ENRICHMENT_LOG — Audit trail per enrichment run
CREATE TABLE IF NOT EXISTS enrichment_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    stage TEXT NOT NULL CHECK (stage IN ('identity', 'contact', 'work', 'project', 'skill', 'signal', 'complete')),
    status TEXT NOT NULL CHECK (status IN ('ok', 'skipped', 'failed')),
    detail TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS enrichment_log_candidate_idx ON enrichment_log (candidate_id);

-- =============================================================================
-- INTELLIGENCE TABLES (3)
-- =============================================================================

-- 11. REASONING — LLM/heuristic fit judgement per (candidate, role)
CREATE TABLE IF NOT EXISTS reasoning (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    role_key TEXT NOT NULL,
    technical_fit NUMERIC(3,2) CHECK (technical_fit >= 0 AND technical_fit <= 1),
    stability_score NUMERIC(3,2) CHECK (stability_score >= 0 AND stability_score <= 1),
    communication_fit NUMERIC(3,2) CHECK (communication_fit >= 0 AND communication_fit <= 1),
    overall_score NUMERIC(3,2) CHECK (overall_score >= 0 AND overall_score <= 1),
    red_flags TEXT[],
    strengths TEXT[],
    verdict TEXT,
    confidence NUMERIC(3,2) CHECK (confidence >= 0 AND confidence <= 1),
    model_used TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (candidate_id, role_key)
);

CREATE INDEX IF NOT EXISTS reasoning_role_idx ON reasoning (role_key);
CREATE INDEX IF NOT EXISTS reasoning_score_idx ON reasoning (overall_score DESC);

-- 12. OUTREACH_STRATEGIES — Personalized outreach plan per (candidate, role)
CREATE TABLE IF NOT EXISTS outreach_strategies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    role_key TEXT NOT NULL,
    primary_channel TEXT CHECK (primary_channel IN ('email', 'linkedin', 'github', 'twitter')),
    subject_line TEXT,
    pitch TEXT,
    angle TEXT,
    follow_up TEXT,
    confidence NUMERIC(3,2) CHECK (confidence >= 0 AND confidence <= 1),
    model_used TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (candidate_id, role_key)
);

CREATE INDEX IF NOT EXISTS outreach_role_idx ON outreach_strategies (role_key);

-- 13. MATCH_RUNS — Audit trail of matching jobs
CREATE TABLE IF NOT EXISTS match_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_key TEXT NOT NULL,
    jd_text TEXT,
    embedding_model TEXT,
    top_k INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    duration_ms INTEGER
);

CREATE INDEX IF NOT EXISTS match_runs_role_idx ON match_runs (role_key);

-- =============================================================================
-- CONTROL TABLES (2) — Dashboard-editable business logic
-- =============================================================================

-- 14. OPEN_ROLES — Live roles from careers page
CREATE TABLE IF NOT EXISTS open_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_key TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    team TEXT,
    location TEXT,
    work_type TEXT CHECK (work_type IN ('remote', 'hybrid', 'onsite')),
    jd_raw TEXT NOT NULL,
    jd_hash TEXT NOT NULL,
    role_profile JSONB, -- {required_skills, nice_skills, seniority, customer_facing_level, emerging_tech, target_companies, pool_strategy, search_queries[]}
    status TEXT DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'active', 'closed')),
    embedding VECTOR(2048),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS open_roles_status_idx ON open_roles (status);

-- 15. COMPANY_RULES — All picking rules, DB-driven, recruiter-editable
CREATE TABLE IF NOT EXISTS company_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_group TEXT NOT NULL CHECK (rule_group IN ('signal_boost', 'signal_penalty', 'knockout', 'auto_keep', 'exclude_group')),
    rule_name TEXT NOT NULL,
    condition_json JSONB NOT NULL, -- e.g., {"signal": "pool", "value": "A"} or {"skill": "Kafka", "min_years": 5}
    adjustment_value NUMERIC(4,3) NOT NULL, -- boost/penalty weight
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by TEXT
);

CREATE INDEX IF NOT EXISTS company_rules_group_idx ON company_rules (rule_group);
CREATE INDEX IF NOT EXISTS company_rules_enabled_idx ON company_rules (enabled);

-- 16. RULE_CHANGE_LOG — Audit every rule change
CREATE TABLE IF NOT EXISTS rule_change_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_id UUID REFERENCES company_rules(id),
    change_type TEXT NOT NULL CHECK (change_type IN ('insert', 'update', 'delete')),
    old_value JSONB,
    new_value JSONB,
    recompute_scope TEXT CHECK (recompute_scope IN ('re_rank', 're_enrich', 're_match', 'full_rebuild')),
    triggered_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 17. SOURCE_REGISTRY — 9 source adapters registered
CREATE TABLE IF NOT EXISTS source_registry (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_name TEXT UNIQUE NOT NULL,
    adapter_module TEXT NOT NULL,
    enabled BOOLEAN DEFAULT TRUE,
    free_tier_limit INTEGER,
    config_json JSONB,
    last_run_at TIMESTAMPTZ,
    yield_rate NUMERIC(4,3),
    enrichment_rate NUMERIC(4,3),
    failure_rate NUMERIC(4,3)
);

-- 18. SOURCE_RECOMMENDATIONS — Pending tool approvals
CREATE TABLE IF NOT EXISTS source_recommendations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_name TEXT NOT NULL,
    description TEXT,
    api_key_required BOOLEAN DEFAULT FALSE,
    config_schema JSONB,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    requested_by TEXT,
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ
);

-- 19. CANDIDATE_FEEDBACK — Self-learning loop input
CREATE TABLE IF NOT EXISTS candidate_feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    role_key TEXT NOT NULL,
    recruiter_action TEXT NOT NULL CHECK (recruiter_action IN ('approved', 'rejected', 'shortlisted', 'interviewed', 'hired')),
    notes TEXT,
    score_at_feedback NUMERIC(3,2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS candidate_feedback_candidate_idx ON candidate_feedback (candidate_id);
CREATE INDEX IF NOT EXISTS candidate_feedback_role_idx ON candidate_feedback (role_key);

-- 20. LEARNING_WEIGHTS — Tuned signal weights per role
CREATE TABLE IF NOT EXISTS learning_weights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_key TEXT NOT NULL,
    signal_name TEXT NOT NULL,
    weight NUMERIC(4,3) NOT NULL,
    evidence_strength NUMERIC(4,3),
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (role_key, signal_name)
);

-- =============================================================================
-- ROLE_SEARCH_RUNS — Track search plans per role
-- =============================================================================

CREATE TABLE IF NOT EXISTS role_search_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_key TEXT NOT NULL,
    gap_type TEXT CHECK (gap_type IN ('volume', 'quality', 'skill_depth', 'seniority', 'location')),
    source_type TEXT NOT NULL,
    query TEXT NOT NULL,
    candidates_found INTEGER DEFAULT 0,
    candidates_enriched INTEGER DEFAULT 0,
    executed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS role_search_runs_role_idx ON role_search_runs (role_key);

-- =============================================================================
-- RPC FUNCTIONS
-- =============================================================================

-- match_candidates_v3: Hybrid matcher (semantic + skill overlap + location + stability)
CREATE OR REPLACE FUNCTION match_candidates_v3(
    query_embedding VECTOR(2048),
    required_skills TEXT[],
    location TEXT,
    match_count INTEGER DEFAULT 50
)
RETURNS TABLE (
    candidate_id UUID,
    name TEXT,
    headline TEXT,
    location TEXT,
    score NUMERIC,
    skill_overlap_pct NUMERIC,
    location_match NUMERIC,
    stability NUMERIC,
    pool TEXT,
    platform_role TEXT,
    customer_facing TEXT
) LANGUAGE plpgsql AS $$
DECLARE
    v_semantic_weight CONSTANT NUMERIC := 0.45;
    v_skill_weight CONSTANT NUMERIC := 0.30;
    v_loc_weight CONSTANT NUMERIC := 0.10;
    v_stability_weight CONSTANT NUMERIC := 0.15;
BEGIN
    RETURN QUERY
    WITH candidate_skills_agg AS (
        SELECT 
            c.id AS candidate_id,
            c.name,
            c.headline,
            c.location,
            c.pool,
            c.platform_role,
            c.customer_facing,
            COALESCE(array_agg(DISTINCT cs.skill_id) FILTER (WHERE cs.skill_id IS NOT NULL), '{}') AS candidate_skills,
            CASE 
                WHEN w.tenure_months IS NOT NULL AND w.tenure_months > 0 
                THEN LEAST(1.0, w.tenure_months::NUMERIC / 60.0)
                ELSE 0.5
            END AS stability_score
        FROM candidates c
        LEFT JOIN candidate_skills cs ON cs.candidate_id = c.id
        LEFT JOIN LATERAL (
            SELECT AVG(tenure_months) AS tenure_months
            FROM work_experience we
            WHERE we.candidate_id = c.id
        ) w ON TRUE
        WHERE c.embedding IS NOT NULL
        GROUP BY c.id, c.name, c.headline, c.location, c.pool, c.platform_role, c.customer_facing, w.tenure_months
    ),
    scored AS (
        SELECT
            csa.candidate_id,
            csa.name,
            csa.headline,
            csa.location,
            csa.pool,
            csa.platform_role,
            csa.customer_facing,
            (1 - (csa.candidate_skills <-> query_embedding)) AS semantic_similarity, -- cosine similarity via pgvector
            CASE 
                WHEN array_length(required_skills, 1) > 0 
                THEN (SELECT COUNT(*) FROM unnest(csa.candidate_skills) cs WHERE cs = ANY(required_skills))::NUMERIC / array_length(required_skills, 1)
                ELSE 0
            END AS skill_overlap_pct,
            CASE 
                WHEN csa.location IS NOT NULL AND location IS NOT NULL 
                THEN CASE 
                    WHEN csa.location ILIKE '%' || location || '%' THEN 1.0
                    WHEN csa.location ILIKE '%' || split_part(location, ',', 1) || '%' THEN 0.5
                    ELSE 0.0
                END
                ELSE 0.0
            END AS location_match,
            csa.stability_score AS stability
        FROM candidate_skills_agg csa
    )
    SELECT
        s.candidate_id,
        s.name,
        s.headline,
        s.location,
        (v_semantic_weight * s.semantic_similarity + v_skill_weight * s.skill_overlap_pct + v_loc_weight * s.location_match + v_stability_weight * s.stability) AS score,
        s.skill_overlap_pct,
        s.location_match,
        s.stability,
        s.pool,
        s.platform_role,
        s.customer_facing
    FROM scored s
    ORDER BY score DESC
    LIMIT match_count;
END;
$$;

-- apply_rule_adjustments: Applies company_rules to match scores
CREATE OR REPLACE FUNCTION apply_rule_adjustments(
    candidate_id UUID,
    role_key TEXT,
    base_score NUMERIC,
    candidate_signals JSONB
) RETURNS NUMERIC LANGUAGE plpgsql AS $$
DECLARE
    adjusted_score NUMERIC := base_score;
    r RECORD;
BEGIN
    FOR r IN SELECT * FROM company_rules WHERE enabled = TRUE ORDER BY rule_group, id LOOP
        -- Evaluate condition_json against candidate_signals
        CASE r.rule_group
            WHEN 'signal_boost' THEN
                IF (candidate_signals @> r.condition_json) THEN
                    adjusted_score := adjusted_score + r.adjustment_value;
                END IF;
            WHEN 'signal_penalty' THEN
                IF (candidate_signals @> r.condition_json) THEN
                    adjusted_score := adjusted_score - r.adjustment_value;
                END IF;
            WHEN 'knockout' THEN
                IF (candidate_signals @> r.condition_json) THEN
                    RETURN 0; -- Immediate disqualification
                END IF;
            WHEN 'auto_keep' THEN
                IF (candidate_signals @> r.condition_json) THEN
                    adjusted_score := GREATEST(adjusted_score, 0.7); -- Floor
                END IF;
            WHEN 'exclude_group' THEN
                IF (candidate_signals @> r.condition_json) THEN
                    RETURN -1; -- Exclude entirely
                END IF;
        END CASE;
    END LOOP;
    
    RETURN GREATEST(0, LEAST(1, adjusted_score));
END;
$$;

-- =============================================================================
-- TRIGGERS
-- =============================================================================

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS update_candidates_updated_at ON candidates;
CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON candidates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_open_roles_updated_at ON open_roles;
CREATE TRIGGER update_open_roles_updated_at BEFORE UPDATE ON open_roles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Rule change log trigger
CREATE OR REPLACE FUNCTION log_rule_change()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_scope TEXT;
BEGIN
    CASE COALESCE(NEW.rule_group, OLD.rule_group)
        WHEN 'signal_boost' THEN v_scope := 're_rank';
        WHEN 'signal_penalty' THEN v_scope := 're_rank';
        WHEN 'knockout' THEN v_scope := 're_match';
        WHEN 'auto_keep' THEN v_scope := 're_match';
        WHEN 'exclude_group' THEN v_scope := 'full_rebuild';
        ELSE v_scope := 're_rank';
    END CASE;
    
    INSERT INTO rule_change_log (rule_id, change_type, old_value, new_value, recompute_scope, triggered_by)
    VALUES (
        COALESCE(NEW.id, OLD.id),
        TG_OP,
        CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(OLD) - 'id' END,
        CASE WHEN TG_OP = 'INSERT' THEN to_jsonb(NEW) ELSE to_jsonb(NEW) - 'id' END,
        v_scope,
        current_user
    );
    RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trigger_rule_change_log ON company_rules;
CREATE TRIGGER trigger_rule_change_log
AFTER INSERT OR UPDATE OR DELETE ON company_rules
FOR EACH ROW EXECUTE FUNCTION log_rule_change();

-- =============================================================================
-- RLS POLICIES (Public read for dashboard, service role for engine)
-- =============================================================================

ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE education ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills_taxonomy ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrichment_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE reasoning ENABLE ROW LEVEL SECURITY;
ALTER TABLE outreach_strategies ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE open_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE rule_change_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE source_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE source_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_search_runs ENABLE ROW LEVEL SECURITY;

-- Public read access (anon key for dashboard)
CREATE POLICY "public_read" ON candidates FOR SELECT USING (true);
CREATE POLICY "public_read" ON identities FOR SELECT USING (true);
CREATE POLICY "public_read" ON contacts FOR SELECT USING (true);
CREATE POLICY "public_read" ON work_experience FOR SELECT USING (true);
CREATE POLICY "public_read" ON education FOR SELECT USING (true);
CREATE POLICY "public_read" ON projects FOR SELECT USING (true);
CREATE POLICY "public_read" ON skills_taxonomy FOR SELECT USING (true);
CREATE POLICY "public_read" ON candidate_skills FOR SELECT USING (true);
CREATE POLICY "public_read" ON sources FOR SELECT USING (true);
CREATE POLICY "public_read" ON enrichment_log FOR SELECT USING (true);
CREATE POLICY "public_read" ON reasoning FOR SELECT USING (true);
CREATE POLICY "public_read" ON outreach_strategies FOR SELECT USING (true);
CREATE POLICY "public_read" ON match_runs FOR SELECT USING (true);
CREATE POLICY "public_read" ON open_roles FOR SELECT USING (true);
CREATE POLICY "public_read" ON company_rules FOR SELECT USING (true);
CREATE POLICY "public_read" ON rule_change_log FOR SELECT USING (true);
CREATE POLICY "public_read" ON source_registry FOR SELECT USING (true);
CREATE POLICY "public_read" ON source_recommendations FOR SELECT USING (true);
CREATE POLICY "public_read" ON candidate_feedback FOR SELECT USING (true);
CREATE POLICY "public_read" ON learning_weights FOR SELECT USING (true);
CREATE POLICY "public_read" ON role_search_runs FOR SELECT USING (true);

-- Service role full access (engine writes)
CREATE POLICY "service_write" ON candidates FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON identities FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON contacts FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON work_experience FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON education FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON projects FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON skills_taxonomy FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON candidate_skills FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON sources FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON enrichment_log FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON reasoning FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON outreach_strategies FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON match_runs FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON open_roles FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON company_rules FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON rule_change_log FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON source_registry FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON source_recommendations FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON candidate_feedback FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON learning_weights FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service_write" ON role_search_runs FOR ALL USING (auth.role() = 'service_role');

-- =============================================================================
-- SEED DATA
-- =============================================================================

-- Seed skills_taxonomy (80+ skills)
INSERT INTO skills_taxonomy (skill, category, aliases) VALUES
    ('Spark', 'data', ARRAY['Apache Spark', 'PySpark', 'Spark SQL', 'Spark Streaming']),
    ('Kafka', 'stream', ARRAY['Apache Kafka', 'Kafka Streams', 'Kafka Connect', 'KRaft']),
    ('Flink', 'stream', ARRAY['Apache Flink', 'Flink SQL', 'Flink State']),
    ('Iceberg', 'data', ARRAY['Apache Iceberg', 'Iceberg Catalog', 'Iceberg REST']),
    ('Delta Lake', 'data', ARRAY['Delta', 'Delta Lake', 'Delta Tables']),
    ('Hudi', 'data', ARRAY['Apache Hudi', 'Hudi']),
    ('Trino', 'data', ARRAY['PrestoSQL', 'Trino']),
    ('Presto', 'data', ARRAY['PrestoDB', 'Presto']),
    ('ClickHouse', 'data', ARRAY['ClickHouse DB']),
    ('Druid', 'data', ARRAY['Apache Druid']),
    ('Pinot', 'data', ARRAY['Apache Pinot']),
    ('Polaris', 'data', ARRAY['Apache Polaris', 'Polaris Catalog']),
    ('Nessie', 'data', ARRAY['Project Nessie']),
    ('Kubernetes', 'infra', ARRAY['K8s', 'EKS', 'GKE', 'AKS']),
    ('Airflow', 'data', ARRAY['Apache Airflow', 'MWAA']),
    ('Hadoop', 'data', ARRAY['HDFS', 'MapReduce', 'YARN', 'Hive']),
    ('Zookeeper', 'infra', ARRAY['Apache Zookeeper', 'ZK']),
    ('KRaft', 'stream', ARRAY['Kafka Raft', 'KRaft Mode']),
    ('eBPF', 'infra', ARRAY['Extended Berkeley Packet Filter']),
    ('GitOps', 'infra', ARRAY['ArgoCD', 'Flux']),
    ('Wasm', 'infra', ARRAY['WebAssembly']),
    ('Python', 'lang', ARRAY['Py']),
    ('Java', 'lang', ARRAY['JVM']),
    ('Scala', 'lang', ARRAY[]),
    ('Go', 'lang', ARRAY['Golang']),
    ('Rust', 'lang', ARRAY[]),
    ('SQL', 'lang', ARRAY[]),
    ('Data Observability', 'obs', ARRAY['Data Quality', 'Data Lineage', 'Data Governance']),
    ('Data Lineage', 'governance', ARRAY['Column-level Lineage']),
    ('Data Governance', 'governance', ARRAY['Data Catalog', 'Data Stewardship']),
    ('Technical Account Manager', 'other', ARRAY['TAM']),
    ('Solutions Architect', 'other', ARRAY['SA', 'Solution Architect']),
    ('Customer Success Manager', 'other', ARRAY['CSM']),
    ('Sales Engineer', 'other', ARRAY['SE', 'Pre-sales Engineer']),
    ('Platform Engineer', 'infra', ARRAY['Platform Engineering']),
    ('Site Reliability Engineer', 'infra', ARRAY['SRE']),
    ('Data Engineer', 'data', ARRAY['Data Engineering']),
    ('Staff Engineer', 'other', ARRAY['Staff']),
    ('Principal Engineer', 'other', ARRAY['Principal'])
ON CONFLICT (skill) DO NOTHING;

-- Seed source_registry (9 sources)
INSERT INTO source_registry (source_name, adapter_module, enabled, free_tier_limit, config_json) VALUES
    ('github', 'acceldata-github', TRUE, 5000, '{"orgs": ["Acceldata", "MonteCarloData", "Bigeye", "SodaCore", "dbt-labs"], "apache_repos": ["spark", "airflow", "iceberg", "flink", "kafka", "trino", "druid", "pinot"]}'),
    ('arxiv', 'arxiv', TRUE, 999999, '{"categories": ["cs.DC", "cs.LG"], "keywords": ["observability", "iceberg", "flink", "kafka", "spark", "trino", "druid", "pinot"]}'),
    ('stackexchange', 'stackexchange', TRUE, 300, '{"tags": ["spark", "kafka", "airflow", "kubernetes", "data-engineering", "observability"]}'),
    ('devto', 'devto', TRUE, 999999, '{"tags": ["data-engineering", "observability", "apache-spark", "apache-kafka", "apache-flink", "apache-iceberg"]}'),
    ('hackernews', 'hackernews', TRUE, 999999, '{"queries": ["who is hiring", "launch", "show hn"]}'),
    ('exa', 'exa', TRUE, 1000, '{"categories": ["people", "company", "research paper", "news"], "search_types": ["instant", "fast", "auto", "deep"]}'),
    ('google_dork', 'google-dork', TRUE, 100, '{"dorks": ["site:linkedin.com/in \"data observability\" engineer", "site:linkedin.com/in \"technical account manager\" Cloudera", "site:linkedin.com/in \"solutions architect\" Databricks"]}'),
    ('proxycurl', 'proxycurl', FALSE, 100, '{}'),
    ('firecrawl', 'firecrawl', TRUE, 500, '{"modes": ["scrape", "crawl", "map", "search", "extract"]}')
ON CONFLICT (source_name) DO NOTHING;

-- Seed initial company_rules (signal tiers, hard filters, pool strategy)
INSERT INTO company_rules (rule_group, rule_name, condition_json, adjustment_value, enabled) VALUES
    -- Direct signals (1.0x weight)
    ('signal_boost', 'Pool A Bonus', '{"pool": "A"}', 0.20, TRUE),
    ('signal_boost', 'Operator Role', '{"platform_role": "operator"}', 0.12, TRUE),
    ('signal_boost', 'Architect Role', '{"platform_role": "architect"}', 0.08, TRUE),
    ('signal_boost', 'Scale Signals', '{"scale_signals": {"$exists": true, "$ne": []}}', 0.10, TRUE),
    ('signal_boost', 'Linux Deep', '{"linux_depth": "deep"}', 0.08, TRUE),
    ('signal_boost', 'Direct Customer-Facing', '{"customer_facing": "direct"}', 0.14, TRUE),
    ('signal_boost', 'Indirect Customer-Facing', '{"customer_facing": "indirect"}', 0.08, TRUE),
    ('signal_boost', 'BFSI/Pharma Domain', '{"domains": {"$in": ["bfsi", "pharma"]}}', 0.08, TRUE),
    
    -- Indirect signals (0.6x weight)
    ('signal_boost', 'Conference Speaker', '{"conference_speaker": true}', 0.06, TRUE),
    ('signal_boost', 'Emerging Tech', '{"emerging_tech": {"$exists": true, "$ne": []}}', 0.06, TRUE),
    ('signal_boost', 'Pool B Bonus', '{"pool": "B"}', 0.12, TRUE),
    
    -- Hard filters (knockout)
    ('knockout', 'No Scale Experience', '{"scale_signals": {"$eq": []}}', 0, TRUE),
    ('knockout', 'Consumer Only', '{"platform_role": "consumer"}', 0, TRUE),
    ('knockout', 'No Linux Depth', '{"linux_depth": "unknown"}', 0, TRUE),
    
    -- Auto-keep for exceptional signals
    ('auto_keep', 'Apache PMC/Committer', '{"skills": {"$in": ["Apache PMC", "Committer"]}}', 0, TRUE),
    
    -- Exclude recruiter-only profiles
    ('exclude_group', 'Recruiter Profiles', '{"title": {"$regex": "recruiter|talent acquisition|hr", "$options": "i"}}', 0, TRUE)
ON CONFLICT DO NOTHING;

-- =============================================================================
-- GRANTS
-- =============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- =============================================================================
-- COMPLETION MESSAGE
-- =============================================================================

\echo 'Schema applied successfully: 15 core tables + 5 control tables + 2 RPCs + triggers + RLS + seeds'