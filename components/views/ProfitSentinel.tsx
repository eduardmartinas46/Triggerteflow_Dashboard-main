import React, { useState, useCallback } from 'react';
import { ShieldAlert, TrendingDown, Check, AlertTriangle, Calculator, Download, Filter } from 'lucide-react';
import FileUpload from '../FileUpload';
import ProcessingState from '../shared/ProcessingState';
import { ProfitAlert, ProductMargin } from '../../types';
import { useToolData } from '../../contexts/ToolDataContext';
import { useSettings } from '../../contexts/SettingsContext';
import { validateAndParseCSV } from '../../lib/csvParser';
import { analyzeProfitMargins, getRequiredColumns } from '../../services/profitService';

const ProfitSentinel: React.FC = () => {
    const {
        profitData,
        setProfitData,
        setProfitLoading,
        setProfitError
    } = useToolData();
    const { settings } = useSettings();

    const [calcPrice, setCalcPrice] = useState('24.99');
    const [calcCost, setCalcCost] = useState('8.50');
    const [calcFees, setCalcFees] = useState('9.20');
    const [activeTab, setActiveTab] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
    const [sortBy, setSortBy] = useState<'impact' | 'margin' | 'revenue'>('impact');

    const margin = parseFloat(calcPrice) - parseFloat(calcCost) - parseFloat(calcFees);
    const priceValue = parseFloat(calcPrice);
    const marginPercent = priceValue > 0 ? (margin / priceValue) * 100 : 0;

    const handleFileSelect = useCallback(async (file: File) => {
        setProfitLoading(true, 'Validating CSV file...', 10);

        try {
            const parseResult = await validateAndParseCSV(file, {
                requiredColumns: getRequiredColumns(),
                sampleSize: 100
            });

            if (parseResult.error) {
                setProfitError(parseResult.error);
                return;
            }

            setProfitLoading(true, `Analyzing ${parseResult.rowCount} transactions...`, 30);

            const analysisResult = await analyzeProfitMargins(
                parseResult.data,
                parseResult.headers,
                settings.openaiApiKey
            );

            if (analysisResult.error || !analysisResult.data) {
                setProfitError(analysisResult.error || 'Failed to analyze profit margins');
                return;
            }

            setProfitLoading(true, 'Processing results...', 90);
            setProfitData(analysisResult.data);

        } catch (error: any) {
            setProfitError(error.message || 'An unexpected error occurred');
        }
    }, [setProfitData, setProfitLoading, setProfitError]);

    const filteredAlerts = profitData.data?.alerts.filter(alert => {
        if (activeTab === 'all') return true;
        return alert.severity === activeTab;
    }).sort((a, b) => {
        if (sortBy === 'impact') return b.financial_impact - a.financial_impact;
        if (sortBy === 'margin') return a.current_margin_percent - b.current_margin_percent;
        if (sortBy === 'revenue') return b.revenue_amount - a.revenue_amount;
        return 0;
    }) || [];

    const sortedProducts = profitData.data?.products.sort((a, b) => {
        if (sortBy === 'margin') return a.margin_percent - b.margin_percent;
        if (sortBy === 'revenue') return b.revenue - a.revenue;
        return b.profit - a.profit;
    }) || [];

    return (
        <div className="space-y-8 animate-fade-in max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Protect Your Margins</h2>
                    <p className="text-gray-500 dark:text-gray-400">Monitor profitability at the SKU level and catch fee errors early.</p>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                {/* Upload Column */}
                <div className="lg:col-span-2 space-y-6">
                    {!profitData.data && profitData.processingState === 'idle' && (
                        <div className="bg-white dark:bg-brand-secondary rounded-2xl p-6 border border-gray-100 dark:border-gray-800">
                            <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-4">Batch Analysis</h3>
                            <FileUpload
                                label="Upload Date Range Report (Transaction View)"
                                onFileSelect={handleFileSelect}
                            />
                        </div>
                    )}

                    {/* Processing State */}
                    {profitData.isLoading && (
                        <ProcessingState
                            state={profitData.processingState}
                            message={profitData.processingMessage}
                            progress={profitData.progress}
                        />
                    )}

                    {/* Error State */}
                    {profitData.error && (
                        <ProcessingState
                            state="error"
                            message="Analysis failed"
                            error={profitData.error}
                            onRetry={() => setProfitError(null)}
                        />
                    )}

                    {/* Results */}
                    {profitData.data && (
                        <>
                            <div className="flex justify-end mb-2">
                                <button
                                    onClick={() => setProfitData(null)}
                                    className="px-4 py-2 bg-white dark:bg-brand-secondary hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 rounded-lg font-medium transition-colors text-sm"
                                >
                                    Analyze Different File
                                </button>
                            </div>

                            {/* Metrics Cards */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-white dark:bg-brand-secondary rounded-xl p-4 border border-gray-100 dark:border-gray-800">
                                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Overall Margin</p>
                                    <h3 className={`text-2xl font-bold ${profitData.data.overall_margin > 30 ? 'text-green-500' :
                                        profitData.data.overall_margin > 20 ? 'text-yellow-500' : 'text-red-500'
                                        }`}>{profitData.data.overall_margin.toFixed(1)}%</h3>
                                </div>

                                <div className="bg-white dark:bg-brand-secondary rounded-xl p-4 border border-gray-100 dark:border-gray-800">
                                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Health Score</p>
                                    <h3 className={`text-2xl font-bold ${profitData.data.health_score > 80 ? 'text-green-500' :
                                        profitData.data.health_score > 60 ? 'text-yellow-500' : 'text-red-500'
                                        }`}>{profitData.data.health_score}/100</h3>
                                </div>

                                <div className="bg-white dark:bg-brand-secondary rounded-xl p-4 border border-gray-100 dark:border-gray-800">
                                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">At Risk</p>
                                    <h3 className="text-2xl font-bold text-orange-500">${profitData.data.at_risk_revenue.toFixed(0)}</h3>
                                </div>

                                <div className="bg-white dark:bg-brand-secondary rounded-xl p-4 border border-gray-100 dark:border-gray-800">
                                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Monthly Impact</p>
                                    <h3 className="text-2xl font-bold text-red-500">${profitData.data.monthly_profit_impact.toFixed(0)}</h3>
                                </div>
                            </div>

                            {/* Alert Tabs */}
                            <div className="bg-white dark:bg-brand-secondary rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
                                <div className="border-b border-gray-100 dark:border-gray-800">
                                    <div className="flex gap-1 p-2">
                                        {(['all', 'critical', 'warning', 'info'] as const).map(tab => (
                                            <button
                                                key={tab}
                                                onClick={() => setActiveTab(tab)}
                                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab
                                                    ? 'bg-brand-blue text-white'
                                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                                                    }`}
                                            >
                                                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                                                {tab !== 'all' && (
                                                    <span className="ml-2 px-2 py-0.5 rounded-full bg-white/20 text-xs">
                                                        {profitData.data.alerts.filter(a => a.severity === tab).length}
                                                    </span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-4 space-y-3 max-h-[600px] overflow-y-auto">
                                    {filteredAlerts.length === 0 ? (
                                        <div className="text-center py-8 text-gray-500">
                                            No {activeTab !== 'all' ? activeTab : ''} alerts found
                                        </div>
                                    ) : (
                                        filteredAlerts.map((alert, idx) => (
                                            <div
                                                key={idx}
                                                className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:shadow-md transition-shadow"
                                            >
                                                <div className="flex items-start gap-4">
                                                    <div className={`mt-1 p-2 rounded-lg ${alert.severity === 'critical' ? 'bg-red-100 text-red-600 dark:bg-red-900/30' :
                                                        alert.severity === 'warning' ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30' :
                                                            'bg-green-100 text-green-600 dark:bg-green-900/30'
                                                        }`}>
                                                        {alert.severity === 'critical' ? <ShieldAlert size={20} /> :
                                                            alert.severity === 'warning' ? <AlertTriangle size={20} /> : <Check size={20} />}
                                                    </div>
                                                    <div className="flex-1">
                                                        <h4 className="font-bold text-gray-900 dark:text-white">{alert.product_name}</h4>
                                                        <p className="text-sm text-gray-500 font-mono mb-1">{alert.asin}</p>
                                                        <p className={`text-sm font-medium mb-2 ${alert.severity === 'critical' ? 'text-red-500' :
                                                            alert.severity === 'warning' ? 'text-orange-500' : 'text-green-500'
                                                            }`}>{alert.issue_description}</p>
                                                        <div className="flex gap-4 text-xs text-gray-600 dark:text-gray-400">
                                                            <span>Margin: {alert.current_margin_percent.toFixed(1)}%</span>
                                                            <span>Revenue: ${alert.revenue_amount.toFixed(0)}</span>
                                                            <span>Impact: ${alert.financial_impact.toFixed(0)}/mo</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-end gap-2">
                                                    <button className="px-4 py-2 text-sm font-medium bg-brand-blue hover:bg-brand-dark text-white rounded-lg transition-colors w-full md:w-auto">
                                                        {alert.recommended_action}
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Product Margin Table */}
                            <div className="bg-white dark:bg-brand-secondary rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
                                <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center">
                                    <h3 className="font-semibold text-lg text-gray-900 dark:text-white">Product Margins</h3>
                                    <select
                                        value={sortBy}
                                        onChange={(e) => setSortBy(e.target.value as any)}
                                        className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm"
                                    >
                                        <option value="impact">Sort by Profit</option>
                                        <option value="margin">Sort by Margin %</option>
                                        <option value="revenue">Sort by Revenue</option>
                                    </select>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-50 dark:bg-gray-800/50">
                                            <tr>
                                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Units</th>
                                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Revenue</th>
                                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Fees</th>
                                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Profit</th>
                                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Margin</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                            {sortedProducts.slice(0, 20).map((product, idx) => (
                                                <tr
                                                    key={idx}
                                                    className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 ${product.status === 'critical' ? 'bg-red-50/50 dark:bg-red-900/10' :
                                                        product.status === 'warning' ? 'bg-yellow-50/50 dark:bg-yellow-900/10' :
                                                            'bg-green-50/50 dark:bg-green-900/10'
                                                        }`}
                                                >
                                                    <td className="px-4 py-3">
                                                        <div className="font-medium text-gray-900 dark:text-white">{product.product_name}</div>
                                                        <div className="text-xs text-gray-500">{product.asin}</div>
                                                    </td>
                                                    <td className="px-4 py-3 text-right text-gray-900 dark:text-white">{product.units_sold}</td>
                                                    <td className="px-4 py-3 text-right text-gray-900 dark:text-white">${product.revenue.toFixed(0)}</td>
                                                    <td className="px-4 py-3 text-right text-gray-900 dark:text-white">${product.total_fees.toFixed(0)}</td>
                                                    <td className="px-4 py-3 text-right font-medium text-gray-900 dark:text-white">${product.profit.toFixed(0)}</td>
                                                    <td className="px-4 py-3 text-right">
                                                        <span className={`font-bold ${product.margin_percent > 30 ? 'text-green-500' :
                                                            product.margin_percent > 20 ? 'text-yellow-500' : 'text-red-500'
                                                            }`}>
                                                            {product.margin_percent.toFixed(1)}%
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Calculator Column */}
                <div className="bg-white dark:bg-brand-secondary rounded-2xl border border-gray-100 dark:border-gray-800 p-6 h-fit sticky top-6">
                    <div className="flex items-center gap-2 mb-6 text-brand-blue">
                        <Calculator size={24} />
                        <h3 className="font-bold text-lg text-gray-900 dark:text-white">Quick Margin Check</h3>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Sale Price ($)</label>
                            <input
                                type="number"
                                value={calcPrice}
                                onChange={(e) => setCalcPrice(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:border-brand-blue transition-colors"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">COGS ($)</label>
                            <input
                                type="number"
                                value={calcCost}
                                onChange={(e) => setCalcCost(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:border-brand-blue transition-colors"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Amazon Fees ($)</label>
                            <input
                                type="number"
                                value={calcFees}
                                onChange={(e) => setCalcFees(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:border-brand-blue transition-colors"
                            />
                        </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-gray-500">Net Profit</span>
                            <span className={`font-bold text-lg ${margin >= 0 ? 'text-gray-900 dark:text-white' : 'text-red-500'}`}>
                                ${margin.toFixed(2)}
                            </span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-500">Margin</span>
                            <span className={`font-bold text-xl ${marginPercent > 20 ? 'text-green-500' : marginPercent > 10 ? 'text-orange-500' : 'text-red-500'
                                }`}>
                                {marginPercent.toFixed(1)}%
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfitSentinel;