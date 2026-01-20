/// <reference types="vite/client" />

import OpenAI from 'openai';

export interface OpenAICallOptions {
    apiKey: string; // User-provided API key
    systemMessage: string;
    userPrompt: string;
    temperature?: number;
    maxTokens?: number;
    model?: string;
}

export interface OpenAIResponse<T> {
    data: T | null;
    error: string | null;
    tokensUsed?: number;
}

/**
 * simple string hash function for cache keys
 */
export async function hashString(str: string): Promise<string> {
    const msgBuffer = new TextEncoder().encode(str);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Make a call to OpenAI API with caching, retry logic and error handling
 */
export async function callOpenAI<T>(
    options: OpenAICallOptions,
    retries = 3,
    forceRefresh = false
): Promise<OpenAIResponse<T>> {
    const {
        apiKey,
        systemMessage,
        userPrompt,
        temperature = 0.3,
        maxTokens = 4000,
        model = 'gpt-4-turbo'
    } = options;

    // Validate API key
    if (!apiKey || apiKey.trim().length === 0) {
        return {
            data: null,
            error: 'OpenAI API key is required. Please configure it in Settings.'
        };
    }

    // Initialize OpenAI client with user's key
    const openai = new OpenAI({
        apiKey: apiKey,
        dangerouslyAllowBrowser: true
    });

    // Generate cache key
    const cacheKey = `ai-cache-${await hashString(systemMessage + userPrompt + model + temperature)}`;

    // Check cache
    if (!forceRefresh) {
        try {
            const cached = localStorage.getItem(cacheKey);
            if (cached) {
                const parsedCache = JSON.parse(cached);
                // Optional: Check expiry here if needed in future
                console.log('Returning cached AI response');
                return {
                    data: parsedCache.data,
                    error: null,
                    tokensUsed: 0 // Cached response uses 0 new tokens
                };
            }
        } catch (e) {
            console.warn('Failed to read from cache', e);
        }
    }

    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            const completion = await openai.chat.completions.create({
                model,
                messages: [
                    { role: 'system', content: systemMessage },
                    { role: 'user', content: userPrompt }
                ],
                temperature,
                max_tokens: maxTokens,
                response_format: { type: 'json_object' }
            });

            const content = completion.choices[0]?.message?.content;
            if (!content) {
                throw new Error('No response content from OpenAI');
            }

            // Parse JSON response
            const data = JSON.parse(content) as T;

            // Save to cache
            try {
                localStorage.setItem(cacheKey, JSON.stringify({
                    data,
                    timestamp: Date.now()
                }));
            } catch (e) {
                console.warn('Failed to save to cache (likely quota exceeded)', e);
            }

            return {
                data,
                error: null,
                tokensUsed: completion.usage?.total_tokens
            };
        } catch (error: any) {
            console.error(`OpenAI API call attempt ${attempt} failed:`, error);

            // If this is the last retry, return error
            if (attempt === retries) {
                return {
                    data: null,
                    error: error.message || 'Failed to get response from OpenAI'
                };
            }

            // Wait before retrying (exponential backoff)
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
    }

    return {
        data: null,
        error: 'Max retries exceeded'
    };
}

/**
 * Estimate cost of API call based on tokens
 */
export function estimateCost(tokens: number, model: string = 'gpt-4-turbo'): number {
    // GPT-4 Turbo pricing (approximate)
    const inputCostPer1k = 0.01; // $0.01 per 1K input tokens
    const outputCostPer1k = 0.03; // $0.03 per 1K output tokens

    // Rough estimate: 70% input, 30% output
    const inputTokens = tokens * 0.7;
    const outputTokens = tokens * 0.3;

    return (inputTokens / 1000 * inputCostPer1k) + (outputTokens / 1000 * outputCostPer1k);
}
