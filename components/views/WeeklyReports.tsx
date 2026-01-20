import React, { useState, useEffect } from 'react';
import { RefreshCw, FileBarChart, ChevronDown, ChevronUp, AlertCircle, Settings as SettingsIcon, Loader2, Database, CheckCircle, XCircle } from 'lucide-react';
import { WeeklyReport } from '../../types';
import { useSettings } from '../../contexts/SettingsContext';
import { createClientSupabase } from '../../lib/clientSupabase';

const WeeklyReports: React.FC = () => {
    const { settings, hasSupabaseConfig } = useSettings();
    const [reports, setReports] = useState<WeeklyReport[]>([]);
    const [loading, setLoading] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [filterType, setFilterType] = useState<'all' | 'monitor' | 'optimize' | 'analyze'>('all');
    const [showImplemented, setShowImplemented] = useState(false);
    const [updatingId, setUpdatingId] = useState<string | null>(null);

    useEffect(() => {
        if (hasSupabaseConfig) {
            fetchReports(true);

            // Poll for new reports every 30 seconds
            const interval = setInterval(() => {
                fetchReports(false);
            }, 30000);

            // Listen for count changes from sidebar (e.g. new reports detected)
            const handleCountChange = () => fetchReports(false);
            window.addEventListener('reports-count-changed', handleCountChange);

            return () => {
                clearInterval(interval);
                window.removeEventListener('reports-count-changed', handleCountChange);
            };
        }
    }, [hasSupabaseConfig, settings.clientSupabaseUrl, settings.clientSupabaseKey]);

    const fetchReports = async (showLoadingState = false) => {
        if (!settings.clientSupabaseUrl || !settings.clientSupabaseKey) {
            return;
        }

        if (showLoadingState) setLoading(true);
        else setIsRefreshing(true);

        setError(null);

        try {
            const clientSupabase = createClientSupabase(
                settings.clientSupabaseUrl,
                settings.clientSupabaseKey
            );

            // Fetch reports, ordering by date
            const { data, error: fetchError } = await clientSupabase
                .from('weekly_reports')
                .select('*')
                .order('date', { ascending: false })
                .limit(50); // Fetch top 50 mostly for now

            if (fetchError) {
                throw new Error(fetchError.message);
            }

            // Ensure we handle potential missing 'status' column gracefully if older schema
            const mappedData = (data || []).map((r: any) => ({
                ...r,
                status: r.status || 'pending' // Default to pending if column missing
            }));

            setReports(mappedData);
        } catch (err: any) {
            console.error('Failed to fetch reports:', err);
            // Only show error on full load, not polling
            if (showLoadingState) {
                setError(err.message || 'Failed to connect to your Supabase database');
            }
        } finally {
            if (showLoadingState) setLoading(false);
            else setIsRefreshing(false);
        }
    };

    const updateReportStatus = async (id: string, newStatus: 'implemented' | 'dismissed') => {
        if (!settings.clientSupabaseUrl || !settings.clientSupabaseKey) return;

        setUpdatingId(id);
        try {
            const clientSupabase = createClientSupabase(
                settings.clientSupabaseUrl,
                settings.clientSupabaseKey
            );

            const { error: updateError } = await clientSupabase
                .from('weekly_reports')
                .update({ status: newStatus })
                .eq('id', id);

            if (updateError) throw updateError;

            // Optimistic update with functional state setter for safety
            setReports(prevReports => prevReports.map(r => r.id === id ? { ...r, status: newStatus } : r));

            // Trigger global refresh for sidebar badge
            window.dispatchEvent(new Event('reports-updated'));

            // Close if expanded
            if (expandedId === id) setExpandedId(null);

        } catch (err) {
            console.error('Failed to update status:', err);
            // Revert on error could go here
        } finally {
            setUpdatingId(null);
        }
    };

    const toggleExpand = (id: string) => {
        setExpandedId(expandedId === id ? null : id);
    };

    // Filter Logic
    const activeReports = reports.filter(r =>
        showImplemented ? r.status === 'implemented' : (r.status === 'pending' || !r.status)
    );

    const filteredReports = filterType === 'all'
        ? activeReports
        : activeReports.filter(r => r.type === filterType);

    const pendingCount = reports.filter(r => r.status === 'pending' || !r.status).length;

    const getReportTypeColor = (type: string) => {
        switch (type) {
            case 'monitor': return 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400';
            case 'optimize': return 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400';
            case 'analyze': return 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400';
            default: return 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400';
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    // Empty state when no credentials configured
    if (!hasSupabaseConfig) {
        return (
            <div className="h-[calc(100vh-8rem)] flex items-center justify-center animate-fade-in">
                <div className="max-w-md text-center">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Database size={32} className="text-gray-400" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                        Configure Your Database
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400 mb-6">
                        To view weekly reports, you need to provide your Supabase project credentials in Settings.
                    </p>
                    <a
                        href="#"
                        onClick={(e) => {
                            e.preventDefault();
                            window.dispatchEvent(new CustomEvent('navigate', { detail: 'settings' }));
                        }}
                        className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-brand-blue to-brand-cyan text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all"
                    >
                        <SettingsIcon size={20} />
                        Go to Settings
                    </a>
                </div>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="h-[calc(100vh-8rem)] flex items-center justify-center animate-fade-in">
                <div className="max-w-md text-center">
                    <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <AlertCircle size={32} className="text-red-600 dark:text-red-400" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                        Connection Failed
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400 mb-2">
                        {error}
                    </p>
                    <p className="text-sm text-gray-400 dark:text-gray-500 mb-6">
                        Please check your Supabase credentials in Settings and ensure the weekly_reports table exists.
                    </p>
                    <button
                        onClick={() => fetchReports(true)}
                        className="px-6 py-3 bg-brand-blue text-white font-semibold rounded-xl hover:bg-brand-dark transition-colors"
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-8rem)] flex flex-col animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                        Weekly Reports
                        {pendingCount > 0 && (
                            <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full animate-pulse shadow-sm">
                                {pendingCount} Pending
                            </span>
                        )}
                        {isRefreshing && (
                            <Loader2 size={14} className="animate-spin text-gray-400 ml-2" />
                        )}
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400">
                        Insights delivered by your n8n.io workflows
                    </p>
                </div>

                <div className="flex gap-2">
                    <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                        <button
                            onClick={() => setShowImplemented(false)}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${!showImplemented
                                ? 'bg-white dark:bg-brand-secondary text-gray-900 dark:text-white shadow-sm'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                                }`}
                        >
                            Pending
                        </button>
                        <button
                            onClick={() => setShowImplemented(true)}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${showImplemented
                                ? 'bg-white dark:bg-brand-secondary text-gray-900 dark:text-white shadow-sm'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                                }`}
                        >
                            Implemented
                        </button>
                    </div>

                    <button
                        onClick={() => fetchReports(true)}
                        disabled={loading}
                        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-brand-secondary border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50 shadow-sm"
                    >
                        {loading ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
                        )}
                        Refresh
                    </button>
                </div>
            </div>

            <div className="bg-white dark:bg-brand-secondary rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col flex-1 overflow-hidden">
                {/* Filter Toolbar */}
                <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex gap-2 bg-gray-50/50 dark:bg-gray-800/30 overflow-x-auto hide-scrollbar">
                    {['all', 'monitor', 'optimize', 'analyze'].map((type) => (
                        <button
                            key={type}
                            onClick={() => setFilterType(type as any)}
                            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap capitalize ${filterType === type
                                ? 'bg-brand-blue text-white shadow-sm'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                                }`}
                        >
                            {type === 'all' ? 'All Reports' : type}
                        </button>
                    ))}
                </div>

                {/* Reports List */}
                <div className="overflow-y-auto flex-1 p-2 space-y-2">
                    {loading && reports.length === 0 ? (
                        <div className="flex items-center justify-center h-64">
                            <Loader2 size={40} className="animate-spin text-brand-blue" />
                        </div>
                    ) : filteredReports.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                            <FileBarChart size={48} className="text-gray-300 dark:text-gray-700 mb-4" />
                            <p className="text-gray-500 dark:text-gray-400">
                                {showImplemented
                                    ? `No implemented reports found`
                                    : `No pending ${filterType === 'all' ? '' : filterType} reports`}
                            </p>
                            {!showImplemented && (
                                <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">
                                    Great job! You're up to date.
                                </p>
                            )}
                        </div>
                    ) : (
                        filteredReports.map((report) => (
                            <div
                                key={report.id}
                                className={`
                                    bg-white dark:bg-brand-secondary border rounded-xl overflow-hidden transition-all duration-200 
                                    ${report.status === 'implemented' ? 'opacity-75 border-green-100 dark:border-green-900/30' : 'border-gray-100 dark:border-gray-800 hover:border-brand-blue/30'}
                                `}
                            >
                                <div
                                    onClick={() => toggleExpand(report.id)}
                                    className={`p-4 cursor-pointer flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${expandedId === report.id ? 'bg-gray-50 dark:bg-gray-800/50' : ''
                                        }`}
                                >
                                    <div className="flex items-center gap-4 flex-1">
                                        <div className={`p-2 rounded-lg ${getReportTypeColor(report.type)}`}>
                                            <FileBarChart size={20} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h4 className="font-semibold text-sm truncate text-gray-900 dark:text-white">
                                                    {report.title}
                                                </h4>
                                                <span className={`px-2 py-0.5 rounded text-xs font-medium ${getReportTypeColor(report.type)}`}>
                                                    {report.type}
                                                </span>
                                                {report.status === 'implemented' && (
                                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                                                        <CheckCircle size={10} /> Implemented
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-md">
                                                {report.message.substring(0, 100)}{report.message.length > 100 ? '...' : ''}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4 text-gray-400 text-sm">
                                        <span>{formatDate(report.date)}</span>
                                        {expandedId === report.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </div>
                                </div>

                                {expandedId === report.id && (
                                    <div className="p-6 border-t border-gray-100 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/20">
                                        <div className="prose dark:prose-invert max-w-none mb-6">
                                            <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">
                                                {report.message}
                                            </p>
                                        </div>

                                        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                                            {report.status !== 'dismissed' && (
                                                <button
                                                    onClick={() => updateReportStatus(report.id, 'dismissed')}
                                                    disabled={updatingId === report.id}
                                                    className="px-4 py-2 flex items-center gap-2 text-gray-500 hover:text-red-500 text-sm font-medium transition-colors"
                                                >
                                                    <XCircle size={16} />
                                                    Dismiss
                                                </button>
                                            )}

                                            {report.status !== 'implemented' ? (
                                                <button
                                                    onClick={() => updateReportStatus(report.id, 'implemented')}
                                                    disabled={updatingId === report.id}
                                                    className="px-4 py-2 flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
                                                >
                                                    {updatingId === report.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                                                    Mark as Implemented
                                                </button>
                                            ) : (
                                                <button
                                                    className="px-4 py-2 flex items-center gap-2 bg-gray-100 text-gray-400 rounded-lg text-sm font-medium cursor-default"
                                                >
                                                    <CheckCircle size={16} />
                                                    Completed
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default WeeklyReports;