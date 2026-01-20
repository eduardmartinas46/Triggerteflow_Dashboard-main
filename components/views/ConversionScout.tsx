import React, { useState, useCallback } from 'react';
import { Target, Sparkles, ChevronDown, Check, FileText, Search, ShieldAlert, List, Zap, Download } from 'lucide-react';
import FileUpload from '../FileUpload';
import ProcessingState from '../shared/ProcessingState';
import CopyButton from '../shared/CopyButton';
import { useToolData } from '../../contexts/ToolDataContext';
import { useSettings } from '../../contexts/SettingsContext';
import { validateAndParseCSV } from '../../lib/csvParser';
import { analyzeListingOptimizations, getRequiredColumns } from '../../services/conversionService';

const ConversionScout: React.FC = () => {
    const {
        conversionData,
        setConversionData,
        setConversionLoading,
        setConversionError
    } = useToolData();
    const { settings } = useSettings();

    // Local state for the new workflow
    const [parsedData, setParsedData] = useState<any[] | null>(null);
    const [headers, setHeaders] = useState<string[]>([]);
    const [availableSkus, setAvailableSkus] = useState<{ sku: string, asin: string, name: string }[]>([]);
    const [selectedSku, setSelectedSku] = useState<string>('');
    const [activeTab, setActiveTab] = useState<'content' | 'keywords' | 'ppc' | 'fixes'>('content');

    const handleFileSelect = useCallback(async (file: File) => {
        // Clear any previous analysis data
        setConversionData(null);
        setParsedData(null);
        setSelectedSku('');

        setConversionLoading(true, 'Reading CSV file...', 10);

        try {
            // Parse and validate only - DO NOT ANALYZE YET
            const parseResult = await validateAndParseCSV(file, {
                requiredColumns: getRequiredColumns(),
                sampleSize: 1000 // Allow more rows for selection
            });

            if (parseResult.error) {
                setConversionError(parseResult.error);
                return;
            }

            // Extract SKUs for dropdown
            const skus = parseResult.data.map((row: any) => ({
                sku: row['seller-sku'] || row['sku'] || 'Unknown SKU',
                asin: row['asin'] || row['product-id'] || 'Unknown ASIN',
                name: row['item-name'] || row['product-name'] || 'Unknown Product'
            })).filter(item => item.sku !== 'Unknown SKU');

            setParsedData(parseResult.data);
            setHeaders(parseResult.headers);
            setAvailableSkus(skus);
            setConversionLoading(false); // Stop loading, wait for user selection

        } catch (error: any) {
            setConversionError(error.message || 'An unexpected error occurred');
        }
    }, [setConversionLoading, setConversionError]);

    const handleAnalyzeSku = async () => {
        if (!selectedSku || !parsedData) return;

        // Find the specific row data
        const selectedRow = parsedData.find((row: any) =>
            (row['seller-sku'] === selectedSku) || (row['sku'] === selectedSku)
        );

        if (!selectedRow) {
            setConversionError('Could not find data for selected SKU');
            return;
        }

        setConversionLoading(true, `Analyzing SKU: ${selectedSku}...`, 20);

        try {
            // Send ONLY the selected row to OpenAI
            const analysisResult = await analyzeListingOptimizations(
                [selectedRow],
                headers,
                settings.openaiApiKey
            );

            if (analysisResult.error || !analysisResult.data) {
                setConversionError(analysisResult.error || 'Failed to analyze listing');
                return;
            }

            setConversionLoading(true, 'Finalizing methodology...', 90);
            setConversionData(analysisResult.data);

        } catch (error: any) {
            setConversionError(error.message || 'An unexpected error occurred');
        }
    };

    // Helper to get current optimization data
    const optimization = conversionData.data?.optimizations[0];

    // Render Tab Content
    const renderTabContent = () => {
        if (!optimization) return null;

        switch (activeTab) {
            case 'content':
                return (
                    <div className="space-y-6 animate-fade-in">
                        {/* Title Section */}
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="p-5 bg-red-50/50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30">
                                <span className="text-xs font-bold text-red-500 uppercase tracking-wider mb-2 block">Current Title</span>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{optimization.current_title}</p>
                                {optimization.title_issues.length > 0 && (
                                    <div className="space-y-1">
                                        {optimization.title_issues.map((issue, i) => (
                                            <div key={i} className="flex items-start gap-2 text-xs text-red-600 dark:text-red-400">
                                                <span>❌</span>
                                                <span>{issue.description}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="p-5 bg-green-50/50 dark:bg-green-900/10 rounded-xl border border-green-100 dark:border-green-900/30 relative">
                                <span className="text-xs font-bold text-green-600 uppercase tracking-wider mb-2 block">Optimized Title</span>
                                <p className="text-sm text-gray-900 dark:text-white font-medium mb-4">{optimization.optimized_title}</p>
                                <div className="absolute bottom-4 right-4">
                                    <CopyButton text={optimization.optimized_title} label="Copy" />
                                </div>
                            </div>
                        </div>

                        {/* Bullets Section */}
                        <div className="bg-white dark:bg-brand-secondary rounded-xl border border-gray-100 dark:border-gray-800 p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                                    <List size={18} className="text-brand-blue" />
                                    Optimized Bullet Points
                                </h3>
                                <CopyButton text={optimization.optimized_bullets?.join('\n') || ''} label="Copy All Bullets" />
                            </div>
                            <ul className="space-y-3">
                                {optimization.optimized_bullets?.map((bullet, idx) => (
                                    <li key={idx} className="flex gap-3 text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
                                        <span className="text-brand-blue font-bold">•</span>
                                        <span>{bullet.replace(/^•\s*/, '')}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                );

            case 'keywords':
                return (
                    <div className="space-y-6 animate-fade-in">
                        <div className="bg-white dark:bg-brand-secondary rounded-xl border border-gray-100 dark:border-gray-800 p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                                    <Search size={18} className="text-purple-500" />
                                    Backend Search Terms
                                    <span className="text-xs font-normal text-gray-500 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full">
                                        &lt;250 bytes
                                    </span>
                                </h3>
                                <CopyButton text={optimization.backend_keywords?.join(' ') || ''} label="Copy Keywords" />
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg min-h-[100px]">
                                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed font-mono">
                                    {optimization.backend_keywords?.join(' ')}
                                </p>
                            </div>
                            <p className="text-xs text-gray-400 mt-2">
                                *Standardized to single spaces, no duplicates. Paste directly into Seller Central 'Search Terms'.
                            </p>
                        </div>
                    </div>
                );

            case 'ppc':
                return (
                    <div className="space-y-6 animate-fade-in">
                        {/* High Intent Targets */}
                        <div className="bg-white dark:bg-brand-secondary rounded-xl border border-gray-100 dark:border-gray-800 p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                                    <Target size={18} className="text-green-500" />
                                    High-Intent Targets
                                </h3>
                                <CopyButton text={optimization.ppc_targets?.join('\n') || ''} label="Copy All Targets" />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {optimization.ppc_targets?.map((target, idx) => (
                                    <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-white dark:hover:bg-gray-800 rounded-lg border border-transparent hover:border-gray-200 dark:hover:border-gray-700 transition-all shadow-sm hover:shadow-md group">
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{target}</span>
                                        <CopyButton text={target} label="" className="h-6 w-6 p-0 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Negative Keywords */}
                        <div className="bg-white dark:bg-brand-secondary rounded-xl border border-gray-100 dark:border-gray-800 p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                                    <ShieldAlert size={18} className="text-red-500" />
                                    Negative Keywords
                                </h3>
                                <CopyButton text={optimization.negative_keywords?.join('\n') || ''} label="Copy All Negatives" />
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {optimization.negative_keywords?.map((keyword, idx) => (
                                    <span key={idx} className="px-3 py-1.5 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 text-sm font-medium rounded-lg border border-red-100 dark:border-red-900/30 flex items-center gap-2">
                                        <span className="text-xs">⊘</span> {keyword}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                );

            case 'fixes':
                return (
                    <div className="space-y-4 animate-fade-in">
                        {optimization.urgent_fixes?.map((fix, idx) => (
                            <div key={idx} className="flex gap-4 p-4 bg-white dark:bg-brand-secondary rounded-xl border-l-4 border-l-orange-500 border border-t-gray-100 dark:border-t-gray-800 border-r-gray-100 dark:border-r-gray-800 border-b-gray-100 dark:border-b-gray-800">
                                <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-full h-fit flex-shrink-0">
                                    <Zap size={20} className="text-orange-600 dark:text-orange-400" />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Urgent Fix #{idx + 1}</h4>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">{fix}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                );
        }
    };

    return (
        <div className="space-y-8 animate-fade-in max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Deep Listing Optimization</h2>
                    <p className="text-gray-500 dark:text-gray-400">
                        Select a SKU to generate comprehensive AI-powered optimization for Titles, Bullets, Keywords, and PPC.
                    </p>
                </div>
                {parsedData && (
                    <button
                        onClick={() => { setParsedData(null); setConversionData(null); setSelectedSku(''); }}
                        className="text-sm text-gray-500 hover:text-brand-blue"
                    >
                        Analyze Different File
                    </button>
                )}
            </div>

            {/* Step 1: File Upload */}
            {!parsedData && (
                <div className="bg-white dark:bg-brand-secondary rounded-2xl p-6 border border-gray-100 dark:border-gray-800">
                    <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-4">Upload Active Listings Report</h3>
                    <FileUpload
                        label="Upload Active Listings (.csv)"
                        accept=".xlsx,.csv"
                        onFileSelect={handleFileSelect}
                    />
                </div>
            )}

            {/* Step 2: SKU Selection */}
            {parsedData && !optimization && !conversionData.isLoading && (
                <div className="bg-white dark:bg-brand-secondary rounded-2xl p-8 border border-gray-100 dark:border-gray-800 shadow-sm max-w-2xl mx-auto">
                    <div className="flex flex-col gap-6">
                        <div className="text-center">
                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-brand-blue/10 text-brand-blue mb-4">
                                <Target size={24} />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Select Product to Optimize</h3>
                            <p className="text-sm text-gray-500 mt-1">We found {availableSkus.length} products in your report</p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-500">Choose SKU</label>
                            <div className="relative">
                                <select
                                    value={selectedSku}
                                    onChange={(e) => setSelectedSku(e.target.value)}
                                    className="w-full p-4 pr-10 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl appearance-none text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-blue focus:border-transparent outline-none transition-all cursor-pointer"
                                >
                                    <option value="">Select a SKU...</option>
                                    {availableSkus.map((item, idx) => (
                                        <option key={idx} value={item.sku}>
                                            {item.sku} - {item.name.substring(0, 40)}...
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
                            </div>
                        </div>

                        <button
                            onClick={handleAnalyzeSku}
                            disabled={!selectedSku}
                            className={`
                                w-full py-4 rounded-xl font-bold text-white transition-all transform active:scale-[0.98]
                                ${selectedSku ? 'bg-brand-blue hover:bg-brand-dark shadow-lg shadow-brand-blue/30' : 'bg-gray-300 dark:bg-gray-700 cursor-not-allowed'}
                            `}
                        >
                            Start AI Analysis
                        </button>
                    </div>
                </div>
            )}

            {/* Processing State */}
            {conversionData.isLoading && (
                <ProcessingState
                    state={conversionData.processingState}
                    message={conversionData.processingMessage}
                    progress={conversionData.progress}
                />
            )}

            {/* Error State */}
            {conversionData.error && (
                <ProcessingState
                    state="error"
                    message="Analysis failed"
                    error={conversionData.error}
                    onRetry={() => setConversionData(null)}
                />
            )}

            {/* Step 3: Optimization Results */}
            {optimization && (
                <div className="space-y-6">
                    {/* Header Summary */}
                    <div className="bg-white dark:bg-brand-secondary rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
                        <div className="flex flex-col md:flex-row items-center gap-6">
                            <div className="relative w-24 h-24 flex-shrink-0">
                                <svg className="transform -rotate-90 w-24 h-24">
                                    <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-100 dark:text-gray-800" />
                                    <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" strokeDasharray={`${2 * Math.PI * 40}`} strokeDashoffset={`${2 * Math.PI * 40 * (1 - optimization.optimization_score / 100)}`} className="text-brand-blue" strokeLinecap="round" />
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <span className="text-2xl font-bold text-gray-900 dark:text-white">{optimization.optimization_score}</span>
                                    <span className="text-[10px] text-gray-400 uppercase font-bold">Score</span>
                                </div>
                            </div>
                            <div className="flex-1 text-center md:text-left">
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{availableSkus.find(s => s.sku === selectedSku)?.name}</h3>
                                <p className="text-sm text-gray-500 mb-2">ASIN: {optimization.asin} • SKU: {optimization.sku}</p>
                                <p className="text-brand-blue font-medium mb-2">
                                    <Sparkles size={16} className="inline mr-1" />
                                    Predicted Conversion Lift: +{optimization.predicted_impact}%
                                </p>
                                <div className="flex flex-wrap justify-center md:justify-start gap-2">
                                    {optimization.best_practices_applied?.map((bp, i) => (
                                        <span key={i} className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs rounded-full flex items-center gap-1">
                                            <Check size={10} /> {bp.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex overflow-x-auto pb-2 gap-2 hide-scrollbar">
                        {[
                            { id: 'content', label: 'Listing Content', icon: FileText },
                            { id: 'keywords', label: 'Backend Keywords', icon: Search },
                            { id: 'ppc', label: 'PPC Strategy', icon: Target },
                            { id: 'fixes', label: 'Urgent Fixes', icon: ShieldAlert },
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`
                                    flex items-center gap-2 px-6 py-3 rounded-xl font-medium whitespace-nowrap transition-all
                                    ${activeTab === tab.id
                                        ? 'bg-brand-blue text-white shadow-lg shadow-brand-blue/30'
                                        : 'bg-white dark:bg-brand-secondary text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-gray-800 border border-transparent hover:border-gray-200 dark:hover:border-gray-700'}
                                `}
                            >
                                <tab.icon size={18} />
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Content Area */}
                    {renderTabContent()}

                    {/* Action Bar */}
                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                        <button
                            onClick={() => { setConversionData(null); setSelectedSku(''); }}
                            className="px-6 py-3 text-gray-600 dark:text-gray-400 font-medium hover:text-brand-blue transition-colors"
                        >
                            Optimize Another SKU
                        </button>
                        <button className="flex items-center gap-2 px-6 py-3 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl font-bold hover:shadow-lg transition-all">
                            <Download size={18} />
                            Export Report
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ConversionScout;