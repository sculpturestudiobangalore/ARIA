// =============================================================================
// ARIA Source: Proxycurl — Real LinkedIn enrichment (disabled until key added)
// =============================================================================

import type { SourceAdapter, SourceCandidate, SearchParams } from '../types-v2.js';
import CONFIG from '../config.js';

const PROXYCURL_API = 'https://nubela.co/proxycurl/api';

export const proxycurlAdapter = {
  name: 'proxycurl' as const,
  enabled: false,

  async search(params: SearchParams): Promise<any[]> {
    if (!CONFIG.sources.proxycurl.enabled) return [];
    
    const limit = params.limit || 20;
    const candidates: any[] = [];

    try {
      // Proxycurl doesn't have search - it enriches known URLs
      // This adapter would be used in enrichment phase, not harvest
      return [];
    } catch (e) {
      console.warn('Proxycurl search failed:', e);
      return [];
    }
  },

  async enrich(candidate: any): Promise<Partial<any>> {
    if (!CONFIG.sources.proxycurl.enabled || !candidate.source_url) return {};
    
    try {
      const url = candidate.source_url;
      const linkedInMatch = url.match(/linkedin\.com\/in\/([^/?]+)/);
      if (!linkedInMatch) return {};

      const profileUrl = `https://linkedin.com/in/${linkedInMatch[1]}`;
      
      const res = await fetch(`${PROXYCURL_API}/v2/linkedin?url=${encodeURIComponent(profileUrl)}`, {
        headers: {
          'Authorization': `Bearer ${process.env.PROXYCURL_API_KEY}`,
        },
      });

      if (!res.ok) return {};
      const data = await res.json();

      return {
        raw_text: `${candidate.raw_text || ''}\n\nProxycurl: ${JSON.stringify(data).slice(0, 2000)}`,
        raw_payload: { 
          ...candidate.raw_payload, 
          proxycurl: data,
          experiences: data.experiences,
          education: data.education,
          skills: data.skills,
        },
        // Enriched fields
        headline: data.headline || candidate.headline,
        location: data.city || data.country || candidate.location,
      };
    } catch (e) {
      console.warn('Proxycurl enrich failed:', e);
      return {};
    }
  },
} as const;