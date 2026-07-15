// =============================================================================
// ARIA Embeddings — OpenRouter Nemotron 2048-dim + SHA256 disk cache
// =============================================================================

import { createHash } from 'crypto';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import CONFIG from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const CACHE_DIR = resolve(__dirname, '../../.cache/embeddings');
const MAX_BATCH = 100; // API limit

// Ensure cache directory exists
await mkdir(CACHE_DIR, { recursive: true });

function cacheKey(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

function cachePath(key: string): string {
  return resolve(CACHE_DIR, `${key}.json`);
}

async function getCachedEmbedding(key: string): Promise<number[] | null> {
  try {
    const path = cachePath(key);
    const data = await readFile(path, 'utf-8');
    const parsed = JSON.parse(data);
    if (parsed.embedding && Array.isArray(parsed.embedding) && parsed.embedding.length === 2048) {
      return parsed.embedding;
    }
  } catch {
    // Cache miss
  }
  return null;
}

async function setCachedEmbedding(key: string, embedding: number[]): Promise<void> {
  try {
    const path = cachePath(key);
    await writeFile(path, JSON.stringify({ embedding, dim: embedding.length, cachedAt: new Date().toISOString() }));
  } catch (e) {
    console.warn('[EMBEDDINGS] Cache write failed:', e);
  }
}

async function callOpenRouterEmbeddings(texts: string[]): Promise<number[][]> {
  const response = await fetch(`${CONFIG.llm.embeddings.baseUrl}/embeddings`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CONFIG.llm.embeddings.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: CONFIG.llm.embeddings.model,
      input: texts,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenRouter embeddings failed: ${response.status} - ${err}`);
  }

  const data = await response.json();
  if (!data.data || !Array.isArray(data.data)) {
    throw new Error('Invalid embeddings response format');
  }

  return data.data.map((d: any) => d.embedding);
}

export async function getEmbedding(text: string): Promise<number[]> {
  if (!text || !text.trim()) {
    // Return zero vector for empty text
    return new Array(2048).fill(0);
  }

  const key = cacheKey(text);
  const cached = await getCachedEmbedding(key);
  if (cached) return cached;

  const embeddings = await callOpenRouterEmbeddings([text]);
  const embedding = embeddings[0];
  
  if (!embedding || embedding.length !== 2048) {
    throw new Error(`Invalid embedding dimension: ${embedding?.length}`);
  }

  await setCachedEmbedding(key, embedding);
  return embedding;
}

export async function embedBatch(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  
  // Filter empty texts
  const validTexts = texts.map(t => t?.trim() || ' ');
  const keys = validTexts.map(cacheKey);
  
  // Check cache for all
  const results: (number[] | null)[] = [];
  const uncachedIndices: number[] = [];
  const uncachedTexts: string[] = [];
  
  for (let i = 0; i < keys.length; i++) {
    const cached = await getCachedEmbedding(keys[i]);
    if (cached) {
      results[i] = cached;
    } else {
      results[i] = null;
      uncachedIndices.push(i);
      uncachedTexts.push(texts[i]);
    }
  }

  // Batch uncached texts
  if (uncachedTexts.length > 0) {
    // Process in batches of MAX_BATCH
    for (let i = 0; i < uncachedTexts.length; i += MAX_BATCH) {
      const batch = uncachedTexts.slice(i, i + MAX_BATCH);
      const batchIndices = uncachedIndices.slice(i, i + MAX_BATCH);
      const embeddings = await callOpenRouterEmbeddings(batch);
      
      for (let j = 0; j < embeddings.length; j++) {
        const idx = batchIndices[j];
        results[idx] = embeddings[j];
        await setCachedEmbedding(cacheKey(validTexts[idx]), embeddings[j]);
      }
      
      // Throttle between batches
      if (i + MAX_BATCH < uncachedTexts.length) {
        await new Promise(r => setTimeout(r, CONFIG.llm.throttle.minSpacingMs));
      }
    }
  }

  // Fill any remaining nulls with zero vectors
  return results.map(r => r || new Array(2048).fill(0));
}

export async function getJDEmbedding(jdText: string): Promise<number[]> {
  return getEmbedding(jdText);
}

export default { getEmbedding, embedBatch, getJDEmbedding };