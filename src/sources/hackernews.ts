// =============================================================================
// ARIA Source: HackerNews — "Who's hiring" + launch posts
// =============================================================================

import type { SourceAdapter, SourceCandidate, SearchParams } from '../types-v2.js';
import CONFIG from '../config.js';

const HN_API = 'https://hn.algolia.com/api/v1';

export const hackernewsAdapter = {
  name: 'hackernews' as const,

  async search(params: SearchParams): Promise<any[]> {
    const limit = params.limit || 20;
    const config = CONFIG.sources.hackernews.configJson as any;
    const queries = params.query ? [params.query] : (config.queries || ['who is hiring', 'launch', 'show hn']);
    const candidates: any[] = [];

    for (const query of queries) {
      try {
        const url = `${HN_API}/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=20`;
        const res = await fetch(url);
        if (!res.ok) continue;
        const data = await res.json();

        for (const hit of data.hits || []) {
          if (!hit.author) continue;
          
          candidates.push({
            name: hit.author,
            headline: hit.title || 'HN story author',
            location: undefined,
            source_url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
            source_type: 'hackernews',
            raw_text: `${hit.author} - ${hit.title || ''}\n${hit.story_text || ''}`,
            raw_payload: {
              object_id: hit.objectID,
              title: hit.title,
              points: hit.points,
              created_at: hit.created_at,
              url: hit.url,
            },
          });
        }
      } catch (e) {
        console.warn(`HackerNews failed for ${query}:`, e);
      }
    }

    return candidates.slice(0, params.limit || 20);
  },
} as const;