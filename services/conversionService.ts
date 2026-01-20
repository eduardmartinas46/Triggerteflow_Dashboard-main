import { callOpenAI, OpenAIResponse } from '../lib/openai';
import { formatCSVForAI } from '../lib/csvParser';
import {
    ListingOptimization,
    ConversionAnalysisResult,
    TitleIssue,
    KeywordImprovement,
    BestPractice
} from '../types';

const REQUIRED_COLUMNS = [
    'item-name',
    'seller-sku',
    'asin',
    'listing-id'
];

interface OpenAIConversionResponse {
    optimizations: ListingOptimization[];
    summary: {
        total_listings: number;
        avg_optimization_score: number;
        high_impact_opportunities: number;
        estimated_revenue_increase: number;
    };
}

/**
 * Analyze active listings and provide AI-powered optimization recommendations
 */
export async function analyzeListingOptimizations(
    csvData: any[],
    headers: string[],
    apiKey: string
): Promise<OpenAIResponse<ConversionAnalysisResult>> {
    const systemMessage = `You are an expert Amazon listing optimization specialist with deep knowledge of:
- A9 algorithm and Amazon SEO
- Conversion rate optimization
- Amazon's title requirements and best practices
- Mobile-first optimization
- Keyword research and placement

Your task is to analyze active listings and provide deep, comprehensive optimization recommendations.

Optimization Principles:
1. Front-load important keywords (first 80 characters crucial for mobile)
2. Use power words (Premium, Professional, Pack)
3. Stay under 200 characters for titles
4. Bullet points should be benefit-driven, not just feature lists
5. Backend keywords should catch misspellings and long-tail variations
6. PPC targets should cover high-intent search terms

Return data as JSON with this structure:
{
  "optimizations": [
    {
      "asin": "B0XXXXXXXX",
      "sku": "SKU-XXX",
      "current_title": "Current title...",
      "current_title_length": 123,
      "title_issues": [{ "type": "issue_type", "description": "desc" }],
      "optimized_title": "Rewritten title...",
      "optimization_score": 85,
      "keyword_improvements": [{ "keyword": "wifi", "action": "added" }],
      "predicted_impact": 15.5,
      "rationale": "Explanation...",
      "mobile_preview": "First 80 chars...",
      "best_practices_applied": [{ "name": "Front-loaded keywords", "applied": true }],
      
      "optimized_bullets": [
        "• Benefit 1...",
        "• Benefit 2...",
        "• Benefit 3...",
        "• Benefit 4...",
        "• Benefit 5..."
      ],
      "backend_keywords": ["keyword 1", "keyword 2", ...],
      "ppc_targets": ["target 1", "target 2", ...],
      "negative_keywords": ["negative 1", "negative 2", ...],
      "urgent_fixes": [
        "Update title to front-load primary keywords",
        "Add missing high-volume keywords in bullets"
      ]
    }
  ],
  "summary": {
    "total_listings": 1,
    "avg_optimization_score": 85,
    "high_impact_opportunities": 1,
    "estimated_revenue_increase": 500
  }
}

Focus on CONVERSION LIFT and REVENUE IMPACT.`;

    const userPrompt = `Analyze this Amazon Active Listing and provide comprehensive optimization recommendations:

${formatCSVForAI(csvData, headers, 1, REQUIRED_COLUMNS)}

Provide actionable, conversion-focused recommendations including Title, Bullets, Keywords, and PPC strategy.`;

    const response = await callOpenAI<OpenAIConversionResponse>({
        apiKey,
        systemMessage,
        userPrompt,
        temperature: 0.2, // Low creativity for consistency
        maxTokens: 4000
    });

    if (response.error || !response.data) {
        return {
            data: null,
            error: response.error || 'Failed to analyze listings'
        };
    }

    const result: ConversionAnalysisResult = {
        optimizations: response.data.optimizations,
        total_listings: response.data.summary.total_listings,
        avg_optimization_score: response.data.summary.avg_optimization_score,
        high_impact_opportunities: response.data.summary.high_impact_opportunities,
        estimated_revenue_increase: response.data.summary.estimated_revenue_increase
    };

    return {
        data: result,
        error: null,
        tokensUsed: response.tokensUsed
    };
}

/**
 * Get required columns for active listings report
 */
export function getRequiredColumns(): string[] {
    return REQUIRED_COLUMNS;
}

/**
 * Get mobile preview of title (first 80 characters)
 */
export function getMobilePreview(title: string): string {
    return title.substring(0, 80) + (title.length > 80 ? '...' : '');
}

/**
 * Validate title against Amazon requirements
 */
export function validateTitle(title: string): TitleIssue[] {
    const issues: TitleIssue[] = [];

    if (title.length > 200) {
        issues.push({
            type: 'too_long',
            description: `Title is ${title.length} characters (max 200)`
        });
    }

    if (title.length < 60) {
        issues.push({
            type: 'too_short',
            description: 'Title may be missing important keywords'
        });
    }

    // Check for banned words
    const bannedWords = ['best', '#1', 'guarantee', 'free shipping', 'sale'];
    const lowerTitle = title.toLowerCase();
    bannedWords.forEach(word => {
        if (lowerTitle.includes(word)) {
            issues.push({
                type: 'banned_words',
                description: `Contains banned word: "${word}"`
            });
        }
    });

    return issues;
}
