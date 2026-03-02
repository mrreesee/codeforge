import { create } from 'zustand';

export interface Channel {
    id: string;
    name: string;
    type: string;
}

export interface Server {
    id: string;
    name: string;
}

interface AppState {
    // UI & Navigation
    activeTab: 'Code' | 'Terminal';
    setActiveTab: (tab: 'Code' | 'Terminal') => void;

    editorLanguage: string;
    setEditorLanguage: (lang: string) => void;

    isCreateChannelModalOpen: boolean;
    setIsCreateChannelModalOpen: (isOpen: boolean) => void;

    // Auth State
    isAuthenticated: boolean;
    setIsAuthenticated: (auth: boolean) => void;
    username: string;
    setUsername: (name: string) => void;
    isCheckingAuth: boolean;
    setIsCheckingAuth: (checking: boolean) => void;

    // Servers & Channels
    userServers: Server[];
    setUserServers: (servers: Server[]) => void;

    serverId: string;
    setServerId: (id: string) => void;

    channels: Channel[];
    setChannels: (channels: Channel[]) => void;

    activeChannelId: string;
    setActiveChannelId: (id: string) => void;

    activeChannelName: string;
    setActiveChannelName: (name: string) => void;

    isActionServerModalOpen: boolean;
    setIsActionServerModalOpen: (isOpen: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
    activeTab: 'Code',
    setActiveTab: (tab) => set({ activeTab: tab }),

    editorLanguage: 'typescript',
    setEditorLanguage: (lang) => set({ editorLanguage: lang }),

    isCreateChannelModalOpen: false,
    setIsCreateChannelModalOpen: (isOpen) => set({ isCreateChannelModalOpen: isOpen }),

    isAuthenticated: false,
    setIsAuthenticated: (auth) => set({ isAuthenticated: auth }),

    username: 'Developer',
    setUsername: (name) => set({ username: name }),

    isCheckingAuth: true,
    setIsCheckingAuth: (checking) => set({ isCheckingAuth: checking }),

    userServers: [],
    setUserServers: (servers) => set({ userServers: servers }),

    serverId: "",
    setServerId: (id) => set({ serverId: id }),

    channels: [],
    setChannels: (channels) => set({ channels }),

    activeChannelId: "",
    setActiveChannelId: (id) => set({ activeChannelId: id }),

    activeChannelName: "",
    setActiveChannelName: (name) => set({ activeChannelName: name }),

    isActionServerModalOpen: false,
    setIsActionServerModalOpen: (isOpen) => set({ isActionServerModalOpen: isOpen }),
}));
