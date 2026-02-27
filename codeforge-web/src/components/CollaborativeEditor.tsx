"use client";

import React, { useRef, useEffect } from 'react';
import { Editor, OnMount } from '@monaco-editor/react';
import { MonacoBinding } from 'y-monaco';
import { useCollaboration } from './CollaborationProvider';
import type { editor, Position } from 'monaco-editor';

interface EditorProps {
    language?: string;
    channelId: string;
}

export const CollaborativeEditor: React.FC<EditorProps> = ({ language = 'typescript', channelId }) => {
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const bindingRef = useRef<MonacoBinding | null>(null);
    const { ydoc, isConnected, joinChannel } = useCollaboration();
    const providersRegistered = useRef(false);

    const handleEditorDidMount: OnMount = (editor, monacoInstance) => {
        editorRef.current = editor;

        if (ydoc) {
            // Join the channel on SignalR backend
            joinChannel(channelId);

            // 1. Get or create a Yjs Text type for this specific channel
            const ytext = ydoc.getText(`monaco-code-${channelId}`);

            // 2. Bind Monaco Editor to Yxt
            bindingRef.current = new MonacoBinding(
                ytext,
                editor.getModel()!,
                new Set([editor]),
                // You can add awareness (cursors) here later
            );

            console.log(`[Yjs] Monaco Editor successfully bound to channel: ${channelId}`);
        }

        // --- Phase 4: IntelliSense & Autocomplete (MVP LSP Simulation) ---
        if (!providersRegistered.current) {
            providersRegistered.current = true;

            // C# IntelliSense
            monacoInstance.languages.registerCompletionItemProvider('csharp', {
                provideCompletionItems: (model: editor.ITextModel, position: Position) => {
                    const word = model.getWordUntilPosition(position);
                    const range = {
                        startLineNumber: position.lineNumber,
                        endLineNumber: position.lineNumber,
                        startColumn: word.startColumn,
                        endColumn: word.endColumn
                    };
                    return {
                        suggestions: [
                            {
                                label: 'Console.WriteLine',
                                kind: monacoInstance.languages.CompletionItemKind.Function,
                                insertText: 'Console.WriteLine("${1:text}");',
                                insertTextRules: monacoInstance.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                                detail: 'Writes the specified data to the standard output stream.',
                                range: range
                            },
                            {
                                label: 'public class',
                                kind: monacoInstance.languages.CompletionItemKind.Snippet,
                                insertText: 'public class ${1:ClassName}\n{\n\t$0\n}',
                                insertTextRules: monacoInstance.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                                detail: 'Class Snippet',
                                range: range
                            }
                        ]
                    };
                }
            });

            // Python IntelliSense
            monacoInstance.languages.registerCompletionItemProvider('python', {
                provideCompletionItems: (model: editor.ITextModel, position: Position) => {
                    const word = model.getWordUntilPosition(position);
                    const range = {
                        startLineNumber: position.lineNumber,
                        endLineNumber: position.lineNumber,
                        startColumn: word.startColumn,
                        endColumn: word.endColumn
                    };
                    return {
                        suggestions: [
                            {
                                label: 'print',
                                kind: monacoInstance.languages.CompletionItemKind.Function,
                                insertText: 'print(${1:value})',
                                insertTextRules: monacoInstance.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                                detail: 'Prints the values to a stream',
                                range: range
                            },
                            {
                                label: 'def function',
                                kind: monacoInstance.languages.CompletionItemKind.Snippet,
                                insertText: 'def ${1:function_name}(${2:args}):\n\t${3:pass}',
                                insertTextRules: monacoInstance.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                                detail: 'Function Snippet',
                                range: range
                            }
                        ]
                    };
                }
            });

            // C++ IntelliSense
            monacoInstance.languages.registerCompletionItemProvider('cpp', {
                provideCompletionItems: (model: editor.ITextModel, position: Position) => {
                    const word = model.getWordUntilPosition(position);
                    const range = {
                        startLineNumber: position.lineNumber,
                        endLineNumber: position.lineNumber,
                        startColumn: word.startColumn,
                        endColumn: word.endColumn
                    };
                    return {
                        suggestions: [
                            {
                                label: 'std::cout',
                                kind: monacoInstance.languages.CompletionItemKind.Snippet,
                                insertText: 'std::cout << ${1:value} << std::endl;',
                                insertTextRules: monacoInstance.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                                detail: 'Standard output stream',
                                range: range
                            },
                            {
                                label: 'main',
                                kind: monacoInstance.languages.CompletionItemKind.Snippet,
                                insertText: 'int main() {\n\t$0\n\treturn 0;\n}',
                                insertTextRules: monacoInstance.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                                detail: 'Main function block',
                                range: range
                            }
                        ]
                    };
                }
            });
            console.log('[LSP] IntelliSense providers registered for multiple languages.');
        }
    };

    useEffect(() => {
        return () => {
            // Cleanup binding on unmount
            if (bindingRef.current) {
                bindingRef.current.destroy();
            }
        };
    }, []);

    return (
        <div className="w-full h-full relative">
            {!isConnected && (
                <div className="absolute top-0 right-0 m-4 z-50 bg-red-500/80 text-white text-xs px-2 py-1 rounded shadow-lg backdrop-blur animate-pulse">
                    Disconnected
                </div>
            )}
            <Editor
                height="100%"
                language={language}
                theme="vs-dark"
                onMount={handleEditorDidMount}
                options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
                    fontLigatures: true,
                    padding: { top: 20 },
                    scrollBeyondLastLine: false,
                    smoothScrolling: true,
                    cursorBlinking: "smooth",
                    cursorSmoothCaretAnimation: "on"
                }}
            />
        </div>
    );
};
