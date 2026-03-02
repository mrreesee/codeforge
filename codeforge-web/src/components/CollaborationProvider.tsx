"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from 'react';

import * as signalR from '@microsoft/signalr';
import * as Y from 'yjs';
import { useAppStore } from '../store/useAppStore';
import { toast } from 'react-hot-toast';

interface CollaborationContextType {
    connection: signalR.HubConnection | null;
    ydoc: Y.Doc | null;
    isConnected: boolean;
    joinChannel: (channelId: string) => Promise<void>;
    onWebrtcSignal: (callback: (fromUserId: string, signalPayload: string) => void) => () => void;
    onUserJoined: (callback: (userId: string) => void) => () => void;
    onUserLeft: (callback: (userId: string) => void) => () => void;
}

const CollaborationContext = createContext<CollaborationContextType | null>(null);

export const useCollaboration = () => {
    const context = useContext(CollaborationContext);
    if (!context) throw new Error('useCollaboration must be used within CollaborationProvider');
    return context;
};

export const CollaborationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [connection, setConnection] = useState<signalR.HubConnection | null>(null);
    const [ydoc, setYdoc] = useState<Y.Doc | null>(null);
    const [isConnected, setIsConnected] = useState(false);

    // Event listeners refs to keep them updated without re-registering on connection object constantly
    const webrtcSignalCallbacks = useRef<Set<(fromUserId: string, signalPayload: string) => void>>(new Set());
    const userJoinedCallbacks = useRef<Set<(userId: string) => void>>(new Set());
    const userLeftCallbacks = useRef<Set<(userId: string) => void>>(new Set());

    useEffect(() => {
        let currentConnection: signalR.HubConnection | null = null;
        let currentYdoc: Y.Doc | null = null;
        let isMounted = true;

        async function initAuthAndConnection() {
            try {
                const token = localStorage.getItem('codeforge_token');
                if (!token) throw new Error("No authentication token found in browser storage.");
                if (!isMounted) return;

                currentConnection = new signalR.HubConnectionBuilder()
                    .withUrl("http://127.0.0.1:5152/ws/v1/collaboration", {
                        accessTokenFactory: () => token,
                        skipNegotiation: true,
                        transport: signalR.HttpTransportType.WebSockets
                    })
                    .withAutomaticReconnect()
                    .build();

                currentYdoc = new Y.Doc();

                const base64ToUint8Array = (base64: string) => {
                    const binaryString = window.atob(base64);
                    const len = binaryString.length;
                    const bytes = new Uint8Array(len);
                    for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
                    return bytes;
                };

                const uint8ArrayToBase64 = (bytes: Uint8Array) => {
                    let binary = '';
                    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
                    return window.btoa(binary);
                };

                currentYdoc.on('update', (update: Uint8Array) => {
                    if (currentConnection && currentConnection.state === signalR.HubConnectionState.Connected) {
                        const base64Update = uint8ArrayToBase64(update);
                        const currentChannelId = useAppStore.getState().activeChannelId;
                        currentConnection.send("BroadcastDocumentUpdate", currentChannelId, base64Update);
                    }
                });

                // Attach WebRTC & Membership Handlers
                currentConnection.on("ReceiveDocumentUpdate", (base64UpdateData: string) => {
                    const updateBuffer = base64ToUint8Array(base64UpdateData);
                    if (currentYdoc) Y.applyUpdate(currentYdoc, updateBuffer);
                });

                currentConnection.on("ReceiveWebrtcSignal", (fromUserId: string, signalPayload: string) => {
                    webrtcSignalCallbacks.current.forEach((cb: (fromUserId: string, signalPayload: string) => void) => cb(fromUserId, signalPayload));
                });

                currentConnection.on("UserJoined", (userId: string) => {
                    toast.success(`User joined the channel!`);
                    userJoinedCallbacks.current.forEach((cb: (userId: string) => void) => cb(userId));
                });

                currentConnection.on("UserLeft", (userId: string) => {
                    toast.error(`User left the channel.`);
                    userLeftCallbacks.current.forEach((cb: (userId: string) => void) => cb(userId));
                });

                setConnection(currentConnection);
                setYdoc(currentYdoc);

                if (currentConnection.state === signalR.HubConnectionState.Disconnected) {
                    await currentConnection.start();
                }

                if (!isMounted) {
                    currentConnection.stop().catch(() => { });
                    return;
                }

                console.log("[SignalR] Connected to CodeForge API (127.0.0.1)");
                setIsConnected(true);

                if (isMounted && currentConnection.state === signalR.HubConnectionState.Connected) {
                    await currentConnection.invoke("JoinChannel", useAppStore.getState().activeChannelId);
                }

            } catch (err: unknown) {
                if (err instanceof Error && err.message.includes('stopped during negotiation')) {
                    console.log("[SignalR] Connection aborted gracefully.");
                } else {
                    console.error("[Auth/SignalR] Initialization Failed:", err);
                }
            }
        }

        initAuthAndConnection();

        return () => {
            isMounted = false;
            if (currentConnection) currentConnection.stop().catch(err => console.log("[SignalR] Stop error ignored:", err));
            if (currentYdoc) currentYdoc.destroy();
        };
    }, []);

    const joinChannel = async (channelId: string) => {
        if (connection && connection.state === signalR.HubConnectionState.Connected) {
            await connection.invoke("JoinChannel", channelId);
            console.log(`[SignalR] Joined Channel: ${channelId}`);
        }
    };

    const onWebrtcSignal = (callback: (fromUserId: string, signalPayload: string) => void) => {
        webrtcSignalCallbacks.current.add(callback);
        return () => { webrtcSignalCallbacks.current.delete(callback); }; // cleanup
    };

    const onUserJoined = (callback: (userId: string) => void) => {
        userJoinedCallbacks.current.add(callback);
        return () => { userJoinedCallbacks.current.delete(callback); };
    };

    const onUserLeft = (callback: (userId: string) => void) => {
        userLeftCallbacks.current.add(callback);
        return () => { userLeftCallbacks.current.delete(callback); };
    };

    return (
        <CollaborationContext.Provider value={{
            connection, ydoc, isConnected, joinChannel,
            onWebrtcSignal, onUserJoined, onUserLeft
        }}>
            {children}
        </CollaborationContext.Provider>
    );
};
