import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import {
    ReimbursementAnalysisResult,
    ProfitAnalysisResult,
    ConversionAnalysisResult,
    DashboardMetrics,
    ActionItem,
    ProcessingState
} from '../types';
// Note: We keep local storage as a cache/backup if needed, or remove it entirely. 
// For now, removing direct dependency on storage keys for persistence, relying on DB.
import { useSettings } from './SettingsContext';
import { createClientSupabase } from '../lib/clientSupabase';
import { useAuth } from './AuthContext';

interface ToolState<T> {
    data: T | null;
    isLoading: boolean;
    error: string | null;
    lastUpdated: Date | null;
    processingState: ProcessingState;
    processingMessage: string;
    progress: number;
}

interface ToolDataContextType {
    // Reimbursement Hunter
    reimbursementData: ToolState<ReimbursementAnalysisResult>;
    setReimbursementData: (data: ReimbursementAnalysisResult | null) => void;
    setReimbursementLoading: (isLoading: boolean, message?: string, progress?: number) => void;
    setReimbursementError: (error: string | null) => void;

    // Profit Sentinel
    profitData: ToolState<ProfitAnalysisResult>;
    setProfitData: (data: ProfitAnalysisResult | null) => void;
    setProfitLoading: (isLoading: boolean, message?: string, progress?: number) => void;
    setProfitError: (error: string | null) => void;

    // Conversion Scout
    conversionData: ToolState<ConversionAnalysisResult>;
    setConversionData: (data: ConversionAnalysisResult | null) => void;
    setConversionLoading: (isLoading: boolean, message?: string, progress?: number) => void;
    setConversionError: (error: string | null) => void;

    // Dashboard
    dashboardMetrics: DashboardMetrics;
    priorityActions: ActionItem[];
    refreshDashboard: () => void;

    // Action Item Management
    markActionComplete: (actionId: string) => void;
    deleteAction: (actionId: string) => void;
    clearCompletedActions: () => void;
}

const defaultToolState = <T,>(): ToolState<T> => ({
    data: null,
    isLoading: false,
    error: null,
    lastUpdated: null,
    processingState: 'idle',
    processingMessage: '',
    progress: 0
});

const ToolDataContext = createContext<ToolDataContextType | undefined>(undefined);

