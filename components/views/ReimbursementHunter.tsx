import React, { useState, useCallback } from 'react';
import { ArrowRight, CheckCircle2, Clock, FileText, Download, Filter, DollarSign } from 'lucide-react';
import FileUpload from '../FileUpload';
import ProcessingState from '../shared/ProcessingState';
import CopyButton from '../shared/CopyButton';
import { DetailedReimbursementCase } from '../../types';
import { useToolData } from '../../contexts/ToolDataContext';
import { useSettings } from '../../contexts/SettingsContext';
import { validateAndParseCSV } from '../../lib/csvParser';
import { analyzeReimbursements, getRequiredColumns } from '../../services/reimbursementService';

const ReimbursementHunter: React.FC = () => {
    const {
        reimbursementData,
        setReimbursementData,
        setReimbursementLoading,
        setReimbursementError
    } = useToolData();
    const { settings } = useSettings();

    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [filterIssueType, setFilterIssueType] = useState<string>('all');
    const [sortBy, setSortBy] = useState<'amount' | 'confidence' | 'date'>('amount');
    const [expandedCase, setExpandedCase] = useState<string | null>(null);

    const handleFileSelect = useCallback(async (file: File) => {
        setReimbursementLoading(true, 'Validating CSV file...', 10);

        try {
            // Parse and validate CSV
            const parseResult = await validateAndParseCSV(file, {
                requiredColumns: getRequiredColumns(),
                sampleSize: 100
            });

            if (parseResult.error) {
                setReimbursementError(parseResult.error);
                return;
            }

            setReimbursementLoading(true, `Analyzing ${parseResult.rowCount} inventory adjustments...`, 30);

            // Call OpenAI for analysis
            const analysisResult = await analyzeReimbursements(
                parseResult.data,
                parseResult.headers,
                settings.openaiApiKey
            );

            if (analysisResult.error || !analysisResult.data) {
                setReimbursementError(analysisResult.error || 'Failed to analyze reimbursements');
                return;
            }

            setReimbursementLoading(true, 'Processing results...', 90);

            // Save results
            setReimbursementData(analysisResult.data);

        } catch (error: any) {
            setReimbursementError(error.message || 'An unexpected error occurred');
        }
    }, [setReimbursementData, setReimbursementLoading, setReimbursementError]);

    // Filter and sort cases
    const filteredCases = reimbursementData.data?.cases.filter(case_ => {
        if (filterStatus !== 'all' && case_.status !== filterStatus) return false;
        if (filterIssueType !== 'all' && case_.issue_type !== filterIssueType) return false;
        return true;
    }).sort((a, b) => {
        if (sortBy === 'amount') return b.estimated_reimbursement_amount - a.estimated_reimbursement_amount;
        if (sortBy === 'confidence') return b.confidence_score - a.confidence_score;
        if (sortBy === 'date') return new Date(b.adjustment_date).getTime() - new Date(a.adjustment_date).getTime();
        return 0;
    }) || [];

    const exportToCSV = () => {
        if (!reimbursementData.data?.cases) return;

        const headers = ['Case ID', 'ASIN', 'SKU', 'Product Name', 'Issue Type', 'Quantity', 'Amount', 'Confidence', 'Date', 'Action'];
        const rows = reimbursementData.data.cases.map(c => [
            c.case_id,
            c.asin,
            c.sku,
            c.product_name,
            c.issue_type,
            c.quantity_affected,
            c.estimated_reimbursement_amount,
            c.confidence_score,
            c.adjustment_date,
            c.recommended_action
        ]);

        const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reimbursement-cases-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
    };

    return (
        <div className="space-y-8 animate-fade-in max-w-7xl mx-auto">
            <div className="text-center md:text-left">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Recover Lost Inventory Funds</h2>
                <p className="text-gray-500 dark:text-gray-400 max-w-2xl">
                    Upload your Inventory Adjustments Report to automatically identify and claim missed reimbursements from Amazon.
                </p>
            </div>

            {/* Hero Upload Section */}
            {!reimbursementData.data && reimbursementData.processingState === 'idle' && (
                <div className="bg-white dark:bg-brand-secondary rounded-3xl p-8 shadow-sm border border-gray-100 dark:border-gray-800">
                    <div className="grid md:grid-cols-2 gap-8 items-center">
                        <div className="order-2 md:order-1 space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="flex flex-col items-center">
                                    <div className="w-8 h-8 rounded-full bg-brand-blue text-white flex items-center justify-center font-bold text-sm">1</div>
                                    <div className="h-10 w-0.5 bg-gray-200 dark:bg-gray-700 my-1"></div>
                                </div>
                                <div>
                                    <h4 className="font-semibold text-gray-900 dark:text-white">Upload Report</h4>
                                    <p className="text-sm text-gray-500">Drag & drop your CSV file</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="flex flex-col items-center">
                                    <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 flex items-center justify-center font-bold text-sm">2</div>
                                    <div className="h-10 w-0.5 bg-gray-200 dark:bg-gray-700 my-1"></div>
                                </div>
                                <div>
                                    <h4 className="font-semibold text-gray-400">AI Analysis</h4>
                                    <p className="text-sm text-gray-500">We scan for 14 types of discrepancies</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 flex items-center justify-center font-bold text-sm">3</div>
                                <div>
                                    <h4 className="font-semibold text-gray-400">Generate Cases</h4>
                                    <p className="text-sm text-gray-500">Get copy-paste templates</p>
                                </div>
                            </div>
                        </div>

                        <div className="order-1 md:order-2">
                            <FileUpload
                                label="Drop your Inventory Adjustments Report (.csv)"
                                onFileSelect={handleFileSelect}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Processing State */}
            {reimbursementData.isLoading && (
                <ProcessingState
                    state={reimbursementData.processingState}
                    message={reimbursementData.processingMessage}
                    progress={reimbursementData.progress}
                />
            )}

            {/* Error State */}
            {reimbursementData.error && (
                <ProcessingState
                    state="error"
                    message="Analysis failed"
                    error={reimbursementData.error}
                    onRetry={() => setReimbursementError(null)}
                />
            )}

            {/* Results Section */}
            {reimbursementData.data && (
                <>
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-6 text-white">
                            <div className="flex items-center gap-2 mb-2">
                                <DollarSign size={20} />
                                <p className="text-sm font-medium opacity-90">Total Recovery</p>
                            </div>
                            <h3 className="text-3xl font-bold">${reimbursementData.data.total_potential_recovery.toFixed(2)}</h3>
                        </div>

                        <div className="bg-white dark:bg-brand-secondary rounded-2xl p-6 border border-gray-100 dark:border-gray-800">
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Cases Found</p>
                            <h3 className="text-3xl font-bold text-gray-900 dark:text-white">{reimbursementData.data.case_count}</h3>
                        </div>

                        <div className="bg-white dark:bg-brand-secondary rounded-2xl p-6 border border-gray-100 dark:border-gray-800">
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Avg per Case</p>
                            <h3 className="text-3xl font-bold text-gray-900 dark:text-white">${reimbursementData.data.average_recovery_per_case.toFixed(2)}</h3>
                        </div>

                        <div className="bg-white dark:bg-brand-secondary rounded-2xl p-6 border border-gray-100 dark:border-gray-800">
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Highest Case</p>
                            <h3 className="text-3xl font-bold text-gray-900 dark:text-white">${reimbursementData.data.highest_value_case.toFixed(2)}</h3>
                        </div>
                    </div>

                    {/* Filters and Actions */}
                    <div className="flex flex-wrap gap-4 items-center justify-between">
                        <div className="flex flex-wrap gap-3">
                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="px-4 py-2 bg-white dark:bg-brand-secondary border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-brand-blue"
                            >
                                <option value="all">All Status</option>
                                <option value="new">New</option>
                                <option value="submitted">Submitted</option>
                                <option value="resolved">Resolved</option>
                            </select>

                            <select
                                value={filterIssueType}
                                onChange={(e) => setFilterIssueType(e.target.value)}
                                className="px-4 py-2 bg-white dark:bg-brand-secondary border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-brand-blue"
                            >
                                <option value="all">All Issues</option>
                                <option value="damaged_in_warehouse">Damaged in Warehouse</option>
                                <option value="lost_in_transit">Lost in Transit</option>
                                <option value="lost_inbound">Lost Inbound</option>
                                <option value="warehouse_damage">Warehouse Damage</option>
                                <option value="customer_return_not_received">Return Not Received</option>
                            </select>

                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as any)}
                                className="px-4 py-2 bg-white dark:bg-brand-secondary border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-brand-blue"
                            >
                                <option value="amount">Sort by Amount</option>
                                <option value="confidence">Sort by Confidence</option>
                                <option value="date">Sort by Date</option>
                            </select>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setReimbursementData(null)}
                                className="px-4 py-2 bg-white dark:bg-brand-secondary hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 rounded-lg font-medium transition-colors"
                            >
                                Analyze New File
                            </button>
                            <button
                                onClick={exportToCSV}
                                className="flex items-center gap-2 px-4 py-2 bg-brand-blue hover:bg-brand-dark text-white rounded-lg font-medium transition-colors"
                            >
                                <Download size={16} />
                                Export CSV
                            </button>
                        </div>
                    </div>

                    {/* Case Cards */}
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Reimbursement Cases ({filteredCases.length})</h3>

                        {filteredCases.map((case_) => (
                            <div
                                key={case_.case_id}
                                className="bg-white dark:bg-brand-secondary rounded-xl border border-gray-100 dark:border-gray-800 overflow-hidden hover:shadow-lg transition-shadow"
                            >
                                <div className="p-6">
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className="text-xs font-mono text-gray-400">{case_.case_id}</span>
                                                <span className={`px-2 py-1 rounded text-xs font-medium ${case_.confidence_score >= 80 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                                                    case_.confidence_score >= 60 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                                        'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                                                    }`}>
                                                    {case_.confidence_score}% Confidence
                                                </span>
                                            </div>

                                            <h4 className="font-bold text-gray-900 dark:text-white mb-1">{case_.product_name}</h4>
                                            <p className="text-sm text-gray-500 mb-2">ASIN: {case_.asin} • SKU: {case_.sku}</p>
                                            <p className="text-sm text-gray-600 dark:text-gray-300">
                                                <span className="font-medium">Issue:</span> {case_.issue_type.replace(/_/g, ' ')}
                                            </p>
                                        </div>

                                        <div className="flex flex-col items-end gap-2">
                                            <div className="text-right">
                                                <p className="text-sm text-gray-500">Estimated Recovery</p>
                                                <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                                                    ${case_.estimated_reimbursement_amount.toFixed(2)}
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => setExpandedCase(expandedCase === case_.case_id ? null : case_.case_id)}
                                                className="px-4 py-2 bg-brand-blue hover:bg-brand-dark text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                                            >
                                                {expandedCase === case_.case_id ? 'Hide Details' : 'View Details'}
                                                <ArrowRight size={14} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Expanded Details */}
                                    {expandedCase === case_.case_id && (
                                        <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-800 space-y-4">
                                            <div className="grid md:grid-cols-2 gap-4">
                                                <div>
                                                    <p className="text-sm font-medium text-gray-500 mb-1">Quantity Affected</p>
                                                    <p className="text-gray-900 dark:text-white">{case_.quantity_affected} units</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-gray-500 mb-1">Adjustment Date</p>
                                                    <p className="text-gray-900 dark:text-white">{case_.adjustment_date}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-gray-500 mb-1">Reason Code</p>
                                                    <p className="text-gray-900 dark:text-white">{case_.reason_code}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-gray-500 mb-1">Recommended Action</p>
                                                    <p className="text-gray-900 dark:text-white">{case_.recommended_action}</p>
                                                </div>
                                            </div>

                                            <div>
                                                <p className="text-sm font-medium text-gray-500 mb-2">Case Template (Copy & Paste to Seller Central)</p>
                                                <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 relative">
                                                    <pre className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-mono">
                                                        {case_.case_template}
                                                    </pre>
                                                    <div className="mt-3">
                                                        <CopyButton text={case_.case_template} label="Copy Template" />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

export default ReimbursementHunter;