"use client";

import React, { useState } from 'react';
import { X, Hash, Volume2 } from 'lucide-react';

interface CreateChannelModalProps {
    serverId: string;
    onClose: () => void;
    onChannelCreated: () => void;
}

export const CreateChannelModal: React.FC<CreateChannelModalProps> = ({ serverId, onClose, onChannelCreated }) => {
    const [name, setName] = useState('');
    const [type, setType] = useState<'Code' | 'Voice'>('Code');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!name.trim()) {
            setError('Channel name is required');
            return;
        }

        setLoading(true);
        try {
            // Read backend URL from environment or fallback to 127.0.0.1
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5152";
            const response = await fetch(`${apiUrl}/api/v1/servers/${serverId}/channels`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name.trim(), type })
            });

            if (!response.ok) {
                throw new Error('Failed to create channel');
            }

            onChannelCreated();
            onClose();
        } catch (err: unknown) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError("An unknown error occurred.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#18181B] border border-[#27272A] rounded-xl w-full max-w-md shadow-2xl relative animate-in fade-in zoom-in duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                >
                    <X size={20} />
                </button>

                <form onSubmit={handleSubmit} className="p-6">
                    <h2 className="text-xl font-bold text-white mb-2">Create Channel</h2>
                    <p className="text-sm text-gray-400 mb-6">Create a new Code or Voice channel for your team.</p>

                    {error && (
                        <div className="bg-red-500/10 border border-red-500/50 text-red-500 text-sm px-3 py-2 rounded-md mb-4 font-medium">
                            {error}
                        </div>
                    )}

                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                                Channel Type
                            </label>
                            <div className="flex flex-col gap-2">
                                <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${type === 'Code' ? 'bg-[#27272A] border-indigo-500' : 'bg-[#1E1E21] border-[#27272A] hover:bg-[#27272A]/50'}`}>
                                    <input
                                        type="radio"
                                        name="type"
                                        value="Code"
                                        checked={type === 'Code'}
                                        onChange={() => setType('Code')}
                                        className="hidden"
                                    />
                                    <Hash size={24} className={type === 'Code' ? 'text-gray-300' : 'text-gray-500'} />
                                    <div className="flex flex-col">
                                        <span className={`font-semibold ${type === 'Code' ? 'text-white' : 'text-gray-300'}`}>Code & Text</span>
                                        <span className="text-xs text-gray-500">Collaborate on code with Yjs and text chat.</span>
                                    </div>
                                </label>

                                <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${type === 'Voice' ? 'bg-[#27272A] border-indigo-500' : 'bg-[#1E1E21] border-[#27272A] hover:bg-[#27272A]/50'}`}>
                                    <input
                                        type="radio"
                                        name="type"
                                        value="Voice"
                                        checked={type === 'Voice'}
                                        onChange={() => setType('Voice')}
                                        className="hidden"
                                    />
                                    <Volume2 size={24} className={type === 'Voice' ? 'text-gray-300' : 'text-gray-500'} />
                                    <div className="flex flex-col">
                                        <span className={`font-semibold ${type === 'Voice' ? 'text-white' : 'text-gray-300'}`}>Voice & Video</span>
                                        <span className="text-xs text-gray-500">Talk with your team via WebRTC peer connection.</span>
                                    </div>
                                </label>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                                Channel Name
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                                    {type === 'Code' ? <Hash size={16} /> : <Volume2 size={16} />}
                                </span>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                                    placeholder="new-channel"
                                    className="w-full bg-[#1E1E21] border border-[#27272A] rounded-md px-10 py-2.5 text-gray-200 outline-none focus:border-indigo-500 transition-colors"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-sm font-medium text-gray-300 hover:underline"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-6 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Creating...' : 'Create Channel'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