export function ToolDataProvider({ children }: { children: ReactNode }) {
    const { settings, hasSupabaseConfig } = useSettings();
    const { user } = useAuth();

    // Reimbursement Hunter State
    const [reimbursementData, setReimbursementDataState] = useState<ToolState<ReimbursementAnalysisResult>>(defaultToolState());

    // Profit Sentinel State
    const [profitData, setProfitDataState] = useState<ToolState<ProfitAnalysisResult>>(defaultToolState());

    // Conversion Scout State
    const [conversionData, setConversionDataState] = useState<ToolState<ConversionAnalysisResult>>(defaultToolState());

    // Dashboard State
    const [dashboardMetrics, setDashboardMetrics] = useState<DashboardMetrics>({
        total_reimbursement_potential: 0,
        margin_health_score: 0,
        listings_to_optimize: 0,
        total_opportunity_value: 0,
        unread_reports: 0
    });

    const [priorityActions, setPriorityActions] = useState<ActionItem[]>([]);

    // Helper to get Supabase client
    const getClient = useCallback(() => {
        if (!hasSupabaseConfig || !user) return null;
        return createClientSupabase(settings.clientSupabaseUrl, settings.clientSupabaseKey, user.id);
    }, [hasSupabaseConfig, settings, user]);

    // LOAD DATA ON MOUNT / CONFIG CHANGE
    useEffect(() => {
        const loadData = async () => {
            const client = getClient();
            if (!client) return;

            try {
                // 1. Load Tool Results (analysis_results table)
                const { data: results, error } = await client
                    .from('analysis_results')
                    .select('*')
                    .eq('user_id', user!.id);

                if (results) {
                    results.forEach((row: any) => {
                        const updatedDate = new Date(row.last_updated);
                        const statePayload = {
                            data: row.data,
                            lastUpdated: updatedDate,
                            processingState: 'complete' as ProcessingState,
                            isLoading: false,
                            processingMessage: '',
                            progress: 0,
                            error: null
                        };

                        if (row.tool_type === 'reimbursement') {
                            setReimbursementDataState(prev => ({ ...prev, ...statePayload }));
                        } else if (row.tool_type === 'profit') {
                            setProfitDataState(prev => ({ ...prev, ...statePayload }));
                        } else if (row.tool_type === 'conversion') {
                            setConversionDataState(prev => ({ ...prev, ...statePayload }));
                        }
                    });
                }

                // 2. Load Action Items (action_items table)
                const { data: actions, error: actionError } = await client
                    .from('action_items')
                    .select('*')
                    .eq('user_id', user!.id);

                if (actions) {
                    // Ensure dates are parsed
                    const parsedActions = actions.map((a: any) => ({
                        ...a,
                        financial_impact: Number(a.financial_impact),
                        created_at: new Date(a.created_at),
                        completed_at: a.completed_at ? new Date(a.completed_at) : undefined
                    }));
                    setPriorityActions(parsedActions);
                    // Dashboard metrics will be calculated by the useEffect below
                }

            } catch (err) {
                console.error("Error loading tool data:", err);
            }
        };

        loadData();
    }, [getClient]);

    // Recalculate dashboard metrics whenever actions or profit data changes
    useEffect(() => {
        const activeActions = priorityActions.filter(a => !a.completed);
        const healthScore = profitData.data?.health_score || 0;

        setDashboardMetrics({
            total_reimbursement_potential: activeActions
                .filter(a => a.tool === 'reimbursement')
                .reduce((sum, a) => sum + a.financial_impact, 0),
            margin_health_score: healthScore,
            listings_to_optimize: activeActions
                .filter(a => a.tool === 'conversion')
                .length,
            total_opportunity_value: activeActions
                .reduce((sum, a) => sum + a.financial_impact, 0),
            unread_reports: 0
        });
    }, [priorityActions, profitData.data?.health_score]);



    // Reimbursement Actions
    const setReimbursementData = useCallback(async (data: ReimbursementAnalysisResult | null) => {
        // Update local state first (Optimistic)
        setReimbursementDataState(prev => ({
            ...prev,
            data,
            lastUpdated: data ? new Date() : prev.lastUpdated,
            processingState: data ? 'complete' : 'idle',
            isLoading: false,
            error: null
        }));

        // Persist to DB
        const client = getClient();
        if (client && data && user) {
            await client.from('analysis_results').upsert({
                user_id: user.id,
                tool_type: 'reimbursement',
                data: data,
                last_updated: new Date().toISOString()
            });
            // Action items will be generated by refreshDashboard on next render
        }
    }, [getClient, user]);

    const setReimbursementLoading = useCallback((isLoading: boolean, message = '', progress = 0) => {
        setReimbursementDataState(prev => ({
            ...prev,
            isLoading,
            processingState: isLoading ? 'processing' : 'idle',
            processingMessage: message,
            progress,
            error: null
        }));
    }, []);

    const setReimbursementError = useCallback((error: string | null) => {
        setReimbursementDataState(prev => ({
            ...prev,
            error,
            isLoading: false,
            processingState: error ? 'error' : 'idle',
            progress: 0
        }));
    }, []);

    // Profit Sentinel Actions
    const setProfitData = useCallback(async (data: ProfitAnalysisResult | null) => {
        setProfitDataState(prev => ({
            ...prev,
            data,
            lastUpdated: data ? new Date() : prev.lastUpdated,
            processingState: data ? 'complete' : 'idle',
            isLoading: false,
            error: null
        }));

        const client = getClient();
        if (client && data && user) {
            await client.from('analysis_results').upsert({
                user_id: user.id,
                tool_type: 'profit',
                data: data,
                last_updated: new Date().toISOString()
            });
            // Refresh dashboard after state settles to generate action items
            setTimeout(() => refreshDashboard(), 100);
        }
    }, [getClient, user]);

    const setProfitLoading = useCallback((isLoading: boolean, message = '', progress = 0) => {
        setProfitDataState(prev => ({
            ...prev,
            isLoading,
            processingState: isLoading ? 'processing' : 'idle',
            processingMessage: message,
            progress,
            error: null
        }));
    }, []);

    const setProfitError = useCallback((error: string | null) => {
        setProfitDataState(prev => ({
            ...prev,
            error,
            isLoading: false,
            processingState: error ? 'error' : 'idle',
            progress: 0
        }));
    }, []);

    // Conversion Scout Actions
    const setConversionData = useCallback(async (data: ConversionAnalysisResult | null) => {
        setConversionDataState(prev => ({
            ...prev,
            data,
            lastUpdated: data ? new Date() : prev.lastUpdated,
            processingState: data ? 'complete' : 'idle',
            isLoading: false,
            error: null
        }));

        const client = getClient();
        if (client && data && user) {
            await client.from('analysis_results').upsert({
                user_id: user.id,
                tool_type: 'conversion',
                data: data,
                last_updated: new Date().toISOString()
            });
            // Refresh dashboard after state settles to generate action items
            setTimeout(() => refreshDashboard(), 100);
        }
    }, [getClient, user]);

    const setConversionLoading = useCallback((isLoading: boolean, message = '', progress = 0) => {
        setConversionDataState(prev => ({
            ...prev,
            isLoading,
            processingState: isLoading ? 'processing' : 'idle',
            processingMessage: message,
            progress,
            error: null
        }));
    }, []);

    const setConversionError = useCallback((error: string | null) => {
        setConversionDataState(prev => ({
            ...prev,
            error,
            isLoading: false,
            processingState: error ? 'error' : 'idle',
            progress: 0
        }));
    }, []);

    // DASHBOARD REFRESH LOGIC (Sync with DB Actions)
    const refreshDashboard = useCallback(async () => {
        const client = getClient();
        if (!client) return;

        // 1. Fetch existing actions first to avoid duplicates
        const { data: existingDBActions } = await client.from('action_items').select('*').eq('user_id', user!.id);
        const existingKeys = new Set((existingDBActions || []).map((a: any) => a.unique_key));

        const newActions: any[] = [];

        // Generate from Reimbursement
        if (reimbursementData.data?.cases) {
            reimbursementData.data.cases.forEach((case_) => {
                const uniqueKey = `reimb-${case_.asin}-${case_.case_id}`;
                if (!existingKeys.has(uniqueKey)) {
                    newActions.push({
                        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                        unique_key: uniqueKey,
                        user_id: user!.id,
                        tool: 'reimbursement',
                        description: `Open reimbursement case for ${case_.product_name}`,
                        financial_impact: case_.estimated_reimbursement_amount,
                        time_estimate: '10 min',
                        priority: case_.estimated_reimbursement_amount > 100 ? 'high' : 'medium',
                        source_identifier: case_.asin,
                        completed: false,
                        created_at: new Date().toISOString()
                    });
                    existingKeys.add(uniqueKey);
                }
            });
        }

        // Generate from Profit
        if (profitData.data?.alerts) {
            profitData.data.alerts.forEach((alert) => {
                const uniqueKey = `profit-${alert.asin}-${alert.alert_type}`;
                if (!existingKeys.has(uniqueKey)) {
                    newActions.push({
                        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                        unique_key: uniqueKey,
                        user_id: user!.id,
                        tool: 'profit',
                        description: alert.issue_description,
                        financial_impact: alert.financial_impact,
                        time_estimate: '15 min',
                        priority: alert.severity === 'critical' ? 'high' : alert.severity === 'warning' ? 'medium' : 'low',
                        source_identifier: alert.asin,
                        completed: false,
                        created_at: new Date().toISOString()
                    });
                    existingKeys.add(uniqueKey);
                }
            });
        }

        // Generate from Conversion
        if (conversionData.data?.optimizations) {
            conversionData.data.optimizations.forEach((opt) => {
                const uniqueKey = `conv-${opt.sku}`;
                if (!existingKeys.has(uniqueKey)) {
                    newActions.push({
                        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                        unique_key: uniqueKey,
                        user_id: user!.id,
                        tool: 'conversion',
                        description: `Optimize listing for ${opt.sku}`,
                        financial_impact: opt.predicted_impact * 100,
                        time_estimate: '5 min',
                        priority: opt.predicted_impact > 15 ? 'high' : 'medium',
                        source_identifier: opt.sku,
                        completed: false,
                        created_at: new Date().toISOString()
                    });
                    existingKeys.add(uniqueKey);
                }
            });
        }

        // 2. Save NEW actions to DB
        if (newActions.length > 0) {
            await client.from('action_items').insert(newActions);
        }

        // 3. Re-fetch ALL actions to update local state (to ensure we have DB IDs and consistency)
        const { data: allActions } = await client.from('action_items').select('*').eq('user_id', user!.id);

        if (allActions) {
            const parsedActions = allActions.map((a: any) => ({
                ...a,
                financial_impact: Number(a.financial_impact),
                created_at: new Date(a.created_at),
                completed_at: a.completed_at ? new Date(a.completed_at) : undefined
            }));

            // Sort
            parsedActions.sort((a: any, b: any) => {
                if (a.completed === b.completed) {
                    return b.financial_impact - a.financial_impact;
                }
                return a.completed ? 1 : -1;
            });

            setPriorityActions(parsedActions);
            // Dashboard metrics will be recalculated automatically by the useEffect
        }

    }, [getClient, reimbursementData, profitData, conversionData, user]);


    const markActionComplete = useCallback(async (actionId: string) => {
        // Optimistic Update
        setPriorityActions(prev => prev.map(a =>
            a.id === actionId
                ? { ...a, completed: !a.completed, completed_at: !a.completed ? new Date() : undefined }
                : a
        ));

        const client = getClient();
        if (client) {
            // We need to know current state to toggle, or just send update
            // Since we are optimistic, we assume we know. But safer to fetching first? No, slow.
            // We can just find in local state.
            const action = priorityActions.find(a => a.id === actionId);
            if (action) {
                const newCompleted = !action.completed;
                await client.from('action_items')
                    .update({
                        completed: newCompleted,
                        completed_at: newCompleted ? new Date().toISOString() : null
                    })
                    .eq('id', actionId);

                refreshDashboard(); // Recalculate metrics
            }
        }
    }, [getClient, priorityActions, refreshDashboard, user]);

    const deleteAction = useCallback(async (actionId: string) => {
        setPriorityActions(prev => prev.filter(a => a.id !== actionId));

        const client = getClient();
        if (client && user) {
            await client.from('action_items').delete().eq('id', actionId).eq('user_id', user.id);
            refreshDashboard();
        }
    }, [getClient, user, refreshDashboard]);

    const clearCompletedActions = useCallback(async () => {
        // Optimistically update local state
        setPriorityActions(prev => prev.filter(a => !a.completed));

        const client = getClient();
        if (client && user) {
            // Delete from database
            await client.from('action_items').delete().eq('user_id', user.id).eq('completed', true);
            // DON'T call refreshDashboard() here - it would regenerate the deleted actions
            // The local state is already updated, and metrics will recalculate via useEffect
        }
    }, [getClient, user]);

    const value: ToolDataContextType = {
        reimbursementData,
        setReimbursementData,
        setReimbursementLoading,
        setReimbursementError,
        profitData,
        setProfitData,
        setProfitLoading,
        setProfitError,
        conversionData,
        setConversionData,
        setConversionLoading,
        setConversionError,
        dashboardMetrics,
        priorityActions,
        refreshDashboard,
        markActionComplete,
        deleteAction,
        clearCompletedActions
    };

    return (
        <ToolDataContext.Provider value={value}>
            {children}
        </ToolDataContext.Provider>
    );
}

export function useToolData() {
    const context = useContext(ToolDataContext);
    if (context === undefined) {
        throw new Error('useToolData must be used within a ToolDataProvider');
    }
    return context;
}
