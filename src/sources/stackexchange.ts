// =============================================================================
// ARIA Source: StackExchange — Top answerers for key tags
// =============================================================================

import type { SourceAdapter, SourceCandidate, SearchParams } from '../types-v2.js';
import CONFIG from '../config.js';

const STACK_API = 'https://api.stackexchange.com/2.3';
const TAGS = ['spark', 'kafka', 'airflow', 'kubernetes', 'data-engineering', 'observability'];

export const stackexchangeAdapter = {
  name: 'stackexchange' as const,

  async search(params: SearchParams): Promise<SourceCandidate[]> {
    if (!CONFIG.sources.stackexchange.enabled) return [];

    const limit = Math.min(params.limit || 50, 100);
    const candidates: SourceCandidate[] = [];

    for (const tag of TAGS) {
      try {
        const url = `${STACK_API}/tags/${tag}/top-answerers/all_time?pagesize=${Math.min(limit / TAGS.length, 30)}&site=stackoverflow&filter=!nKzQUR5Bm`;
        const res = await fetch(url);
        if (!res.ok) continue;
        const data = await res.json();

        for (const item of data.items || []) {
          const user = item.user;
          if (!user) continue;

          candidates.push({
            name: user.display_name,
            headline: `Top ${tag} answerer (score: ${item.score})`,
            location: user.location,
            source_url: user.link,
            source_type: 'stackexchange',
            raw_text: `${user.display_name} - Top ${tag} answerer on StackOverflow. Reputation: ${user.reputation}. ${user.location || ''}`,
            raw_payload: {
              user_id: user.user_id,
              display_name: user.display_name,
              reputation: user.reputation,
              tag,
              score: item.score,
              profile_image: user.profile_image,
              accept_rate: user.accept_rate,
            },
          });
        }
      } catch (e) {
        console.warn(`StackExchange ${tag} failed:`, e);
      }
    }

    return candidates.slice(0, params.limit || 50);
  },
} as const;