// =============================================================================
// ARIA LLM Client — Throttled NVIDIA NIM Primary + OpenRouter Fallback
// =============================================================================

import CONFIG from './config.js';

// =============================================================================
// Rate Limiter
// =============================================================================

class RateLimiter {
  private lastCall = 0;
  private queue: Array<() => void> = [];
  private processing = false;
  
  async acquire(): Promise<void> {
    return new Promise(resolve => {
      this.queue.push(resolve);
      this.process();
    });
  }
  
  private async process() {
    if (this.processing || this.queue.length === 0) return;
    
    this.processing = true;
    
    while (this.queue.length > 0) {
      const now = Date.now();
      const timeSinceLastCall = now - this.lastCall;
      const minSpacing = CONFIG.llm.throttle.minSpacingMs;
      
      if (timeSinceLastCall < minSpacing) {
        await new Promise(r => setTimeout(r, minSpacing - timeSinceLastCall));
      }
      
      this.lastCall = Date.now();
      const resolve = this.queue.shift()!;
      resolve();
    }
    
    this.processing = false;
  }
}

const rateLimiter = new RateLimiter();

// =============================================================================
// LLM Call with Retry Logic
// =============================================================================

interface LLMOptions {
  messages: Array<{ role: string; content: string }>;
  responseFormat?: { type: 'json_object' };
  temperature?: number;
  maxTokens?: number;
}

interface LLMResult {
  content: string;
  model: string;
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

async function callProvider(
  provider: 'nvidia' | 'openrouter',
  model: string,
  options: LLMOptions
): Promise<LLMResult> {
  const config = provider === 'nvidia' ? CONFIG.llm.primary : CONFIG.llm.fallback;
  
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: options.messages,
      response_format: options.responseFormat,
      temperature: options.temperature ?? 0.1,
      max_tokens: options.maxTokens ?? 2048,
    }),
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`${provider.toUpperCase()} API ${response.status}: ${error}`);
  }
  
  const data = await response.json();
  return {
    content: data.choices[0]?.message?.content || '',
    model: data.model,
    usage: data.usage,
  };
}

async function llmCallWithRetry(
  options: LLMOptions,
  attempt = 0
): Promise<LLMResult> {
  const maxRetries = CONFIG.llm.throttle.maxRetries;
  const baseDelay = CONFIG.llm.throttle.backoffBaseMs;
  
  // Try primary (NVIDIA NIM) first
  try {
    await rateLimiter.acquire();
    return await callProvider('nvidia', CONFIG.llm.primary.model, options);
  } catch (primaryError) {
    console.warn(`[LLM] NVIDIA NIM failed (attempt ${attempt + 1}):`, (primaryError as Error).message);
    
    // Try fallback (OpenRouter)
    try {
      await rateLimiter.acquire();
      return await callProvider('openrouter', CONFIG.llm.fallback.model, options);
    } catch (fallbackError) {
      console.warn(`[LLM] OpenRouter fallback failed:`, (fallbackError as Error).message);
      
      // Retry with exponential backoff
      if (attempt < maxRetries) {
        const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
        console.log(`[LLM] Retrying in ${Math.round(delay)}ms...`);
        await new Promise(r => setTimeout(r, delay));
        return llmCallWithRetry(options, attempt + 1);
      }
      
      throw new Error(`All LLM providers failed after ${maxRetries} retries`);
    }
  }
}

// =============================================================================
// Embedding Call
// =============================================================================

export async function getEmbedding(text: string): Promise<number[]> {
  const config = CONFIG.llm.embeddings;
  
  const response = await fetch(`${config.baseUrl}/embeddings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      input: text.slice(0, 8000), // Limit input length
    }),
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Embedding API ${response.status}: ${error}`);
  }
  
  const data = await response.json();
  return data.data[0]?.embedding || [];
}

// =============================================================================
// Public API
// =============================================================================

export async function llmReason(
  systemPrompt: string,
  userPrompt: string,
  jsonMode = true
): Promise<any> {
  const result = await llmCallWithRetry({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    responseFormat: jsonMode ? { type: 'json_object' } : undefined,
    temperature: 0.1,
    maxTokens: 2048,
  });
  
  if (jsonMode) {
    try {
      return JSON.parse(result.content);
    } catch {
      // Try to extract JSON from markdown
      const jsonMatch = result.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Failed to parse LLM JSON response');
    }
  }
  
  return result.content;
}

export async function llmEmbed(text: string): Promise<number[]> {
  return getEmbedding(text);
}

export default { llmReason, llmEmbed, getEmbedding };