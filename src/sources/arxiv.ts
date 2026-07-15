// =============================================================================
// ARIA Source: arXiv — Academic papers on data engineering/observability
// =============================================================================

import type { SourceAdapter, SourceCandidate, SearchParams } from '../types-v2.js';
import CONFIG from '../config.js';

const ARXIV_API = 'http://export.arxiv.org/api/query';

export const arxivAdapter = {
  name: 'arxiv' as const,

  async search(params: SearchParams): Promise<SourceCandidate[]> {
    if (!CONFIG.sources.arxiv.enabled) return [];

    const config = CONFIG.sources.arxiv.configJson as any;
    const limit = params.limit || 50;
    const keywords = config.keywords || ['observability', 'iceberg', 'flink', 'kafka', 'spark', 'trino', 'druid', 'pinot'];
    
    const query = `all:${keywords.join(' OR ')}`;
    const url = `${ARXIV_API}?search_query=${encodeURIComponent(query)}&start=0&max_results=${limit}&sortBy=submittedDate&sortOrder=descending`;

    try {
      const res = await fetch(url, { headers: { Accept: 'application/atom+xml' } });
      if (!res.ok) throw new Error(`arXiv API ${res.status}`);
      const xml = await res.text();
      return parseArxivXML(xml);
    } catch (e) {
      console.warn('arXiv search failed:', e);
      return [];
    }
  },
} as const;

function parseArxivXML(xml: string): SourceCandidate[] {
  const candidates: SourceCandidate[] = [];
  
  const entryRegex = /<entry>[\s\S]*?<\/entry>/g;
  const entries = xml.match(entryRegex) || [];

  for (const entry of entries) {
    const title = extractTag(entry, 'title');
    const summary = extractTag(entry, 'summary');
    const id = extractTag(entry, 'id');
    const published = extractTag(entry, 'published');
    const authors = extractAuthors(entry);
    const categories = extractCategories(entry);

    if (!title || !authors.length) continue;

    // Use first author as primary candidate
    const primaryAuthor = authors[0];
    
    candidates.push({
      name: primaryAuthor,
      headline: `Author: ${title}`,
      location: undefined,
      source_url: id || '',
      source_type: 'arxiv',
      raw_text: `${title}\n\n${summary}`,
      raw_payload: {
        title,
        summary,
        arxiv_id: id?.split('/').pop(),
        published,
        authors: authors.join(', '),
        categories: categories.join(', '),
        all_authors: authors,
      },
    });
  }

  return candidates;
}

function extractTag(xml: string, tag: string): string | undefined {
  const regex = new RegExp(`<${tag}>([\\s\\S]*?)<\/${tag}>`);
  const match = xml.match(regex);
  return match?.[1]?.trim().replace(/\s+/g, ' ');
}

function extractAuthors(xml: string): string[] {
  const authors: string[] = [];
  const authorRegex = /<author>[\s\S]*?<name>([^<]+)<\/name>[\s\S]*?<\/author>/g;
  let match;
  while ((match = authorRegex.exec(xml)) !== null) {
    authors.push(match[1].trim());
  }
  return authors;
}

function extractCategories(xml: string): string[] {
  const cats: string[] = [];
  const catRegex = /term="([^"]+)"/g;
  let match;
  while ((match = catRegex.exec(xml)) !== null) {
    cats.push(match[1]);
  }
  return cats;
}