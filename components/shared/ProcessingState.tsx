import React from 'react';
import { Loader2, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { ProcessingState as ProcessingStateType } from '../../types';

interface ProcessingStateProps {
    state: ProcessingStateType;
    message: string;
    progress?: number;
    error?: string | null;
    onRetry?: () => void;
}

const ProcessingState: React.FC<ProcessingStateProps> = ({
    state,
    message,
    progress = 0,
    error,
    onRetry
}) => {
    if (state === 'idle') {
        return null;
    }

    return (
        <div className="bg-white dark:bg-brand-secondary rounded-2xl p-8 border border-gray-100 dark:border-gray-800">
            <div className="flex flex-col items-center justify-center space-y-4">
                {/* Icon based on state */}
                {state === 'validating' && (
                    <div className="p-4 rounded-full bg-blue-100 dark:bg-blue-900/30">
                        <Loader2 className="w-8 h-8 text-brand-blue animate-spin" />
                    </div>
                )}

                {state === 'processing' && (
                    <div className="p-4 rounded-full bg-brand-cyan/10">
                        <Loader2 className="w-8 h-8 text-brand-blue animate-spin" />
                    </div>
                )}

                {state === 'complete' && (
                    <div className="p-4 rounded-full bg-green-100 dark:bg-green-900/30">
                        <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
                    </div>
                )}

                {state === 'error' && (
                    <div className="p-4 rounded-full bg-red-100 dark:bg-red-900/30">
                        <XCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
                    </div>
                )}

                {/* Message */}
                <div className="text-center">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                        {state === 'validating' && 'Validating CSV...'}
                        {state === 'processing' && 'Analyzing Data...'}
                        {state === 'complete' && 'Analysis Complete!'}
                        {state === 'error' && 'Analysis Failed'}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {message}
                    </p>
                </div>

                {/* Progress Bar */}
                {(state === 'validating' || state === 'processing') && (
                    <div className="w-full max-w-md">
                        <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-brand-cyan to-brand-blue transition-all duration-300 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                        <p className="text-xs text-gray-400 text-center mt-2">{progress}% complete</p>
                    </div>
                )}

                {/* Error Message */}
                {state === 'error' && error && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 max-w-md">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                                <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Retry Button */}
                {state === 'error' && onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="px-6 py-2 bg-brand-blue hover:bg-brand-dark text-white rounded-lg font-medium transition-colors"
                    >
                        Try Again
                    </button>
                )}
            </div>
        </div>
    );
};

export default ProcessingState;
