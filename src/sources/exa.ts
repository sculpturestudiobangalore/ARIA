// =============================================================================
// ARIA Source: EXA.ai — Semantic search + content extraction (LinkedIn x-ray, speakers)
// =============================================================================

import type { SourceAdapter, SourceCandidate, SearchParams } from '../types-v2.js';
import CONFIG from '../config.js';

const EXA_API = 'https://api.exa.ai';

export const exaAdapter = {
  name: 'exa' as const,

  async search(params: SearchParams): Promise<any[]> {
    const limit = params.limit || 20;
    const config = CONFIG.sources.exa.configJson as any;
    const searchType = params.query ? 'deep' : 'auto';
    const candidates: any[] = [];

    try {
      const query = params.query || '"data observability" engineer';
      
      // People search for Pool A/B candidates
      const peopleRes = await fetch(`${EXA_API}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.EXA_API_KEY}`,
        },
        body: JSON.stringify({
          query,
          type: 'keyword',
          category: 'people',
          numResults: Math.min(limit, 10),
          includeDomains: ['linkedin.com', 'github.com', 'twitter.com', 'x.com'],
        }),
      });

      if (!peopleRes.ok) {
        console.warn('EXA people search failed:', await peopleRes.text());
        return [];
      }

      const peopleData = await peopleRes.json();

      for (const result of peopleData.results || []) {
        // Enrich with content extraction
        let content = '';
        try {
          const contentRes = await fetch(`${EXA_API}/contents`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.EXA_API_KEY}`,
            },
            body: JSON.stringify({
              urls: [result.url],
              text: true,
              highlights: true,
            }),
          });
          if (contentRes.ok) {
            const contentData = await contentRes.json();
            content = contentData.results?.[0]?.text || '';
          }
        } catch {}

        candidates.push({
          name: extractName(result.title || '', result.url),
          headline: result.title || 'EXA result',
          location: extractLocation(content),
          source_url: result.url,
          source_type: 'exa',
          raw_text: `${result.title}\n${content.slice(0, 2000)}`,
          raw_payload: {
            url: result.url,
            title: result.title,
            score: result.score,
            publishedDate: result.publishedDate,
            author: result.author,
            content: content.slice(0, 5000),
          },
        });
      }
    } catch (e) {
      console.warn('EXA search failed:', e);
    }

    return candidates.slice(0, params.limit || 20);
  },

  // Content extraction for known URLs
  async enrich(candidate: any): Promise<Partial<any>> {
    if (!candidate.source_url) return {};
    
    try {
      const res = await fetch(`${EXA_API}/contents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.EXA_API_KEY}`,
        },
        body: JSON.stringify({
          urls: [candidate.source_url],
          text: true,
          highlights: true,
        }),
      });
      
      if (!res.ok) return {};
      const data = await res.json();
      const content = data.results?.[0]?.text || '';
      
      return {
        raw_text: `${candidate.raw_text || ''}\n\nEnriched: ${content.slice(0, 3000)}`,
        raw_payload: { ...candidate.raw_payload, enriched_content: content.slice(0, 5000) },
      };
    } catch {
      return {};
    }
  },
} as const;

function extractName(title: string, url: string): string {
  // Try to extract person name from LinkedIn URL or title
  const linkedInMatch = url.match(/linkedin\.com\/in\/([^/?]+)/);
  if (linkedInMatch) {
    return linkedInMatch[1].replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }
  
  // From title: "John Smith - Senior Engineer at Databricks | LinkedIn"
  const nameMatch = title.match(/^([^-|]+)(?:\s[-|]\s)/);
  if (nameMatch) return nameMatch[1].trim();
  
  return 'Unknown';
}

function extractLocation(text: string): string | undefined {
  const locationPatterns = [
    /(?:San Francisco|SF Bay Area|Bay Area|New York|NYC|Seattle|Austin|Boston|Chicago|Los Angeles|London|Berlin|Paris|Singapore|Bangalore|Hyderabad|Pune|Mumbai|Delhi|Toronto|Vancouver|Remote|Hybrid)/gi,
  ];
  
  for (const pattern of locationPatterns) {
    const match = text.match(pattern);
    if (match) return match[0];
  }
  return undefined;
}