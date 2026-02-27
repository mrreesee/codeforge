"use client";

import React, { useState } from 'react';
import { useCollaboration } from './CollaborationProvider';
import { Loader2, Sparkles, AlertCircle } from 'lucide-react';

interface LinterIssue {
    line: number;
    message: string;
    severity: string;
}

interface AiReviewProps {
    language?: string;
}

export const AiReviewButton: React.FC<AiReviewProps> = ({ language = 'typescript' }) => {
    const { ydoc } = useCollaboration();
    const [isLoading, setIsLoading] = useState(false);
    const [issues, setIssues] = useState<LinterIssue[]>([]);
    const [summary, setSummary] = useState('');
    const [showResults, setShowResults] = useState(false);

    const handleReview = async () => {
        if (!ydoc) return;

        setIsLoading(true);
        setShowResults(false);
        setIssues([]);

        try {
            const currentCode = ydoc.getText('monaco-code').toString();

            const response = await fetch("http://localhost:8001/api/analyze", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: currentCode, language: language })
            });

            if (response.ok) {
                const data = await response.json();
                setIssues(data.issues || []);
                setSummary(data.summary || '');
                setShowResults(true);
            } else {
                console.error("AI Review server error");
            }
        } catch (error) {
            console.error("AI Review connection failed:", error);
            setSummary("Could not connect to AI Linter (Port 8001).");
            setShowResults(true);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="absolute bottom-6 right-8 flex flex-col items-end gap-3 z-20">
            {showResults && (
                <div className="bg-[#18181B] border border-indigo-500/30 rounded-lg p-4 w-80 shadow-2xl shadow-indigo-900/20 text-sm">
                    <div className="flex justify-between items-center mb-3">
                        <span className="font-bold text-gray-200">AI Code Review</span>
                        <button onClick={() => setShowResults(false)} className="text-gray-500 hover:text-white">&times;</button>
                    </div>
                    <div className="text-gray-300 font-medium mb-3">{summary}</div>
                    <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                        {issues.map((issue, idx) => (
                            <div key={idx} className="bg-[#27272A]/50 p-2 rounded border border-red-500/20 flex gap-2 items-start">
                                <AlertCircle size={14} className="text-red-400 mt-0.5 shrink-0" />
                                <div>
                                    <span className="text-red-300 font-bold block mb-0.5">Line {issue.line} | {issue.severity}</span>
                                    <span className="text-gray-400">{issue.message}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <button
                onClick={handleReview}
                disabled={isLoading}
                className={`bg-indigo-600/90 backdrop-blur text-white px-5 py-2.5 rounded-full shadow-lg shadow-indigo-900/40 text-sm font-semibold flex items-center gap-2 hover:bg-indigo-500 transition-all border border-indigo-400/30 disabled:opacity-50`}
            >
                {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {isLoading ? "Reviewing Code..." : "AI Review"}
            </button>
        </div>
    );
};
