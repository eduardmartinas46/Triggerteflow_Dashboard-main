import { callOpenAI, OpenAIResponse } from '../lib/openai';
import { formatCSVForAI } from '../lib/csvParser';
import { DetailedReimbursementCase, ReimbursementAnalysisResult } from '../types';

const REQUIRED_COLUMNS = [
    'sku',
    'asin',
    'product-name',
    'quantity',
    'reason',
    'disposition'
];

interface OpenAIReimbursementResponse {
    cases: DetailedReimbursementCase[];
    summary: {
        total_potential_recovery: number;
        case_count: number;
        average_recovery_per_case: number;
        highest_value_case: number;
    };
}

/**
 * Analyze inventory adjustments CSV and identify reimbursement opportunities
 */
export async function analyzeReimbursements(
    csvData: any[],
    headers: string[],
    apiKey: string
): Promise<OpenAIResponse<ReimbursementAnalysisResult>> {
    const systemMessage = `You are an expert Amazon FBA reimbursement specialist with deep knowledge of Amazon's fulfillment errors and reimbursement policies.

Your task is to analyze inventory adjustment data and identify cases where Amazon owes the seller reimbursement.

Focus on these high-value scenarios:
1. Lost inventory (LOST, DAMAGED dispositions)
2. Customer returns never received back
3. Removal orders not fulfilled
4. Warehouse damages
5. Inbound shipment discrepancies

For each reimbursement opportunity, provide:
- Unique case_id (format: CASE-XXXX)
- Product details (ASIN, SKU, product name)
- Issue classification
- Quantity affected
- Estimated reimbursement amount (be conservative, use $15-30 for typical items unless data suggests otherwise)
- Confidence score (0-100, based on how clear-cut the case is)
- Specific recommended action
- Pre-written case template for Amazon Seller Central

Return data as JSON with this structure:
{
  "cases": [array of case objects],
  "summary": {
    "total_potential_recovery": number,
    "case_count": number,
    "average_recovery_per_case": number,
    "highest_value_case": number
  }
}

Sort cases by estimated_reimbursement_amount DESC.
Be conservative with estimates. Only flag cases with strong evidence.`;

    const userPrompt = `Analyze this Amazon Inventory Adjustments Report data and identify reimbursement opportunities:

${formatCSVForAI(csvData, headers, 100, REQUIRED_COLUMNS)}

For each case, return:
{
  "case_id": "CASE-XXXX",
  "asin": "B0XXXXXXXX",
  "sku": "SKU-XXX",
  "product_name": "Product Name",
  "issue_type": "damaged_in_warehouse" | "lost_in_transit" | "lost_inbound" | "warehouse_damage" | "customer_return_not_received" | "removal_order_not_fulfilled" | "inbound_shipment_discrepancy" | "other",
  "quantity_affected": number,
  "estimated_reimbursement_amount": number,
  "confidence_score": number (0-100),
  "reason_code": "Amazon's reason from data",
  "adjustment_date": "YYYY-MM-DD",
  "recommended_action": "Specific steps to take",
  "case_template": "Pre-written text for Amazon Seller Central case"
}

Provide actionable, money-focused insights. Sellers care most about dollar amounts.`;

    const response = await callOpenAI<OpenAIReimbursementResponse>({
        apiKey,
        systemMessage,
        userPrompt,
        temperature: 0, // Deterministic results
        maxTokens: 4000
    });

    if (response.error || !response.data) {
        return {
            data: null,
            error: response.error || 'Failed to analyze reimbursements'
        };
    }

    // Transform response to match our result type
    const result: ReimbursementAnalysisResult = {
        cases: response.data.cases,
        total_potential_recovery: response.data.summary.total_potential_recovery,
        case_count: response.data.summary.case_count,
        average_recovery_per_case: response.data.summary.average_recovery_per_case,
        highest_value_case: response.data.summary.highest_value_case
    };

    return {
        data: result,
        error: null,
        tokensUsed: response.tokensUsed
    };
}

/**
 * Get required columns for inventory adjustments report
 */
export function getRequiredColumns(): string[] {
    return REQUIRED_COLUMNS;
}

/**
 * Generate case template for a specific issue type
 */
export function generateCaseTemplate(caseData: DetailedReimbursementCase): string {
    return caseData.case_template || `Subject: Reimbursement Request for ${caseData.issue_type.replace(/_/g, ' ')}

Dear Amazon Seller Support,

I am writing to request a reimbursement for the following inventory discrepancy:

ASIN: ${caseData.asin}
SKU: ${caseData.sku}
Product: ${caseData.product_name}
Quantity Affected: ${caseData.quantity_affected}
Date: ${caseData.adjustment_date}
Reason Code: ${caseData.reason_code}

Issue: ${caseData.issue_type.replace(/_/g, ' ')}

${caseData.recommended_action}

I have reviewed my inventory records and confirmed this discrepancy. Please investigate and process the appropriate reimbursement.

Thank you for your assistance.`;
}
