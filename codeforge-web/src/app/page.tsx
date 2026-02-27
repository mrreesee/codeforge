"use client";

import React, { useState } from 'react';
import { Hash, Volume2, Plus, Search, Bell, Settings } from 'lucide-react';
import { CollaborationProvider } from '../components/CollaborationProvider';
import dynamic from 'next/dynamic';
import { VoiceChannel } from '../components/VoiceChannel';
import { AiReviewButton } from '../components/AiReviewButton';
import { AuthModal } from '../components/AuthModal';
import { LocalExplorer } from '../components/LocalExplorer';
import { IntegratedTerminal } from '../components/IntegratedTerminal';
import { CreateChannelModal } from '../components/CreateChannelModal';

const CollaborativeEditor = dynamic<{ language: string; channelId: string }>(
  () => import('../components/CollaborativeEditor').then((mod) => mod.CollaborativeEditor),
  { ssr: false }
);

export default function Home() {
  const [activeTab, setActiveTab] = useState<'Code' | 'Terminal'>('Code');
  const [editorLanguage, setEditorLanguage] = useState<string>('typescript');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [username, setUsername] = useState<string>('Developer');
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);

  // Phase 5: Voice & Channel Management
  const serverId = "00000000-0000-0000-0000-000000000001"; // MVP default server
  const [channels, setChannels] = useState<{ id: string; name: string; type: string }[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string>("00000000-0000-0000-0000-000000000001");
  const [activeChannelName, setActiveChannelName] = useState<string>("general-ui");
  const [isCreateChannelModalOpen, setIsCreateChannelModalOpen] = useState(false);

  const fetchChannels = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5152";
      const res = await fetch(`${apiUrl}/api/v1/servers/${serverId}/channels`);
      if (res.ok) {
        const data = await res.json();
        setChannels(data);
      }
    } catch (e) {
      console.error("[Channels] Fetch Error:", e);
    }
  };

  React.useEffect(() => {
    fetchChannels();
    const token = localStorage.getItem('codeforge_token');
    const storedUsername = localStorage.getItem('codeforge_username');
    if (token) {
      setIsAuthenticated(true);
      if (storedUsername) setUsername(storedUsername);
    }
    setIsCheckingAuth(false);
  }, []);

  if (isCheckingAuth) {
    return <div className="h-screen w-full bg-[#18181B] flex items-center justify-center text-gray-400">Loading CodeForge...</div>;
  }

  if (!isAuthenticated) {
    return <AuthModal onSuccess={(token, user) => { setIsAuthenticated(true); setUsername(user); }} />;
  }

  return (
    <CollaborationProvider>
      <div className="flex h-screen w-full bg-[#1E1E1E] text-gray-300 font-sans overflow-hidden selection:bg-indigo-500/30">

        {/* 1. Server Sidebar (Discord Style) */}
        <div className="w-[72px] min-w-[72px] bg-[#18181B] flex flex-col items-center py-4 gap-3 border-r border-[#27272A]/50 z-20 shadow-xl">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold cursor-pointer hover:rounded-xl transition-all duration-300 shadow-lg shadow-indigo-600/20">
            CF
          </div>
          <div className="w-8 h-[2px] bg-[#27272A] rounded"></div>
          <div
            onClick={() => setIsCreateChannelModalOpen(true)}
            className="w-12 h-12 bg-[#27272A] hover:bg-indigo-500 hover:text-white rounded-[24px] hover:rounded-xl transition-all duration-300 flex items-center justify-center cursor-pointer text-green-500 hover:shadow-lg"
          >
            <Plus size={24} />
          </div>
        </div>

        {/* 2. Channel Sidebar (Rooms) */}
        <div className="w-64 min-w-[256px] bg-[#222225] flex flex-col border-r border-[#27272A]/50 z-10">
          <div className="h-14 flex items-center px-4 font-bold text-gray-100 border-b border-[#27272A]/50 shadow-sm cursor-pointer hover:bg-[#27272A]/30 transition-colors">
            Dream Team Server
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-6 custom-scrollbar">

            {/* Text/Code Channels */}
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1 flex items-center justify-between group">
                <span>CODE CHANNELS</span>
                <Plus
                  size={14}
                  onClick={() => setIsCreateChannelModalOpen(true)}
                  className="opacity-0 group-hover:opacity-100 cursor-pointer hover:text-gray-300 transition-opacity"
                />
              </div>
              <div className="flex flex-col space-y-0.5">
                {channels.filter(c => c.type === 'Code').map(c => (
                  <div
                    key={c.id}
                    onClick={() => { setActiveChannelId(c.id); setActiveChannelName(c.name); setActiveTab('Code'); }}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors ${activeChannelId === c.id ? 'bg-[#3B3B42] text-gray-100' : 'text-gray-400 hover:bg-[#27272A] hover:text-gray-200'}`}
                  >
                    <Hash size={18} />
                    <span className="truncate">{c.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Voice Channels */}
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1 flex items-center justify-between group">
                <span>VOICE CHANNELS</span>
                <Plus
                  size={14}
                  onClick={() => setIsCreateChannelModalOpen(true)}
                  className="opacity-0 group-hover:opacity-100 cursor-pointer hover:text-gray-300 transition-opacity"
                />
              </div>
              <div className="flex flex-col space-y-0.5">
                {channels.filter(c => c.type === 'Voice').map(c => (
                  <div key={c.id} className="flex items-center gap-2 px-2 py-1.5 text-gray-400 hover:bg-[#27272A] hover:text-gray-200 rounded-md cursor-pointer transition-colors">
                    <Volume2 size={18} />
                    <span className="truncate">{c.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Tauri Local Explorer (Phase 4) */}
            <LocalExplorer />

          </div>

          {/* User Status Area */}
          <div className="h-14 bg-[#1E1E21] border-t border-[#27272A]/50 flex items-center px-3 justify-between">
            <div className="flex items-center gap-2 cursor-pointer hover:bg-[#27272A] p-1.5 rounded-md transition-colors flex-1">
              <div className="relative">
                <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-sm font-medium text-white shadow-sm">
                  U
                </div>
                <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#1E1E21]"></div>
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-gray-100 leading-tight">{username}</span>
                <span className="text-[11px] text-gray-400 leading-tight">Online</span>
              </div>
            </div>
            <div className="flex gap-1">
              <div className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-[#27272A] rounded-md cursor-pointer transition-colors"><Settings size={18} /></div>
            </div>
          </div>
        </div>

        {/* 3. Main Editor Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#1E1E1E]">

          {/* Editor Top Bar */}
          <div className="h-14 border-b border-[#27272A]/60 flex items-center justify-between px-4 bg-[#1E1E1E]/95 backdrop-blur z-10">
            <div className="flex items-center gap-3">
              <Hash size={20} className="text-gray-400" />
              <span className="font-bold text-gray-100 tracking-wide text-lg">{activeChannelName}</span>
              <div className="w-px h-5 bg-[#27272A] mx-1"></div>

              {/* Tab Switcher (Phase 4) */}
              <div className="flex bg-[#18181B] rounded-lg p-0.5 border border-[#27272A]">
                <button onClick={() => setActiveTab('Code')} className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${activeTab === 'Code' ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200 hover:bg-[#27272A]/50'}`}>Editor</button>
                <button onClick={() => setActiveTab('Terminal')} className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${activeTab === 'Terminal' ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200 hover:bg-[#27272A]/50'}`}>Terminal</button>
              </div>

              <div className="w-px h-5 bg-[#27272A] mx-1"></div>

              {/* Language Picker (Phase 3) */}
              <select
                value={editorLanguage}
                onChange={(e) => setEditorLanguage(e.target.value)}
                className="bg-[#18181B] text-gray-300 text-sm border border-[#27272A] rounded-md px-2 py-1 outline-none focus:border-indigo-500 transition-colors"
                title="Select language"
              >
                <option value="typescript">TypeScript</option>
                <option value="csharp">C#</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
                <option value="python">Python</option>
                <option value="go">Go</option>
                <option value="rust">Rust</option>
              </select>
            </div>
            <div className="flex items-center gap-4 text-gray-400">
              <div className="relative cursor-pointer hover:text-gray-200 transition-colors">
                <Bell size={20} />
              </div>
              <div className="relative cursor-pointer hover:text-gray-200 transition-colors">
                <div className="flex items-center bg-[#18181B] px-2 py-1 rounded-md text-sm border border-[#27272A] w-48 justify-between">
                  <span>Search</span>
                  <Search size={14} className="text-gray-500" />
                </div>
              </div>
            </div>
          </div>

          {/* Editor Body */}
          <div className="flex-1 relative flex flex-col">
            {/* Code Area */}
            <div className={`flex-1 ${activeTab === 'Code' ? 'block' : 'hidden'} relative z-0`}>
              <CollaborativeEditor key={activeChannelId} channelId={activeChannelId} language={editorLanguage} />
            </div>

            {/* Terminal Area */}
            <div className={`flex-1 ${activeTab === 'Terminal' ? 'flex' : 'hidden'} bg-[#18181B] flex-col w-full h-full`}>
              {activeTab === 'Terminal' && <IntegratedTerminal />}
            </div>

            {/* AI Review Smart Component */}
            <AiReviewButton language={editorLanguage} />
          </div>
        </div>

        {/* 4. Voice Channel Sidebar Right */}
        <VoiceChannel channelName="Architecture Sync" />

      </div>

      {isCreateChannelModalOpen && (
        <CreateChannelModal
          serverId={serverId}
          onClose={() => setIsCreateChannelModalOpen(false)}
          onChannelCreated={fetchChannels}
        />
      )}
    </CollaborationProvider>
  );
}
