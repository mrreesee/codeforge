"use client";

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCollaboration } from './CollaborationProvider';
import { Mic, MicOff, PhoneOff, Video, VideoOff, MonitorUp, Minimize2, Maximize2 } from 'lucide-react';
import Peer from 'simple-peer';
import { Rnd } from 'react-rnd';

interface PeerObj {
    peerId: string;
    peer: Peer.Instance;
    stream?: MediaStream;
}

export const VoiceChannel: React.FC<{ channelName?: string }> = ({ channelName = "Standup Room" }) => {
    const { connection, isConnected, onWebrtcSignal, onUserJoined, onUserLeft } = useCollaboration();

    const [inCall, setInCall] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false); // To hide the floating window if needed
    const [isFullscreen, setIsFullscreen] = useState(false); // Fullscreen mode for the floating window

    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(true);
    const [isScreenSharing, setIsScreenSharing] = useState(false);

    const [peers, setPeers] = useState<PeerObj[]>([]);

    // We use a state to force re-render when local stream tracks change
    const [localStreamObj, setLocalStreamObj] = useState<MediaStream | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);
    const peersRef = useRef<PeerObj[]>([]);

    const removePeer = React.useCallback((peerId: string) => {
        const pObj = peersRef.current.find(p => p.peerId === peerId);
        if (pObj) {
            pObj.peer.destroy();
        }
        peersRef.current = peersRef.current.filter(p => p.peerId !== peerId);
        setPeers([...peersRef.current]);
    }, []);

    const createPeer = React.useCallback((targetUserId: string, initiator: boolean, stream: MediaStream): Peer.Instance => {
        const peer = new Peer({
            initiator,
            trickle: true,
            stream,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:global.stun.twilio.com:3478' }
                ]
            }
        });

        peer.on('signal', signal => {
            if (connection && connection.state === 'Connected') {
                connection.invoke("SendWebrtcSignal", targetUserId, JSON.stringify(signal));
            }
        });

        peer.on('stream', remoteStream => {
            console.log(`[WebRTC] Received remote stream from ${targetUserId}`);
            setPeers(prev => prev.map(p => {
                if (p.peerId === targetUserId) {
                    return { ...p, stream: remoteStream };
                }
                return p;
            }));
        });

        peer.on('error', err => console.error(`[WebRTC] Peer error with ${targetUserId}:`, err));

        peer.on('close', () => {
            console.log(`[WebRTC] Peer connection closed with ${targetUserId}`);
            removePeer(targetUserId);
        });

        return peer;
    }, [connection, removePeer]);

    const addPeerObj = React.useCallback((pObj: PeerObj) => {
        peersRef.current.push(pObj);
        setPeers([...peersRef.current]);
    }, []);

    useEffect(() => {
        if (!inCall || !isConnected) return;

        const cleanupUserJoined = onUserJoined((newUserId) => {
            const peer = createPeer(newUserId, true, localStreamRef.current!);
            addPeerObj({ peerId: newUserId, peer });
        });

        const cleanupUserLeft = onUserLeft((leftUserId) => {
            removePeer(leftUserId);
        });

        const cleanupWebrtcSignal = onWebrtcSignal((fromUserId, signalPayload) => {
            const signal = JSON.parse(signalPayload);
            let existingPeerObj = peersRef.current.find(p => p.peerId === fromUserId);

            if (signal.type === 'offer') {
                if (!existingPeerObj) {
                    const peer = createPeer(fromUserId, false, localStreamRef.current!);
                    existingPeerObj = { peerId: fromUserId, peer };
                    addPeerObj(existingPeerObj);
                }
                existingPeerObj.peer.signal(signal);
            } else if (existingPeerObj) {
                existingPeerObj.peer.signal(signal);
            } else if (signal.type === 'request_offer') {
                if (!existingPeerObj) {
                    const peer = createPeer(fromUserId, true, localStreamRef.current!);
                    addPeerObj({ peerId: fromUserId, peer });
                }
            }
        });

        return () => {
            cleanupUserJoined();
            cleanupUserLeft();
            cleanupWebrtcSignal();
        };
    }, [inCall, isConnected, onUserJoined, onUserLeft, onWebrtcSignal, createPeer, addPeerObj, removePeer]);

    useEffect(() => {
        return () => {
            leaveCall(); // cleanup on unmount
        };
    }, []);

    const startCall = async () => {
        try {
            let stream: MediaStream;
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    audio: true,
                    video: false // always start unmuted audio but no video
                });
            } catch (err) {
                console.warn("[WebRTC] Real media failed, using mock stream:", err);
                // Create a fake audio track and video track so the UI logic doesn't crash
                const canvas = document.createElement('canvas');
                canvas.width = 640; canvas.height = 480;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.fillStyle = 'green';
                    ctx.fillRect(0, 0, 640, 480);
                }
                const fakeStream = canvas.captureStream(15);

                const audioCtx = new AudioContext();
                const oscillator = audioCtx.createOscillator();
                const dst = audioCtx.createMediaStreamDestination();
                oscillator.connect(dst);
                oscillator.start();
                fakeStream.addTrack(dst.stream.getAudioTracks()[0]);

                stream = fakeStream;
            }

            localStreamRef.current = stream;
            setLocalStreamObj(stream);
            setInCall(true);
            setIsMinimized(false);
            setIsFullscreen(false);
            setIsVideoOff(true);
            setIsScreenSharing(false);

            if (connection && isConnected) {
                connection.invoke("SendWebrtcSignal", "ALL", JSON.stringify({ type: "request_offer" })).catch(() => { });
            }

        } catch (error) {
            console.error("Error accessing media devices.", error);
            alert("Kamera veya mikrofona erişilemedi! Lütfen tarayıcı izinlerini kontrol edin.");
        }
    };

    const leaveCall = async () => {
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => track.stop());
        }
        peersRef.current.forEach(p => p.peer.destroy());
        peersRef.current = [];
        setPeers([]);
        setInCall(false);
        setIsScreenSharing(false);
        setIsVideoOff(true);
        setIsFullscreen(false);
        setLocalStreamObj(null);
    };

    const toggleMute = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getAudioTracks().forEach(track => {
                track.enabled = !track.enabled;
            });
            setIsMuted(!isMuted);
        }
    };

    const toggleVideo = async () => {
        if (!localStreamRef.current) return;

        if (isVideoOff) {
            try {
                const newStream = await navigator.mediaDevices.getUserMedia({ video: true });
                const newVideoTrack = newStream.getVideoTracks()[0];

                // Remove any existing video tracks (like mock canvas track)
                const oldVideoTracks = localStreamRef.current.getVideoTracks();
                oldVideoTracks.forEach(t => {
                    t.stop();
                    localStreamRef.current!.removeTrack(t);
                });

                localStreamRef.current.addTrack(newVideoTrack);
                setLocalStreamObj(new MediaStream(localStreamRef.current.getTracks())); // Force UI update

                peersRef.current.forEach(pObj => {
                    if (oldVideoTracks.length > 0) {
                        pObj.peer.replaceTrack(oldVideoTracks[0], newVideoTrack, localStreamRef.current!);
                    } else {
                        pObj.peer.addTrack(newVideoTrack, localStreamRef.current!);
                    }
                });

                setIsVideoOff(false);
            } catch (err) {
                console.error("Failed to add video track", err);
                alert("Kamera açılamıyor. Tarayıcı izinlerini kontrol edin.");
            }
        } else {
            const videoTracks = localStreamRef.current.getVideoTracks();
            if (videoTracks.length > 0) {
                videoTracks[0].stop();
                localStreamRef.current.removeTrack(videoTracks[0]);
                setLocalStreamObj(new MediaStream(localStreamRef.current.getTracks())); // Force UI update

                // Track removal for simple-peer requires renegotiation, which might be complex, 
                // but just removing it from the stream limits what is sent. 
                // For a robust implementation we should call replaceTrack to a null track, but MVP:
                peersRef.current.forEach(pObj => {
                    pObj.peer.removeTrack(videoTracks[0], localStreamRef.current!);
                });
            }
            setIsVideoOff(true);
        }
    };

    const toggleScreenShare = async () => {
        if (!localStreamRef.current) return;

        if (isScreenSharing) {
            // Stop screen sharing -> fall back to camera if it was on
            const screenTracks = localStreamRef.current.getVideoTracks();

            screenTracks.forEach(t => {
                t.stop();
                localStreamRef.current?.removeTrack(t);
            });

            setLocalStreamObj(new MediaStream(localStreamRef.current!.getTracks()));
            setIsScreenSharing(false);

            if (!isVideoOff) {
                const camStream = await navigator.mediaDevices.getUserMedia({ video: true });
                const camTrack = camStream.getVideoTracks()[0];
                localStreamRef.current.addTrack(camTrack);
                setLocalStreamObj(new MediaStream(localStreamRef.current.getTracks()));
                peersRef.current.forEach(pObj => pObj.peer.replaceTrack(screenTracks[0], camTrack, localStreamRef.current!));
            }
        } else {
            try {
                const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                const screenTrack = screenStream.getVideoTracks()[0];

                screenTrack.onended = () => {
                    toggleScreenShare();
                };

                const oldVideoTrack = localStreamRef.current.getVideoTracks()[0];

                if (oldVideoTrack) {
                    localStreamRef.current.removeTrack(oldVideoTrack);
                    oldVideoTrack.stop();
                }

                localStreamRef.current.addTrack(screenTrack);
                setLocalStreamObj(new MediaStream(localStreamRef.current.getTracks()));

                peersRef.current.forEach(pObj => {
                    if (oldVideoTrack) {
                        pObj.peer.replaceTrack(oldVideoTrack, screenTrack, localStreamRef.current!);
                    } else {
                        pObj.peer.addTrack(screenTrack, localStreamRef.current!);
                    }
                });

                setIsScreenSharing(true);
            } catch (err) {
                console.error("Screen share failed", err);
            }
        }
    };

    const useVolumeMeter = (stream: MediaStream | null) => {
        const [isSpeaking, setIsSpeaking] = useState(false);
        useEffect(() => {
            if (!stream || stream.getAudioTracks().length === 0) return;
            let audioCtx: AudioContext;
            let analyser: AnalyserNode;
            let microphone: MediaStreamAudioSourceNode;
            let animationFrame: number;

            try {
                audioCtx = new window.AudioContext();
                analyser = audioCtx.createAnalyser();
                analyser.fftSize = 256;
                microphone = audioCtx.createMediaStreamSource(stream);
                microphone.connect(analyser);

                const dataArray = new Uint8Array(analyser.frequencyBinCount);
                const checkVolume = () => {
                    analyser.getByteFrequencyData(dataArray);
                    let sum = 0;
                    for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
                    const average = sum / dataArray.length;
                    setIsSpeaking(average > 15);
                    animationFrame = requestAnimationFrame(checkVolume);
                };
                checkVolume();
            } catch (e) { console.warn("Volume meter error", e); }

            return () => {
                if (animationFrame) cancelAnimationFrame(animationFrame);
                if (microphone) microphone.disconnect();
                if (audioCtx && audioCtx.state !== 'closed') audioCtx.close().catch(() => { });
            };
        }, [stream]);
        return isSpeaking;
    };

    // Component to properly map a local stream to the video element
    const LocalVideo = ({ stream, isVideoOn, isSharing }: { stream: MediaStream | null, isVideoOn: boolean, isSharing: boolean }) => {
        const ref = useRef<HTMLVideoElement>(null);
        const isSpeaking = useVolumeMeter(stream);

        useEffect(() => {
            if (ref.current && stream) {
                ref.current.srcObject = stream;
            }
        }, [stream]);

        const borderClass = isSpeaking ? "border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]" : "border-[#3F3F46]";

        if (!isVideoOn && !isSharing) {
            return (
                <div className={`relative flex items-center justify-center flex-1 min-h-[150px] bg-black/40 rounded-lg overflow-hidden border-2 transition-all duration-200 ${borderClass}`}>
                    <div className="w-16 h-16 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-white text-xl">
                        You
                    </div>
                </div>
            );
        }

        return (
            <div className={`relative flex-1 min-h-[150px] bg-black/40 rounded-lg overflow-hidden border-2 transition-all duration-200 ${borderClass}`}>
                <video ref={ref} autoPlay muted playsInline className="w-full h-full object-contain" />
                <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-0.5 rounded text-xs text-white">
                    You {isSharing ? "(Sharing Screen)" : ""}
                </div>
            </div>
        );
    };

    // Component to map remote stream
    const RemoteVideo = ({ stream, peerId }: { stream?: MediaStream, peerId: string }) => {
        const ref = useRef<HTMLVideoElement>(null);
        const isSpeaking = useVolumeMeter(stream || null);

        useEffect(() => {
            if (ref.current && stream) ref.current.srcObject = stream;
        }, [stream]);

        const borderClass = isSpeaking ? "border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]" : "border-[#3F3F46]";

        return (
            <div className={`relative flex-1 min-h-[150px] bg-black/40 rounded-lg overflow-hidden border-2 transition-all duration-200 ${borderClass}`}>
                {stream ? (
                    <video ref={ref} autoPlay playsInline className="w-full h-full object-contain" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500 text-xs">Connecting...</div>
                )}
                <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-0.5 rounded text-xs text-white">
                    {peerId.substring(0, 4)}
                </div>
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full bg-[#18181B] border-l border-[#27272A]/50 w-72">
            <div className="h-14 border-b border-[#27272A]/60 flex items-center px-4 font-bold text-gray-200 shadow-sm bg-[#1E1E1E]/50">
                🔊 {channelName}
            </div>

            <div className="flex-1 p-4 flex flex-col items-center justify-center relative">
                {!inCall ? (
                    <>
                        <div className="text-gray-500 text-sm text-center px-4 leading-relaxed mb-6">
                            Join the voice channel to discuss code architecture in real-time.
                        </div>
                        <button
                            onClick={startCall}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-md font-semibold transition-all shadow-lg hover:shadow-emerald-600/20 w-full"
                        >
                            Join Voice
                        </button>
                    </>
                ) : (
                    <div className="w-full text-center">
                        <div className="mb-4 text-emerald-400 font-medium animate-pulse tracking-wide">
                            Connected ({peers.length + 1} participant{peers.length > 0 ? "s" : ""})
                        </div>
                        <button
                            onClick={() => setIsMinimized(!isMinimized)}
                            className="text-gray-300 hover:text-white bg-[#27272A] hover:bg-[#3F3F46] px-4 py-2 rounded-md transition-all w-full flex items-center justify-center gap-2 mb-2"
                        >
                            {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                            {isMinimized ? "Show Call Window" : "Hide Call Window"}
                        </button>
                        <button
                            onClick={leaveCall}
                            className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-md transition-all font-semibold w-full flex items-center justify-center gap-2"
                        >
                            <PhoneOff size={16} />
                            Disconnect
                        </button>
                    </div>
                )}
            </div>

            {/* Draggable & Resizable Call Overlay */}
            {inCall && !isMinimized && typeof document !== 'undefined' && createPortal(
                <Rnd
                    size={isFullscreen ? { width: '100%', height: '100%' } : undefined}
                    position={isFullscreen ? { x: 0, y: 0 } : undefined}
                    disableDragging={isFullscreen}
                    enableResizing={!isFullscreen}
                    default={{
                        x: window.innerWidth - 650, // default position near the right edge
                        y: 100,
                        width: 600,
                        height: 480
                    }}
                    minWidth={300}
                    minHeight={300}
                    bounds="window"
                    dragHandleClassName="vc-drag-handle"
                    className="z-[9999] bg-[#18181B] border border-[#3F3F46] rounded-xl shadow-2xl flex flex-col overflow-hidden"
                >
                    {/* Header Bar */}
                    <div className="vc-drag-handle bg-[#1E1E1E] border-b border-[#3F3F46] p-3 flex items-center justify-between cursor-move select-none">
                        <div className="font-semibold text-gray-200 flex items-center gap-2">
                            🔊 {channelName}
                        </div>
                        <div className="flex items-center gap-1">
                            <button onClick={() => setIsFullscreen(!isFullscreen)} className="text-gray-400 hover:text-white p-1 rounded hover:bg-[#3F3F46] transition-colors" title={isFullscreen ? "Restore" : "Fullscreen"}>
                                {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                            </button>
                            <button onClick={() => setIsMinimized(true)} className="text-gray-400 hover:text-white p-1 rounded hover:bg-[#3F3F46] transition-colors" title="Minimize">
                                <Minimize2 size={18} />
                            </button>
                        </div>
                    </div>

                    {/* Grid Area */}
                    <div className="flex-1 p-3 overflow-y-auto bg-[#18181B] flex flex-wrap gap-3 content-start">
                        {/* We use grid-cols style approach but with flex wrap for resizable containers */}
                        <LocalVideo stream={localStreamObj} isVideoOn={!isVideoOff} isSharing={isScreenSharing} />

                        {peers.map((p) => (
                            <RemoteVideo key={p.peerId} stream={p.stream} peerId={p.peerId} />
                        ))}
                    </div>

                    {/* Controls Footer */}
                    <div className="bg-[#1E1E1E] p-3 flex justify-center items-center gap-4">
                        <button
                            onClick={toggleMute}
                            title={isMuted ? "Unmute" : "Mute"}
                            className={`p-3 rounded-full transition-all shadow-md ${isMuted ? 'bg-red-500/90 hover:bg-red-400' : 'bg-[#2A2A30] hover:bg-[#3F3F46] border border-[#3F3F46]'}`}
                        >
                            {isMuted ? <MicOff size={20} className="text-white" /> : <Mic size={20} className="text-gray-200" />}
                        </button>

                        <button
                            onClick={toggleVideo}
                            title={isVideoOff ? "Turn on Camera" : "Turn off Camera"}
                            className={`p-3 rounded-full transition-all shadow-md ${isVideoOff ? 'bg-red-500/90 hover:bg-red-400' : 'bg-[#2A2A30] hover:bg-[#3F3F46] border border-[#3F3F46]'}`}
                        >
                            {isVideoOff ? <VideoOff size={20} className="text-white" /> : <Video size={20} className="text-gray-200" />}
                        </button>

                        <button
                            onClick={toggleScreenShare}
                            title={isScreenSharing ? "Stop Sharing" : "Share Screen"}
                            className={`p-3 rounded-full transition-all shadow-md ${isScreenSharing ? 'bg-blue-600 hover:bg-blue-500' : 'bg-[#2A2A30] hover:bg-[#3F3F46] border border-[#3F3F46]'}`}
                        >
                            <MonitorUp size={20} className="text-white" />
                        </button>

                        <div className="w-px h-10 bg-[#3F3F46] my-auto mx-2"></div>

                        <button
                            onClick={leaveCall}
                            title="Disconnect"
                            className="p-3 rounded-full bg-red-600 hover:bg-red-500 transition-all shadow-md"
                        >
                            <PhoneOff size={20} className="text-white" />
                        </button>
                    </div>
                </Rnd>,
                document.body
            )}
        </div>
    );
};
