// =============================================================================
// ARIA Source: Firecrawl — Web scraping for conference pages, personal sites, blogs
// =============================================================================

import type { SourceAdapter, SourceCandidate, SearchParams } from '../types-v2.js';
import CONFIG from '../config.js';

const FIRECRAWL_API = 'https://api.firecrawl.dev/v2';

export const firecrawlAdapter = {
  name: 'firecrawl' as const,

  async search(params: SearchParams): Promise<any[]> {
    if (!CONFIG.sources.firecrawl.enabled) return [];
    
    const limit = params.limit || 20;
    const config = CONFIG.sources.firecrawl.configJson as any;
    const candidates: any[] = [];

    // Firecrawl is primarily for enrichment, not search
    // But we can use it to crawl conference speaker pages
    const conferenceUrls = [
      'https://kafka-summit.org/speakers/',
      'https://data-council.com/speakers/',
      'https://spark-ai-summit.org/speakers/',
      'https://flink-forward.org/speakers/',
      'https://kubecon.io/speakers/',
    ];

    for (const url of conferenceUrls.slice(0, 2)) {
      try {
        // Scrape the page
        const scrapeRes = await fetch(`${FIRECRAWL_API}/scrape`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.FIRECRAWL_API_KEY}`,
          },
          body: JSON.stringify({
            url,
            formats: ['markdown', 'json'],
            onlyMainContent: true,
          }),
        });

        if (!scrapeRes.ok) continue;
        const data = await scrapeRes.json();
        const content = data.data?.markdown || data.data?.content || '';

        // Extract speaker names from content (simple heuristic)
        const speakerMatches = content.match(/(?:Speaker|Speakers?):?\s*([A-Z][a-z]+ [A-Z][a-z]+)/g) || [];
        const uniqueSpeakers = new Set<string>();

        for (const match of speakerMatches) {
          const name = match.replace(/^(?:Speaker|Speakers?):?\s*/, '').trim();
          if (name.length > 5 && name.length < 40 && !uniqueSpeakers.has(name)) {
            uniqueSpeakers.add(name);
            
            candidates.push({
              name,
              headline: 'Conference speaker',
              location: undefined,
              source_url: url,
              source_type: 'firecrawl',
              raw_text: `Speaker at ${url}: ${name}`,
              raw_payload: { source_url: url, page_title: data.data?.metadata?.title || 'Conference page' },
            });
          }
        }
      } catch (e) {
        console.warn(`Firecrawl failed for ${url}:`, e);
      }
    }

    return candidates.slice(0, params.limit || 20);
  },

  async enrich(candidate: any): Promise<Partial<any>> {
    if (!CONFIG.sources.firecrawl.enabled || !candidate.source_url) return {};

    try {
      const res = await fetch(`${FIRECRAWL_API}/scrape`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.FIRECRAWL_API_KEY}`,
        },
        body: JSON.stringify({
          url: candidate.source_url,
          formats: ['markdown', 'json'],
          onlyMainContent: true,
        }),
      });

      if (!res.ok) return {};
      const data = await res.json();
      const content = data.data?.markdown || data.data?.content || '';

      return {
        raw_text: `${candidate.raw_text || ''}\n\nFirecrawl: ${content.slice(0, 3000)}`,
        raw_payload: { ...candidate.raw_payload, firecrawl_content: content.slice(0, 5000) },
      };
    } catch {
      return {};
    }
  },
} as const;