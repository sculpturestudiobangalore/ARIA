// =============================================================================
// ARIA Source: Google Dorks via SerpAPI — LinkedIn x-ray fallback
// =============================================================================

import type { SourceAdapter, SourceCandidate, SearchParams } from '../types-v2.js';
import CONFIG from '../config.js';

const SERP_API = 'https://serpapi.com/search';

export const googleDorkAdapter = {
  name: 'google_dork' as const,

  async search(params: SearchParams): Promise<any[]> {
    const limit = params.limit || 20;
    const config = CONFIG.sources.google_dork.configJson as any;
    const dorks = params.query ? [params.query] : (config.dorks || [
      'site:linkedin.com/in "data observability" engineer',
      'site:linkedin.com/in "technical account manager" Cloudera',
      'site:linkedin.com/in "solutions architect" Databricks',
    ]);
    const candidates: any[] = [];

    for (const dork of dorks.slice(0, 3)) {
      try {
        const url = `${SERP_API}?engine=google&q=${encodeURIComponent(dork)}&num=10&api_key=${process.env.SERPAPI_API_KEY}`;
        const res = await fetch(url);
        if (!res.ok) continue;
        const data = await res.json();

        for (const result of data.organic_results || []) {
          const url = result.link || '';
          const linkedInMatch = url.match(/linkedin\.com\/in\/([^/?]+)/);
          const name = linkedInMatch 
            ? linkedInMatch[1].replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())
            : result.title?.split(' - ')[0] || 'Unknown';

          candidates.push({
            name,
            headline: result.snippet || 'Google Dork result',
            location: extractLocation(result.snippet || ''),
            source_url: url,
            source_type: 'google_dork',
            raw_text: `${result.title || ''}\n${result.snippet || ''}`,
            raw_payload: {
              title: result.title,
              snippet: result.snippet,
              displayed_link: result.displayed_link,
            },
          });
        }
      } catch (e) {
        console.warn(`Google Dork failed for ${dork}:`, e);
      }
    }

    return candidates.slice(0, params.limit || 20);
  },
} as const;

function extractLocation(text: string): string | undefined {
  const patterns = [
    /(?:San Francisco|SF Bay Area|Bay Area|New York|NYC|Seattle|Austin|Boston|Chicago|Los Angeles|London|Berlin|Paris|Singapore|Bangalore|Hyderabad|Pune|Mumbai|Delhi|Toronto|Vancouver|Remote|Hybrid)/gi,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[0];
  }
  return undefined;
}