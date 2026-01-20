import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface CopyButtonProps {
    text: string;
    label?: string;
    className?: string;
}

const CopyButton: React.FC<CopyButtonProps> = ({
    text,
    label = 'Copy',
    className = ''
}) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.error('Failed to copy:', error);
        }
    };

    return (
        <button
            onClick={handleCopy}
            className={`
        inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all
        ${copied
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-brand-blue hover:text-white'
                }
        ${className}
      `}
            disabled={copied}
        >
            {copied ? (
                <>
                    <Check size={16} />
                    <span>Copied!</span>
                </>
            ) : (
                <>
                    <Copy size={16} />
                    <span>{label}</span>
                </>
            )}
        </button>
    );
};

export default CopyButton;
