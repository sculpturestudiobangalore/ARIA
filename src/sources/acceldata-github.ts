// =============================================================================
// ARIA Source: Acceldata GitHub — Acceldata org + Apache ecosystem
// =============================================================================

import type { SourceAdapter, SourceCandidate, SearchParams } from '../types-v2.js';
import CONFIG from '../config.js';

const GITHUB_API = 'https://api.github.com';
const ORGS = ['Acceldata', 'MonteCarloData', 'Bigeye', 'SodaCore', 'dbt-labs'];
const APACHE_REPOS = ['spark', 'airflow', 'iceberg', 'flink', 'kafka', 'trino', 'druid', 'pinot'];

function authHeaders(): Record<string, string> {
  const token = process.env.GITHUB_TOKEN || CONFIG.sources.github.configJson.token;
  return token ? { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } : { Accept: 'application/vnd.github+json' };
}

async function ghFetch(path: string, params?: URLSearchParams): Promise<any> {
  const url = `${GITHUB_API}${path}${params ? '?' + params.toString() : ''}`;
  const res = await fetch(url, { headers: authHeaders() });
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
  return res.json();
}

async function searchUsers(query: string, limit: number): Promise<any[]> {
  const params = new URLSearchParams({ q: query, per_page: String(Math.min(limit, 100)), sort: 'joined', order: 'desc' });
  const data = await ghFetch('/search/users', params);
  return data.items || [];
}

async function getUserRepos(login: string, limit = 10): Promise<any[]> {
  const params = new URLSearchParams({ sort: 'updated', per_page: String(limit) });
  return ghFetch(`/users/${login}/repos`, params);
}

export const acceldataGithubAdapter = {
  name: 'github' as const,

  async search(params: SearchParams): Promise<SourceCandidate[]> {
    const limit = Math.min(params.limit || 20, 100);
    const queries: string[] = [];

    // Org members
    for (const org of ORGS) {
      queries.push(`org:${org} type:user`);
    }

    // Apache repo contributors
    for (const repo of APACHE_REPOS) {
      queries.push(`repo:apache/${repo} type:user`);
    }

    // Skill-based search
    if (params.roleKey) {
      queries.push('language:Java language:Scala language:Go language:Python type:user');
    }

    const allCandidates: SourceCandidate[] = [];
    const perQueryLimit = Math.max(5, Math.floor(limit / Math.max(queries.length, 1)));

    for (const query of queries) {
      try {
        const users = await searchUsers(query, perQueryLimit);
        for (const user of users) {
          // Get repos for tech stack
          let techStack: string[] = [];
          try {
            const repos = await getUserRepos(user.login, 20);
            techStack = repos.map(r => r.language).filter(Boolean) as string[];
          } catch {}

          allCandidates.push({
            name: user.name || user.login,
            headline: user.bio || undefined,
            location: user.location || undefined,
            source_url: user.html_url,
            source_type: 'github',
            raw_text: `${user.name || ''} ${user.bio || ''} ${user.location || ''} ${user.login}`.trim(),
            raw_payload: { login: user.login, public_repos: user.public_repos, followers: user.followers, tech_stack: techStack },
          });
        }
      } catch (e) {
        console.warn(`GitHub search failed for "${queries[0]}":`, e);
      }
    }

    // Deduplicate by login
    const seen = new Set<string>();
    return allCandidates.filter(c => {
      const login = c.raw_payload?.login as string | undefined;
      if (!login || seen.has(login)) return false;
      seen.add(login);
      return true;
    }).slice(0, limit);
  },
} as const;