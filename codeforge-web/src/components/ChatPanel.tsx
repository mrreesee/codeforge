"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Send } from 'lucide-react';
import { useCollaboration } from './CollaborationProvider';
import { useAppStore } from '../store/useAppStore';

interface ChatMessage {
    id: string;
    userId: string;
    username: string;
    text: string;
    timestamp: Date;
}

export const ChatPanel: React.FC = () => {
    const { connection, isConnected } = useCollaboration();
    const { activeChannelId, activeChannelName, username } = useAppStore();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Scroll to bottom whenever messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Listen to incoming messages via SignalR
    useEffect(() => {
        if (!connection) return;

        const onReceiveMessage = (channelId: string, senderId: string, senderName: string, message: string) => {
            if (channelId === activeChannelId) {
                setMessages(prev => [...prev, {
                    id: Math.random().toString(36).substring(2, 9),
                    userId: senderId,
                    username: senderName,
                    text: message,
                    timestamp: new Date()
                }]);
            }
        };

        connection.on("ReceiveChatMessage", onReceiveMessage);

        return () => {
            connection.off("ReceiveChatMessage", onReceiveMessage);
        };
    }, [connection, activeChannelId]);

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputText.trim() || !isConnected || !connection) return;

        try {
            await connection.invoke("SendChatMessage", activeChannelId, inputText.trim());
            setInputText("");
        } catch (err) {
            console.error("Error sending message:", err);
        }
    };

    return (
        <div className="flex flex-col h-full bg-[#18181B] border-l border-[#27272A]/50 w-72">
            <div className="h-14 border-b border-[#27272A]/60 flex items-center px-4 font-bold text-gray-200 bg-[#1E1E1E]/50 shrink-0">
                💬 {activeChannelName} Chat
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                {messages.length === 0 ? (
                    <div className="text-gray-500 text-xs text-center mt-4">No messages yet. Start the conversation!</div>
                ) : (
                    messages.map((msg) => (
                        <div key={msg.id} className={`flex flex-col ${msg.username === username ? 'items-end' : 'items-start'}`}>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-[11px] font-bold text-gray-400">{msg.username}</span>
                                <span className="text-[9px] text-gray-500">{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <div className={`px-3 py-1.5 rounded-lg text-sm max-w-[90%] break-words shadow-sm ${msg.username === username ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-[#27272A] text-gray-200 rounded-bl-none'}`}>
                                {msg.text}
                            </div>
                        </div>
                    ))
                )}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="p-3 border-t border-[#27272A]/60 bg-[#18181B] shrink-0">
                <div className="relative flex items-center">
                    <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder={`Message #${activeChannelName}`}
                        className="w-full bg-[#27272A] text-gray-200 text-sm rounded-md pl-3 pr-10 py-2 border border-[#3F3F46] focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-gray-500"
                    />
                    <button
                        type="submit"
                        disabled={!inputText.trim() || !isConnected}
                        className="absolute right-2 p-1 text-gray-400 hover:text-indigo-400 disabled:opacity-50 disabled:hover:text-gray-400 transition-colors"
                    >
                        <Send size={16} />
                    </button>
                </div>
            </form>
        </div>
    );
};
