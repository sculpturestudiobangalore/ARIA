// =============================================================================
// ARIA Store — Relational Supabase client wrapper with CRUD + RPC helpers
// =============================================================================

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import CONFIG from './config.js';
import type {
  CandidateRecord,
  CandidateInsert,
  IdentityRecord,
  ContactRecord,
  WorkExperienceRecord,
  ProjectRecord,
  SkillTaxonomyRecord,
  CandidateSkillRecord,
  SourceRecord,
  EnrichmentLogRecord,
  ReasoningRecord,
  OutreachStrategyRecord,
  MatchRunRecord,
  MatchResult,
  OpenRoleRecord,
  CompanyRuleRecord,
  RuleChangeLogRecord,
  SourceRegistryRecord,
  SourceRecommendationRecord,
  CandidateFeedbackRecord,
  LearningWeightRecord,
  DomainSignals,
  RoleProfile,
  SearchParams,
  HarvestResult,
  EnrichmentResult,
} from './types-v2.js';

export class StoreV2 {
  private client: SupabaseClient;
  private adminClient: SupabaseClient;

  constructor() {
    this.client = createClient(CONFIG.supabase.url, CONFIG.supabase.anonKey);
    this.adminClient = createClient(CONFIG.supabase.url, CONFIG.supabase.serviceKey, {
      auth: { persistSession: false },
    });
  }

  getAdmin() { return this.adminClient; }

  // ==================== CANDIDATES ====================

