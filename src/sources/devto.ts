// =============================================================================
// ARIA Source: dev.to — Articles on data engineering/observability
// =============================================================================

import type { SourceAdapter, SourceCandidate, SearchParams } from '../types-v2.js';
import CONFIG from '../config.js';

const DEVTO_API = 'https://dev.to/api';

export const devtoAdapter = {
  name: 'devto' as const,

  async search(params: SearchParams): Promise<SourceCandidate[]> {
    if (!CONFIG.sources.devto.enabled) return [];

    const config = CONFIG.sources.devto.configJson as any;
    const limit = params.limit || 50;
    const tags = config.tags || ['data-engineering', 'observability', 'apache-spark', 'apache-kafka', 'apache-flink', 'apache-iceberg'];
    const candidates: SourceCandidate[] = [];

    for (const tag of tags) {
      try {
        const url = `${DEVTO_API}/articles?tag=${tag}&per_page=${Math.min(limit / tags.length, 30)}&state=rising`;
        const res = await fetch(url, { headers: { 'api-key': process.env.DEVTO_API_KEY || '' } });
        if (!res.ok) continue;
        const articles = await res.json();

        for (const article of articles) {
          if (!article.user) continue;

          candidates.push({
            name: article.user.name,
            headline: article.user.username,
            location: article.user.location,
            source_url: article.url,
            source_type: 'devto',
            raw_text: `${article.title}\n\n${article.description}`,
            raw_payload: {
              title: article.title,
              description: article.description,
              published_at: article.published_at,
              tag_list: article.tag_list,
              reading_time_minutes: article.reading_time_minutes,
              positive_reactions_count: article.positive_reactions_count,
              user: article.user,
            },
          });
        }
      } catch (e) {
        console.warn(`dev.to ${tag} failed:`, e);
      }
    }

    return candidates.slice(0, params.limit || 50);
  },
} as const;