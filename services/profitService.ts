import { callOpenAI, OpenAIResponse } from '../lib/openai';
import { formatCSVForAI } from '../lib/csvParser';
import {
    ProfitAlert,
    ProductMargin,
    ProfitAnalysisResult,
    AlertType,
    AlertSeverity
} from '../types';

const REQUIRED_COLUMNS = [
    'sku',
    'product-sales',
    'selling-fees',
    'fba-fees',
    'total'
];

interface OpenAIProfitResponse {
    alerts: ProfitAlert[];
    products: ProductMargin[];
    metrics: {
        overall_margin: number;
        at_risk_revenue: number;
        monthly_profit_impact: number;
        healthy_products_count: number;
        health_score: number;
    };
}

/**
 * Analyze transaction data to identify margin threats and profit leaks
 */
export async function analyzeProfitMargins(
    csvData: any[],
    headers: string[],
    apiKey: string
): Promise<OpenAIResponse<ProfitAnalysisResult>> {
    const systemMessage = `You are an expert Amazon FBA profit analyst with deep knowledge of fee structures, margin optimization, and profitability analysis.

Your task is to analyze transaction data and identify:
1. Fee spikes (sudden increases >15% from baseline)
2. Negative margin products (losing money)
3. High fee ratios (fees >40% of revenue)
4. Refund spike patterns
5. Pricing opportunities (good margins that could increase price)

For each SKU/ASIN, calculate:
- Total revenue
- Total fees (FBA + selling + other)
- Net profit
- Profit margin %
- Fee ratio (fees as % of revenue)

Return data as JSON with this structure:
{
  "alerts": [array of alert objects sorted by financial_impact DESC],
  "products": [array of product margin objects],
  "metrics": {
    "overall_margin": number (average margin %),
    "at_risk_revenue": number (revenue from products with margin <20%),
    "monthly_profit_impact": number (sum of alert financial impacts),
    "healthy_products_count": number (products with margin >30%),
    "health_score": number (0-100, overall profit health)
  }
}

Focus on MONEY FIRST. Show dollar amounts prominently.`;

    const userPrompt = `Analyze this Amazon Date Range Report (Transaction View) data and identify profit threats and opportunities:

${formatCSVForAI(csvData, headers, 100, REQUIRED_COLUMNS)}

For each alert, return:
{
  "alert_id": "unique-id",
  "alert_type": "fee_spike" | "negative_margin" | "high_fee_ratio" | "refund_spike" | "pricing_opportunity",
  "severity": "critical" | "warning" | "info",
  "asin": "B0XXXXXXXX",
  "sku": "SKU-XXX",
  "product_name": "Product Name",
  "current_margin_percent": number,
  "fee_amount": number,
  "revenue_amount": number,
  "issue_description": "Clear description of the problem",
  "financial_impact": number (monthly $ impact),
  "recommended_action": "Specific actionable steps",
  "comparison_data": { "before": number, "after": number, "change_percent": number } (optional, for spikes)
}

For each product, return:
{
  "asin": "B0XXXXXXXX",
  "sku": "SKU-XXX",
  "product_name": "Product Name",
  "units_sold": number,
  "revenue": number,
  "total_fees": number,
  "profit": number,
  "margin_percent": number,
  "fee_ratio": number,
  "status": "healthy" | "warning" | "critical"
}

Provide actionable insights focused on protecting and growing profit.`;

    const response = await callOpenAI<OpenAIProfitResponse>({
        apiKey,
        systemMessage,
        userPrompt,
        temperature: 0, // Deterministic results
        maxTokens: 4000
    });

    if (response.error || !response.data) {
        return {
            data: null,
            error: response.error || 'Failed to analyze profit margins'
        };
    }

    const result: ProfitAnalysisResult = {
        alerts: response.data.alerts,
        products: response.data.products,
        overall_margin: response.data.metrics.overall_margin,
        at_risk_revenue: response.data.metrics.at_risk_revenue,
        monthly_profit_impact: response.data.metrics.monthly_profit_impact,
        healthy_products_count: response.data.metrics.healthy_products_count,
        health_score: response.data.metrics.health_score
    };

    return {
        data: result,
        error: null,
        tokensUsed: response.tokensUsed
    };
}

/**
 * Get required columns for transaction report
 */
export function getRequiredColumns(): string[] {
    return REQUIRED_COLUMNS;
}

/**
 * Calculate margin health score from products
 */
export function calculateHealthScore(products: ProductMargin[]): number {
    if (products.length === 0) return 0;

    const healthyCount = products.filter(p => p.margin_percent > 30).length;
    const warningCount = products.filter(p => p.margin_percent >= 20 && p.margin_percent <= 30).length;
    const criticalCount = products.filter(p => p.margin_percent < 20).length;

    // Weight: healthy=100, warning=60, critical=0
    const score = (healthyCount * 100 + warningCount * 60) / products.length;

    return Math.round(score);
}