  async upsertCandidate(candidate: CandidateInsert): Promise<CandidateRecord> {
    const { data, error } = await this.adminClient
      .from('candidates')
      .upsert(candidate, { onConflict: 'source_url' })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateCandidate(id: string, patches: Partial<CandidateRecord>): Promise<void> {
    const { error } = await this.adminClient
      .from('candidates')
      .update({ ...patches, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
  }

  async getCandidate(id: string): Promise<CandidateRecord | null> {
    const { data, error } = await this.adminClient
      .from('candidates')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  }

  async getCandidatesForRole(roleKey: string, opts?: { minScore?: number; pool?: string; limit?: number }): Promise<CandidateRecord[]> {
    let query = this.adminClient
      .from('candidates')
      .select('*')
      .eq('role_key', roleKey);

    if (opts?.minScore) query = query.gte('data_completeness', opts.minScore);
    if (opts?.pool) query = query.eq('pool', opts.pool);
    if (opts?.limit) query = query.limit(opts.limit);

    const { data, error } = await query.order('data_completeness', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  // ==================== IDENTITIES ====================

  async upsertIdentities(identities: IdentityRecord[]): Promise<void> {
    if (!identities.length) return;
    const { error } = await this.adminClient
      .from('identities')
      .upsert(identities, { onConflict: 'candidate_id,platform,handle' });
    if (error) throw error;
  }

  // ==================== CONTACTS ====================

  async upsertContacts(contacts: ContactRecord[]): Promise<void> {
    if (!contacts.length) return;
    const { error } = await this.adminClient
      .from('contacts')
      .upsert(contacts, { onConflict: 'candidate_id,type,value' });
    if (error) throw error;
  }

  // ==================== WORK EXPERIENCE ====================

  async upsertWorkExperience(work: WorkExperienceRecord[]): Promise<void> {
    if (!work.length) return;
    const { error } = await this.adminClient
      .from('work_experience')
      .upsert(work, { onConflict: 'candidate_id,company,title,start_date' });
    if (error) throw error;
  }

  // ==================== PROJECTS ====================

  async upsertProjects(projects: ProjectRecord[]): Promise<void> {
    if (!projects.length) return;
    const { error } = await this.adminClient
      .from('projects')
      .upsert(projects, { onConflict: 'candidate_id,name,url' });
    if (error) throw error;
  }

  // ==================== SKILLS ====================

  async upsertCandidateSkills(skills: CandidateSkillRecord[]): Promise<void> {
    if (!skills.length) return;
    const { error } = await this.adminClient
      .from('candidate_skills')
      .upsert(skills, { onConflict: 'candidate_id,skill_id' });
    if (error) throw error;
  }

  async getSkillsTaxonomy(): Promise<SkillTaxonomyRecord[]> {
    const { data, error } = await this.adminClient
      .from('skills_taxonomy')
      .select('*');
    if (error) throw error;
    return data || [];
  }

  async upsertSkillTaxonomy(skills: SkillTaxonomyRecord[]): Promise<void> {
    if (!skills.length) return;
    const { error } = await this.adminClient
      .from('skills_taxonomy')
      .upsert(skills, { onConflict: 'skill' });
    if (error) throw error;
  }

  // ==================== SOURCES & ENRICHMENT LOG ====================

  async upsertSources(sources: SourceRecord[]): Promise<void> {
    if (!sources.length) return;
    const { error } = await this.adminClient
      .from('sources')
      .upsert(sources, { onConflict: 'candidate_id,source_type,source_url' });
    if (error) throw error;
  }

  async insertEnrichmentLog(logs: EnrichmentLogRecord[]): Promise<void> {
    if (!logs.length) return;
    const { error } = await this.adminClient
      .from('enrichment_log')
      .insert(logs);
    if (error) throw error;
  }

  // ==================== INTELLIGENCE ====================

  async upsertReasoning(reasoning: ReasoningRecord): Promise<void> {
    const { error } = await this.adminClient
      .from('reasoning')
      .upsert(reasoning, { onConflict: 'candidate_id,role_key' });
    if (error) throw error;
  }

  async upsertOutreachStrategy(strategy: OutreachStrategyRecord): Promise<void> {
    const { error } = await this.adminClient
      .from('outreach_strategies')
      .upsert(strategy, { onConflict: 'candidate_id,role_key' });
    if (error) throw error;
  }

  async insertMatchRun(run: MatchRunRecord): Promise<void> {
    const { error } = await this.adminClient
      .from('match_runs')
      .insert(run);
    if (error) throw error;
  }

  // ==================== RPC HELPERS ====================

  async matchCandidatesV3(
    queryEmbedding: number[],
    requiredSkills: string[],
    location: string,
    matchCount: number
  ): Promise<MatchResult[]> {
    const { data, error } = await this.adminClient.rpc('match_candidates_v3', {
      query_embedding: queryEmbedding,
      required_skills: requiredSkills,
      location,
      match_count: matchCount,
    });

    if (error) throw error;
    return data || [];
  }

  // ==================== CONTROL TABLES ====================

  async getOpenRoles(): Promise<OpenRoleRecord[]> {
    const { data, error } = await this.adminClient
      .from('open_roles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async upsertOpenRole(role: OpenRoleRecord): Promise<void> {
    const { error } = await this.adminClient
      .from('open_roles')
      .upsert(role, { onConflict: 'role_key' });
    if (error) throw error;
  }

  async getCompanyRules(): Promise<CompanyRuleRecord[]> {
    const { data, error } = await this.adminClient
      .from('company_rules')
      .select('*')
      .eq('enabled', true)
      .order('rule_group');
    if (error) throw error;
    return data || [];
  }

  async upsertCompanyRule(rule: CompanyRuleRecord): Promise<void> {
    const { error } = await this.adminClient
      .from('company_rules')
      .upsert(rule, { onConflict: 'id' });
    if (error) throw error;
  }

  async getSourceRegistry(): Promise<SourceRegistryRecord[]> {
    const { data, error } = await this.adminClient
      .from('source_registry')
      .select('*');
    if (error) throw error;
    return data || [];
  }

  async updateSourceMetrics(sourceName: string, metrics: Partial<SourceRegistryRecord>): Promise<void> {
    const { error } = await this.adminClient
      .from('source_registry')
      .update(metrics)
      .eq('source_name', sourceName);
    if (error) throw error;
  }

  // ==================== FEEDBACK & LEARNING ====================

  async insertCandidateFeedback(feedback: CandidateFeedbackRecord): Promise<void> {
    const { error } = await this.adminClient
      .from('candidate_feedback')
      .insert(feedback);
    if (error) throw error;
  }

  async getCandidateFeedback(roleKey: string): Promise<CandidateFeedbackRecord[]> {
    const { data, error } = await this.adminClient
      .from('candidate_feedback')
      .select('*')
      .eq('role_key', roleKey);
    if (error) throw error;
    return data || [];
  }

  async upsertLearningWeight(weight: LearningWeightRecord): Promise<void> {
    const { error } = await this.adminClient
      .from('learning_weights')
      .upsert(weight, { onConflict: 'role_key,signal_name' });
    if (error) throw error;
  }

  // ==================== HEALTH CHECK ====================

  async healthCheck(): Promise<boolean> {
    try {
      const { error } = await this.adminClient.from('candidates').select('id').limit(1);
      return !error;
    } catch {
      return false;
    }
  }
}

export const store = new StoreV2();
export default store;