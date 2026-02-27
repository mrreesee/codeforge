"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import * as Y from 'yjs';

interface CollaborationContextType {
    connection: signalR.HubConnection | null;
    ydoc: Y.Doc | null;
    isConnected: boolean;
    joinChannel: (channelId: string) => Promise<void>;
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

    useEffect(() => {
        let currentConnection: signalR.HubConnection | null = null;
        let currentYdoc: Y.Doc | null = null;
        let isMounted = true;

        async function initAuthAndConnection() {
            try {
                // 1. Read JWT Token from LocalStorage (Provided by AuthModal)
                const token = localStorage.getItem('codeforge_token');
                if (!token) {
                    throw new Error("No authentication token found in browser storage.");
                }

                if (!isMounted) return;

                // 2. Initialize SignalR Connection to C# Backend with Token
                currentConnection = new signalR.HubConnectionBuilder()
                    .withUrl("http://127.0.0.1:5152/ws/v1/collaboration", {
                        accessTokenFactory: () => token,
                        skipNegotiation: true,
                        transport: signalR.HttpTransportType.WebSockets
                    })
                    .withAutomaticReconnect()
                    .build();

                // 3. Initialize Yjs Document
                currentYdoc = new Y.Doc();

                // Utility: Convert base64 string to Uint8Array
                const base64ToUint8Array = (base64: string) => {
                    const binaryString = window.atob(base64);
                    const len = binaryString.length;
                    const bytes = new Uint8Array(len);
                    for (let i = 0; i < len; i++) {
                        bytes[i] = binaryString.charCodeAt(i);
                    }
                    return bytes;
                };

                // Utility: Convert Uint8Array to base64 string
                const uint8ArrayToBase64 = (bytes: Uint8Array) => {
                    let binary = '';
                    for (let i = 0; i < bytes.byteLength; i++) {
                        binary += String.fromCharCode(bytes[i]);
                    }
                    return window.btoa(binary);
                };

                // 4. Listen for Yjs Local Updates -> Send to SignalR
                currentYdoc.on('update', (update: Uint8Array) => {
                    if (currentConnection && currentConnection.state === signalR.HubConnectionState.Connected) {
                        const base64Update = uint8ArrayToBase64(update);
                        currentConnection.send("BroadcastDocumentUpdate", "00000000-0000-0000-0000-000000000001", base64Update);
                    }
                });

                setConnection(currentConnection);
                setYdoc(currentYdoc);

                // Start connection
                if (currentConnection.state === signalR.HubConnectionState.Disconnected) {
                    await currentConnection.start();
                }

                if (!isMounted) {
                    currentConnection.stop().catch(() => { });
                    return;
                }

                console.log("[SignalR] Connected to CodeForge API (127.0.0.1)");
                setIsConnected(true);

                currentConnection.on("ReceiveDocumentUpdate", (base64UpdateData: string) => {
                    const updateBuffer = base64ToUint8Array(base64UpdateData);
                    if (currentYdoc) {
                        Y.applyUpdate(currentYdoc, updateBuffer);
                    }
                });

                // Join the hardcoded MVP room so broadcast actually reaches us
                if (isMounted && currentConnection.state === signalR.HubConnectionState.Connected) {
                    await currentConnection.invoke("JoinChannel", "00000000-0000-0000-0000-000000000001");
                    console.log("[SignalR] Successfully Joined MVP Channel");
                }

            } catch (err: unknown) {
                // Ignore the AbortError from React StrictMode during dev
                if (err instanceof Error && err.message.includes('stopped during negotiation')) {
                    console.log("[SignalR] Connection aborted gracefully due to component unmount (React StrictMode).");
                } else {
                    console.error("[Auth/SignalR] Initialization Failed:", err);
                }
            }
        }

        initAuthAndConnection();

        return () => {
            isMounted = false;
            if (currentConnection) {
                currentConnection.stop().catch(err => console.log("[SignalR] Stop error ignored: ", err));
            }
            if (currentYdoc) { currentYdoc.destroy(); }
        };
    }, []);

    const joinChannel = async (channelId: string) => {
        if (connection && connection.state === signalR.HubConnectionState.Connected) {
            await connection.invoke("JoinChannel", channelId);
            console.log(`[SignalR] Joined Channel: ${channelId}`);
        }
    };

    return (
        <CollaborationContext.Provider value={{ connection, ydoc, isConnected, joinChannel }}>
            {children}
        </CollaborationContext.Provider>
    );
};
