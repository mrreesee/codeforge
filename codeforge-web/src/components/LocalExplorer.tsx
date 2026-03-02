"use client";

import React, { useState } from 'react';
import { FolderOpen, FileText, ChevronRight, ChevronDown, Folder } from 'lucide-react';
import { open } from '@tauri-apps/plugin-dialog';
import { readDir, readTextFile } from '@tauri-apps/plugin-fs';
import { useCollaboration } from './CollaborationProvider';

interface FileNode {
    name: string;
    path: string;
    isDirectory: boolean;
    children?: FileNode[];
    isOpen?: boolean;
}

export const LocalExplorer: React.FC = () => {
    const { ydoc } = useCollaboration();
    const [rootDir, setRootDir] = useState<FileNode | null>(null);

    const loadDirectory = async (dirPath: string): Promise<FileNode[]> => {
        try {
            const entries = await readDir(dirPath);
            const nodes: FileNode[] = entries.map(entry => ({
                name: entry.name || 'Unknown',
                path: `${dirPath}/${entry.name}`, // basic path forming, in production could use tauri path api
                isDirectory: entry.isDirectory,
                isOpen: false
            }));

            // Sort: folders first, then files alphabetically
            return nodes.sort((a, b) => {
                if (a.isDirectory === b.isDirectory) {
                    return a.name.localeCompare(b.name);
                }
                return a.isDirectory ? -1 : 1;
            });
        } catch (err) {
            console.error("Failed to read directory:", err);
            return [];
        }
    };

    const handleOpenFolder = async () => {
        try {
            // 1. Open Native OS Dialog (Directory Mode)
            const selectedPath = await open({
                multiple: false,
                directory: true,
            });

            if (selectedPath && typeof selectedPath === 'string') {
                const folderName = selectedPath.split(/[/\\]/).pop() || selectedPath;
                const root: FileNode = {
                    name: folderName,
                    path: selectedPath,
                    isDirectory: true,
                    isOpen: true,
                    children: await loadDirectory(selectedPath)
                };
                setRootDir(root);
            }
        } catch (err) {
            console.error("Failed to open local folder via Tauri:", err);
        }
    };

    const handleOpenFile = async (filePath: string) => {
        try {
            const contents = await readTextFile(filePath);
            if (ydoc) {
                const ytext = ydoc.getText('monaco-code');
                ydoc.transact(() => {
                    ytext.delete(0, ytext.length);
                    ytext.insert(0, contents);
                });
            }
        } catch (err) {
            console.error("Failed to read tile:", err);
        }
    };

    const toggleFolder = async (node: FileNode, parentChildrenArray: FileNode[], setParentChildren: (newArr: FileNode[]) => void) => {
        if (!node.isDirectory) return;

        const updatedArray = [...parentChildrenArray];
        const index = updatedArray.findIndex(n => n.path === node.path);

        if (index === -1) return;

        const targetNode = { ...updatedArray[index] };

        if (targetNode.isOpen) {
            targetNode.isOpen = false;
        } else {
            targetNode.isOpen = true;
            if (!targetNode.children) {
                targetNode.children = await loadDirectory(targetNode.path);
            }
        }

        updatedArray[index] = targetNode;
        setParentChildren(updatedArray);
    };

    // Recursive component to render tree
    const renderTree = (nodes: FileNode[], updateNodes: (n: FileNode[]) => void, depth: number = 0) => {
        return nodes.map((node) => (
            <div key={node.path} className="flex flex-col w-full">
                <div
                    className={`flex items-center gap-1.5 px-2 py-1 hover:bg-[#27272A] cursor-pointer text-sm text-gray-400 hover:text-gray-200 transition-colors ${depth === 0 ? 'rounded-md' : ''}`}
                    style={{ paddingLeft: `${depth * 12 + 8}px` }}
                    onClick={() => {
                        if (node.isDirectory) {
                            toggleFolder(node, nodes, updateNodes);
                        } else {
                            handleOpenFile(node.path);
                        }
                    }}
                >
                    {node.isDirectory ? (
                        <>
                            {node.isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            <Folder size={14} className="text-indigo-400" />
                            <span className="truncate flex-1 select-none">{node.name}</span>
                        </>
                    ) : (
                        <>
                            <span className="w-3.5"></span> {/* Alignment spacer */}
                            <FileText size={14} className="text-gray-500" />
                            <span className="truncate flex-1 select-none">{node.name}</span>
                        </>
                    )}
                </div>
                {node.isOpen && node.children && (
                    <div className="flex flex-col w-full">
                        {renderTree(
                            node.children,
                            (modifiedChildren) => {
                                const newNodes = [...nodes];
                                const idx = newNodes.findIndex(n => n.path === node.path);
                                newNodes[idx] = { ...newNodes[idx], children: modifiedChildren };
                                updateNodes(newNodes);
                            },
                            depth + 1
                        )}
                    </div>
                )}
            </div>
        ));
    };

    return (
        <div className="mt-6 flex flex-col min-h-0 flex-1">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1 flex items-center justify-between group">
                WORKSPACE
            </div>

            <div className="space-y-0.5 mb-2">
                <button
                    onClick={handleOpenFolder}
                    className="flex items-center gap-2 px-2 py-2 text-indigo-400 font-medium hover:bg-indigo-500/10 rounded-md cursor-pointer transition-colors w-full text-left text-sm border border-indigo-500/20 shadow-sm"
                >
                    <FolderOpen size={16} />
                    <span>Open Folder...</span>
                </button>
            </div>

            {rootDir && (
                <div className="flex-1 overflow-y-auto custom-scrollbar overflow-x-hidden border-t border-[#27272A]/50 pt-2 pb-4">
                    <div className="flex items-center gap-1.5 px-2 mb-1 text-xs font-bold text-gray-300 uppercase">
                        <FolderOpen size={14} />
                        <span className="truncate">{rootDir.name}</span>
                    </div>
                    {rootDir.children && renderTree(rootDir.children, (newChildren) => setRootDir({ ...rootDir, children: newChildren }))}
                </div>
            )}
        </div>
    );
};
