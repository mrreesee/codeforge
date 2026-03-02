"use client";

import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { X, Server, Hash } from 'lucide-react';
import toast from 'react-hot-toast';

export const ActionServerModal: React.FC = () => {
    const { setIsActionServerModalOpen, setServerId, setUserServers, userServers } = useAppStore();
    const [actionType, setActionType] = useState<'create' | 'join'>('create');
    const [serverName, setServerName] = useState('');
    const [joinServerId, setJoinServerId] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        const token = localStorage.getItem('codeforge_token');
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5152";

        try {
            if (actionType === 'create') {
                const res = await fetch(`${apiUrl}/api/v1/servers`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ name: serverName })
                });

                if (res.ok) {
                    const data = await res.json();
                    setUserServers([...userServers, data]);
                    setServerId(data.id);
                    toast.success('Server created successfully!');
                    setIsActionServerModalOpen(false);
                } else {
                    toast.error('Failed to create server');
                }
            } else {
                const res = await fetch(`${apiUrl}/api/v1/servers/${joinServerId}/join`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (res.ok) {
                    // Refetch all servers to update the list
                    const getRes = await fetch(`${apiUrl}/api/v1/servers/me`, {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    if (getRes.ok) {
                        const data = await getRes.json();
                        setUserServers(data);
                        setServerId(joinServerId);
                        toast.success('Joined server successfully!');
                        setIsActionServerModalOpen(false);
                    }
                } else {
                    toast.error('Failed to join server or already a member.');
                }
            }
        } catch (e) {
            console.error(e);
            toast.error('Giriş başarısız. Lütfen tekrar deneyin.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="bg-[#18181B] w-full max-w-md p-6 rounded-2xl border border-[#27272A] shadow-2xl relative">
                <button
                    onClick={() => setIsActionServerModalOpen(false)}
                    className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
                >
                    <X size={20} />
                </button>

                <h2 className="text-2xl font-bold text-white mb-2 text-center mt-2">
                    {actionType === 'create' ? 'Create a Server' : 'Join a Server'}
                </h2>
                <p className="text-gray-400 text-sm mb-6 text-center">
                    {actionType === 'create'
                        ? 'Your server is where you and your friends hang out. Make yours and start talking.'
                        : 'Enter an Invite ID to join an existing server.'}
                </p>

                <div className="flex bg-[#27272A] p-1 rounded-xl mb-6">
                    <button
                        onClick={() => setActionType('create')}
                        className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors ${actionType === 'create' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
                    >
                        Create Server
                    </button>
                    <button
                        onClick={() => setActionType('join')}
                        className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors ${actionType === 'join' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
                    >
                        Join Server
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {actionType === 'create' ? (
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                                Server Name
                            </label>
                            <div className="relative">
                                <Server className="absolute left-3 top-3 text-gray-500" size={18} />
                                <input
                                    type="text"
                                    value={serverName}
                                    onChange={(e) => setServerName(e.target.value)}
                                    className="w-full bg-[#27272A] text-white pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder-gray-500"
                                    placeholder="My Awesome Project"
                                    required
                                />
                            </div>
                        </div>
                    ) : (
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                                Invite ID / Server ID
                            </label>
                            <div className="relative">
                                <Hash className="absolute left-3 top-3 text-gray-500" size={18} />
                                <input
                                    type="text"
                                    value={joinServerId}
                                    onChange={(e) => setJoinServerId(e.target.value)}
                                    className="w-full bg-[#27272A] text-white pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder-gray-500 font-mono text-sm"
                                    placeholder="e.g. 123e4567-e89b-12d3..."
                                    required
                                />
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-lg transition-colors shadow-lg shadow-indigo-600/20 disabled:opacity-50 mt-4"
                    >
                        {isLoading ? 'Processing...' : (actionType === 'create' ? 'Create Context' : 'Join Server')}
                    </button>
                </form>
            </div>
        </div>
    );
};
