import React from 'react';

export type ViewState = 'dashboard' | 'reimbursement' | 'profit' | 'conversion' | 'reports' | 'settings' | 'reset-password';

export interface NavItem {
  id: ViewState;
  label: string;
  icon: React.ReactNode;
}

export interface MetricData {
  title: string;
  value: string;
  trend?: string;
  trendUp?: boolean;
  status?: 'good' | 'warning' | 'danger';
  alertCount?: number;
}

export interface ReportItem {
  id: string;
  title: string;
  date: string;
  preview: string;
  isUnread: boolean;
  type: 'performance' | 'margin' | 'reimbursement' | 'health';
}

export interface AlertItem {
  asin: string;
  productName: string;
  issue: string;
  action: string;
  severity: 'high' | 'medium' | 'low';
}

export interface OptimizationCase {
  originalTitle: string;
  newTitle: string;
  impact: number;
  category: string;
}

export interface ReimbursementCase {
  id: string;
  amount: number;
  status: 'pending' | 'approved' | 'investigating';
  date: string;
}

// ============================================
// REIMBURSEMENT HUNTER TYPES
// ============================================

export type IssueType =
  | 'damaged_in_warehouse'
  | 'lost_in_transit'
  | 'lost_inbound'
  | 'warehouse_damage'
  | 'customer_return_not_received'
  | 'removal_order_not_fulfilled'
  | 'inbound_shipment_discrepancy'
  | 'other';

export interface DetailedReimbursementCase {
  case_id: string;
  asin: string;
  sku: string;
  product_name: string;
  issue_type: IssueType;
  quantity_affected: number;
  estimated_reimbursement_amount: number;
  confidence_score: number;
  reason_code: string;
  adjustment_date: string;
  recommended_action: string;
  case_template: string;
  status?: 'new' | 'submitted' | 'resolved';
}

export interface ReimbursementAnalysisResult {
  cases: DetailedReimbursementCase[];
  total_potential_recovery: number;
  case_count: number;
  average_recovery_per_case: number;
  highest_value_case: number;
}

// ============================================
// PROFIT SENTINEL TYPES
// ============================================

export type AlertType =
  | 'fee_spike'
  | 'negative_margin'
  | 'high_fee_ratio'
  | 'refund_spike'
  | 'pricing_opportunity';

export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface ProfitAlert {
  alert_id: string;
  alert_type: AlertType;
  severity: AlertSeverity;
  asin: string;
  sku: string;
  product_name: string;
  current_margin_percent: number;
  fee_amount: number;
  revenue_amount: number;
  issue_description: string;
  financial_impact: number;
  recommended_action: string;
  comparison_data?: {
    before: number;
    after: number;
    change_percent: number;
  };
}

export interface ProductMargin {
  asin: string;
  sku: string;
  product_name: string;
  units_sold: number;
  revenue: number;
  total_fees: number;
  profit: number;
  margin_percent: number;
  fee_ratio: number;
  status: 'healthy' | 'warning' | 'critical';
}

export interface ProfitAnalysisResult {
  alerts: ProfitAlert[];
  products: ProductMargin[];
  overall_margin: number;
  at_risk_revenue: number;
  monthly_profit_impact: number;
  healthy_products_count: number;
  health_score: number;
}

// ============================================
// CONVERSION SCOUT TYPES
// ============================================

export interface TitleIssue {
  type: string;
  description: string;
}

export interface KeywordImprovement {
  keyword: string;
  action: 'added' | 'removed' | 'repositioned';
}

export interface BestPractice {
  name: string;
  applied: boolean;
}

export interface ListingOptimization {
  asin: string;
  sku: string;
  current_title: string;
  current_title_length: number;
  title_issues: TitleIssue[];
  optimized_title: string;
  optimization_score: number;
  keyword_improvements: KeywordImprovement[];
  predicted_impact: number;
  rationale: string;
  mobile_preview: string;
  best_practices_applied: BestPractice[];

  // New Enhanced Fields
  optimized_bullets: string[];
  backend_keywords: string[];
  ppc_targets: string[];
  negative_keywords: string[];
  urgent_fixes: string[];
}

export interface ConversionAnalysisResult {
  optimizations: ListingOptimization[];
  total_listings: number;
  avg_optimization_score: number;
  high_impact_opportunities: number;
  estimated_revenue_increase: number;
}

// ============================================
// DASHBOARD TYPES
// ============================================

export interface ActionItem {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  category: 'reimbursement' | 'profit' | 'conversion';
  estimatedValue?: number;
  dueDate?: string;
  status: 'pending' | 'in-progress' | 'completed';
  createdAt: Date;
}

export interface WeeklyReport {
  id: string;
  title: string;
  message: string;
  type: 'monitor' | 'optimize' | 'analyze';
  status: 'pending' | 'implemented' | 'dismissed';
  date: string;
  created_at: string;
}

export interface DashboardMetrics {
  total_reimbursement_potential: number;
  margin_health_score: number;
  listings_to_optimize: number;
  total_opportunity_value: number;
  unread_reports: number;
}

// ============================================
// PROCESSING STATE TYPES
// ============================================

export type ProcessingState = 'idle' | 'validating' | 'processing' | 'complete' | 'error';

export interface ProcessingStatus {
  state: ProcessingState;
  progress: number;
  message: string;
  estimatedTimeRemaining?: number;
}

// ============================================
// ERROR TYPES
// ============================================

export interface CSVValidationError {
  type: 'missing_columns' | 'invalid_format' | 'file_too_large' | 'unknown';
  message: string;
  missingColumns?: string[];
  expectedColumns?: string[];
}