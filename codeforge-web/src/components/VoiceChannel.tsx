"use client";

import React, { useRef, useState } from 'react';
import { useCollaboration } from './CollaborationProvider';
import { Mic, MicOff, PhoneOff } from 'lucide-react';

export const VoiceChannel: React.FC<{ channelName?: string }> = ({ channelName = "Standup Room" }) => {
    const { connection, isConnected } = useCollaboration();
    const [isMuted, setIsMuted] = useState(false);
    const [inCall, setInCall] = useState(false);

    const localVideoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRef = useRef<HTMLVideoElement>(null);

    const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);

    // Join the call
    const startCall = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            localStreamRef.current = stream;
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }
            setInCall(true);

            // Notify backend we are in voice channel
            if (connection && isConnected) {
                // simple simulated signaling logic for POC:
                connection.invoke("SendWebrtcSignal", "ALL", JSON.stringify({ type: "join_voice" }));
            }
        } catch (error) {
            console.error("Error accessing media devices.", error);
            alert("Sese erişilemedi!");
        }
    };

    const leaveCall = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => track.stop());
        }
        if (peerConnectionRef.current) {
            peerConnectionRef.current.close();
            peerConnectionRef.current = null;
        }
        setInCall(false);
    };

    const toggleMute = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getAudioTracks().forEach(track => {
                track.enabled = !track.enabled;
            });
            setIsMuted(!isMuted);
        }
    };

    return (
        <div className="flex flex-col h-full bg-[#18181B] border-l border-[#27272A]/50 w-72">
            <div className="h-14 border-b border-[#27272A]/60 flex items-center px-4 font-bold text-gray-200 shadow-sm bg-[#1E1E1E]/50">
                🔊 {channelName}
            </div>

            <div className="flex-1 p-4 flex flex-col items-center justify-center gap-6 relative">
                {/* Decorative audio waves effect when simple call is active */}
                {inCall ? (
                    <div className="flex flex-col items-center gap-4">
                        <div className="relative flex items-center justify-center w-24 h-24 rounded-full bg-emerald-600/20 border-2 border-emerald-500/50 animate-pulse">
                            <div className="w-16 h-16 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-white text-xl shadow-[0_0_15px_rgba(16,185,129,0.5)]">
                                You
                            </div>
                        </div>
                        <span className="text-emerald-400 font-medium text-sm animate-pulse tracking-wide">Connected</span>
                    </div>
                ) : (
                    <div className="text-gray-500 text-sm text-center px-4 leading-relaxed">
                        Join the voice channel to discuss code architecture in real-time.
                    </div>
                )}

                {/* Hidden Audio Elements */}
                <video ref={localVideoRef} autoPlay muted className="hidden" />
                <video ref={remoteVideoRef} autoPlay className="hidden" />

                {/* Call Controls */}
                <div className="absolute bottom-6 flex gap-3">
                    {!inCall ? (
                        <button
                            onClick={startCall}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-md font-semibold transition-all shadow-lg hover:shadow-emerald-600/20 w-full"
                        >
                            Join Voice
                        </button>
                    ) : (
                        <>
                            <button
                                onClick={toggleMute}
                                className={`p-3 rounded-full transition-all shadow-md ${isMuted ? 'bg-red-500 hover:bg-red-400' : 'bg-[#27272A] hover:bg-[#3F3F46]'}`}
                            >
                                {isMuted ? <MicOff size={20} className="text-white" /> : <Mic size={20} className="text-gray-200" />}
                            </button>
                            <button
                                onClick={leaveCall}
                                className="p-3 rounded-full bg-red-600 hover:bg-red-500 transition-all shadow-md shadow-red-900/20"
                            >
                                <PhoneOff size={20} className="text-white" />
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
