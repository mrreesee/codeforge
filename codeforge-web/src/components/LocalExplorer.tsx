"use client";

import React from 'react';
import { FolderOpen } from 'lucide-react';
import { open } from '@tauri-apps/plugin-dialog';
import { readTextFile } from '@tauri-apps/plugin-fs';
import { useCollaboration } from './CollaborationProvider';

export const LocalExplorer: React.FC = () => {
    const { ydoc } = useCollaboration();

    const handleOpenFile = async () => {
        try {
            // 1. Open Native OS Dialog
            const selectedPath = await open({
                multiple: false,
                directory: false,
            });

            if (selectedPath && typeof selectedPath === 'string') {
                // 2. Read File Contents using Tauri FS
                const contents = await readTextFile(selectedPath);

                // 3. Update Yjs Document (Broadcast to Room)
                if (ydoc) {
                    const ytext = ydoc.getText('monaco-code');
                    ydoc.transact(() => {
                        ytext.delete(0, ytext.length);
                        ytext.insert(0, contents);
                    });
                }
            }
        } catch (err) {
            console.error("Failed to open local file via Tauri:", err);
        }
    };

    return (
        <div className="mt-6">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1 flex items-center justify-between group">
                LOCAL EXPLORER
            </div>
            <div className="space-y-0.5">
                <button
                    onClick={handleOpenFile}
                    className="flex items-center gap-2 px-2 py-2 text-indigo-400 font-medium hover:bg-indigo-500/10 rounded-md cursor-pointer transition-colors w-full text-left text-sm border border-indigo-500/20 shadow-sm"
                >
                    <FolderOpen size={16} />
                    <span>Open Local File...</span>
                </button>
            </div>
        </div>
    );
};
