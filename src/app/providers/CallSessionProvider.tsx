import React, {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import { RTC_CONFIG } from "@/lib/constants/rtcConfig";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveCallRoomId,
  selectConnections,
  selectIncomingCall,
} from "@/store/selectors";
import { setIncomingCall } from "@/store/slices/authSlice";
import {
  setActiveCallRoomId,
  setIsConnectingCall,
  setIsInCall,
} from "@/store/slices/callsSlice";
import type { ChatConnection, InCallChatMessage } from "@/types/models";
import incomingCallWav from "@/static/incomming_call.wav";

interface CallSessionContextValue {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isFrontCamera: boolean;
  isAudioMuted: boolean;
  isVideoMuted: boolean;
  callMessages: InCallChatMessage[];
  incomingCallerConnection: ChatConnection | null;
  startPeerVideoCall: (room: ChatConnection) => Promise<void>;
  acceptIncomingCall: () => Promise<void>;
  rejectIncomingCall: () => void;
  endActiveCall: (notifyPeer?: boolean) => void;
  toggleMuteAudio: () => void;
  toggleMuteVideo: () => void;
  flipCamera: () => Promise<void>;
  sendInCallChatMessage: (text: string) => void;
}

const CallSessionContext = createContext<CallSessionContextValue | null>(null);

function stopMediaTracks(stream: MediaStream | null) {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    track.stop();
  });
}

export function CallSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const dispatch = useAppDispatch();
  const { callsSocket, isCallsConnected } = useSockets();

  const connections = useAppSelector(selectConnections);
  const incomingCall = useAppSelector(selectIncomingCall);
  const activeCallRoomId = useAppSelector(selectActiveCallRoomId);

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isFrontCamera, setIsFrontCamera] = useState(true);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [callMessages, setCallMessages] = useState<InCallChatMessage[]>([]);

  const peerRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const pendingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const ringtoneRef = useRef<HTMLAudioElement | null>(null);
  const callTimeoutRef = useRef<number | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const activeCallRoomRef = useRef<string | null>(activeCallRoomId);

  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  useEffect(() => {
    remoteStreamRef.current = remoteStream;
  }, [remoteStream]);

  useEffect(() => {
    activeCallRoomRef.current = activeCallRoomId;
  }, [activeCallRoomId]);

  const stopRingtone = useCallback(() => {
    if (ringtoneRef.current) {
      ringtoneRef.current.pause();
      ringtoneRef.current.currentTime = 0;
    }
  }, []);

  const playRingtone = useCallback(() => {
    try {
      if (!ringtoneRef.current) {
        ringtoneRef.current = new Audio(incomingCallWav);
        ringtoneRef.current.loop = true;
      }
      ringtoneRef.current.currentTime = 0;
      void ringtoneRef.current.play().catch(() => undefined);
    } catch {
      // Ignore autoplay errors
    }
  }, []);

  // Join all 1-on-1 rooms on the /calls namespace whenever connections update
  const oneToOneRoomIds = useMemo(
    () =>
      connections
        .filter((c) => c.conn_type === "onetoone")
        .map((c) => c.room_id),
    [connections]
  );

  useEffect(() => {
    if (!callsSocket || !isCallsConnected || oneToOneRoomIds.length === 0) {
      return;
    }
    callsSocket.emit("join_room", oneToOneRoomIds);
  }, [callsSocket, isCallsConnected, oneToOneRoomIds]);

  const attachDataChannelHandlers = useCallback((channel: RTCDataChannel) => {
    dataChannelRef.current = channel;
    channel.onopen = () => {
      setCallMessages([]);
    };
    channel.onmessage = (event: MessageEvent) => {
      setCallMessages((prev) => [
        ...prev,
        {
          id: `remote-${Date.now()}-${Math.random()}`,
          sender: "remote",
          content: String(event.data),
          timestamp: new Date().toISOString(),
        },
      ]);
    };
    channel.onclose = () => {
      setCallMessages([]);
    };
  }, []);

  const endActiveCall = useCallback(
    (notifyPeer = true) => {
      if (callTimeoutRef.current) {
        window.clearTimeout(callTimeoutRef.current);
        callTimeoutRef.current = null;
      }
      stopRingtone();

      const targetRoom = activeCallRoomRef.current;
      if (notifyPeer && targetRoom && callsSocket?.connected) {
        callsSocket.emit("stop-call", { to: targetRoom });
      }

      stopMediaTracks(localStreamRef.current);
      stopMediaTracks(remoteStreamRef.current);
      setLocalStream(null);
      setRemoteStream(null);
      setIsAudioMuted(false);
      setIsVideoMuted(false);
      setCallMessages([]);

      if (dataChannelRef.current) {
        dataChannelRef.current.close();
        dataChannelRef.current = null;
      }

      if (peerRef.current) {
        peerRef.current.ontrack = null;
        peerRef.current.onicecandidate = null;
        peerRef.current.oniceconnectionstatechange = null;
        peerRef.current.close();
        peerRef.current = null;
      }

      pendingOfferRef.current = null;
      pendingIceCandidatesRef.current = [];
      dispatch(setIsInCall(false));
      dispatch(setIsConnectingCall(false));
      dispatch(setIncomingCall({ roomId: null, active: false }));
    },
    [callsSocket, dispatch, stopRingtone]
  );

  const flushQueuedIceCandidates = useCallback(
    async (pc: RTCPeerConnection) => {
      if (!pc.remoteDescription) return;
      const queued = [...pendingIceCandidatesRef.current];
      pendingIceCandidatesRef.current = [];
      for (const candidate of queued) {
        try {
          if (candidate?.candidate) {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          }
        } catch (err) {
          console.warn("Failed adding queued ICE candidate:", err);
        }
      }
    },
    []
  );

  const createPeerConnection = useCallback(
    (roomId: string, role: "caller" | "callee") => {
      const pc = new RTCPeerConnection(RTC_CONFIG);
      peerRef.current = pc;

      pc.ontrack = (event) => {
        if (event.streams[0]) {
          setRemoteStream(event.streams[0]);
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && callsSocket?.connected) {
          const eventName =
            role === "caller" ? "ice-candidate-offer" : "ice-candidate-answer";
          callsSocket.emit(eventName, {
            candidate: event.candidate,
            to: roomId,
          });
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === "connected") {
          dispatch(setIsConnectingCall(false));
          if (callTimeoutRef.current) {
            window.clearTimeout(callTimeoutRef.current);
            callTimeoutRef.current = null;
          }
        } else if (pc.iceConnectionState === "failed") {
          pc.restartIce();
        } else if (pc.iceConnectionState === "disconnected") {
          toast.info("Call connection interrupted");
        }
      };

      return pc;
    },
    [callsSocket, dispatch]
  );

  // Listen to /calls signalling events
  useEffect(() => {
    if (!callsSocket || !isCallsConnected) return;

    const onIceCandidateOffer = async (data: {
      candidate: RTCIceCandidateInit;
    }) => {
      const pc = peerRef.current;
      if (pc && pc.remoteDescription && data.candidate?.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      } else if (data.candidate) {
        pendingIceCandidatesRef.current.push(data.candidate);
      }
    };

    const onIceCandidateAnswer = async (data: {
      candidate: RTCIceCandidateInit;
    }) => {
      const pc = peerRef.current;
      if (pc && pc.remoteDescription && data.candidate?.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      } else if (data.candidate) {
        pendingIceCandidatesRef.current.push(data.candidate);
      }
    };

    const onCallOffer = (data: {
      from: string;
      offer: RTCSessionDescriptionInit;
    }) => {
      pendingOfferRef.current = data.offer;
      dispatch(setIncomingCall({ roomId: data.from, active: true }));
      playRingtone();
    };

    const onCallAnswer = async (data: {
      answer: RTCSessionDescriptionInit;
    }) => {
      stopRingtone();
      const pc = peerRef.current;
      if (pc && data.answer) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        await flushQueuedIceCandidates(pc);
        dispatch(setIsConnectingCall(false));
      }
    };

    const onStopCall = () => {
      endActiveCall(false);
    };

    callsSocket.on("ice-candidate-offer", onIceCandidateOffer);
    callsSocket.on("ice-candidate-answer", onIceCandidateAnswer);
    callsSocket.on("call-offer", onCallOffer);
    callsSocket.on("call-answer", onCallAnswer);
    callsSocket.on("stop-call", onStopCall);

    return () => {
      callsSocket.off("ice-candidate-offer", onIceCandidateOffer);
      callsSocket.off("ice-candidate-answer", onIceCandidateAnswer);
      callsSocket.off("call-offer", onCallOffer);
      callsSocket.off("call-answer", onCallAnswer);
      callsSocket.off("stop-call", onStopCall);
    };
  }, [
    callsSocket,
    isCallsConnected,
    dispatch,
    endActiveCall,
    flushQueuedIceCandidates,
    playRingtone,
    stopRingtone,
  ]);

  const startPeerVideoCall = useCallback(
    async (room: ChatConnection) => {
      if (room.conn_type === "group") {
        toast.info("Direct video call is available for 1-on-1 chats. Use Calls Hub for group rooms.");
        return;
      }
      if (!callsSocket?.connected) {
        toast.error("Call server is connecting, please try again.");
        return;
      }

      try {
        dispatch(setIsConnectingCall(true));
        dispatch(setActiveCallRoomId(room.room_id));

        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        setLocalStream(stream);

        const pc = createPeerConnection(room.room_id, "caller");
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        const channel = pc.createDataChannel("chat");
        attachDataChannelHandlers(channel);

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        callsSocket.emit("call-offer", { offer, to: room.room_id });
        dispatch(setIsInCall(true));

        callTimeoutRef.current = window.setTimeout(() => {
          if (peerRef.current?.iceConnectionState !== "connected") {
            toast.error("No answer — call timed out.");
            endActiveCall(true);
          }
        }, 30_000);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to access camera/microphone";
        toast.error(message);
        endActiveCall(false);
      }
    },
    [
      attachDataChannelHandlers,
      callsSocket,
      createPeerConnection,
      dispatch,
      endActiveCall,
    ]
  );

  const acceptIncomingCall = useCallback(async () => {
    const roomId = incomingCall.roomId;
    const offer = pendingOfferRef.current;
    if (!roomId || !offer || !callsSocket?.connected) return;

    try {
      stopRingtone();
      dispatch(setIsConnectingCall(true));
      dispatch(setActiveCallRoomId(roomId));

      const pc = createPeerConnection(roomId, "callee");
      pc.ondatachannel = (event) => {
        attachDataChannelHandlers(event.channel);
      };

      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      await flushQueuedIceCandidates(pc);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      setLocalStream(stream);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      callsSocket.emit("call-answer", { answer, to: roomId });
      dispatch(setIncomingCall({ roomId: null, active: false }));
      dispatch(setIsInCall(true));
      dispatch(setIsConnectingCall(false));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to join incoming call";
      toast.error(message);
      endActiveCall(true);
    }
  }, [
    attachDataChannelHandlers,
    callsSocket,
    createPeerConnection,
    dispatch,
    endActiveCall,
    flushQueuedIceCandidates,
    incomingCall.roomId,
    stopRingtone,
  ]);

  const rejectIncomingCall = useCallback(() => {
    stopRingtone();
    if (incomingCall.roomId && callsSocket?.connected) {
      callsSocket.emit("stop-call", { to: incomingCall.roomId });
    }
    pendingOfferRef.current = null;
    pendingIceCandidatesRef.current = [];
    dispatch(setIncomingCall({ roomId: null, active: false }));
  }, [callsSocket, dispatch, incomingCall.roomId, stopRingtone]);

  const toggleMuteAudio = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsAudioMuted(!track.enabled);
    }
  }, []);

  const toggleMuteVideo = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsVideoMuted(!track.enabled);
    }
  }, []);

  const flipCamera = useCallback(async () => {
    if (!localStreamRef.current) return;
    try {
      const nextFront = !isFrontCamera;
      localStreamRef.current.getVideoTracks().forEach((t) => t.stop());

      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFront ? "user" : "environment" },
        audio: true,
      });

      const newVideoTrack = nextStream.getVideoTracks()[0];
      if (peerRef.current && newVideoTrack) {
        const sender = peerRef.current
          .getSenders()
          .find((s) => s.track?.kind === "video");
        if (sender) {
          await sender.replaceTrack(newVideoTrack);
        }
      }

      if (isAudioMuted) {
        nextStream.getAudioTracks().forEach((t) => {
          t.enabled = false;
        });
      }

      setLocalStream(nextStream);
      setIsFrontCamera(nextFront);
    } catch {
      toast.error("Unable to switch camera on this device");
    }
  }, [isAudioMuted, isFrontCamera]);

  const sendInCallChatMessage = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const channel = dataChannelRef.current;
    if (channel && channel.readyState === "open") {
      channel.send(trimmed);
      setCallMessages((prev) => [
        ...prev,
        {
          id: `local-${Date.now()}-${Math.random()}`,
          sender: "local",
          content: trimmed,
          timestamp: new Date().toISOString(),
        },
      ]);
    } else {
      toast.error("In-call chat channel is not ready yet");
    }
  }, []);

  const incomingCallerConnection = useMemo(
    () =>
      incomingCall.active && incomingCall.roomId
        ? connections.find((c) => c.room_id === incomingCall.roomId) ?? null
        : null,
    [connections, incomingCall.active, incomingCall.roomId]
  );

  const value = useMemo<CallSessionContextValue>(
    () => ({
      localStream,
      remoteStream,
      isFrontCamera,
      isAudioMuted,
      isVideoMuted,
      callMessages,
      incomingCallerConnection,
      startPeerVideoCall,
      acceptIncomingCall,
      rejectIncomingCall,
      endActiveCall,
      toggleMuteAudio,
      toggleMuteVideo,
      flipCamera,
      sendInCallChatMessage,
    }),
    [
      localStream,
      remoteStream,
      isFrontCamera,
      isAudioMuted,
      isVideoMuted,
      callMessages,
      incomingCallerConnection,
      startPeerVideoCall,
      acceptIncomingCall,
      rejectIncomingCall,
      endActiveCall,
      toggleMuteAudio,
      toggleMuteVideo,
      flipCamera,
      sendInCallChatMessage,
    ]
  );

  return <CallSessionContext value={value}>{children}</CallSessionContext>;
}

export function useCallSession(): CallSessionContextValue {
  const ctx = use(CallSessionContext);
  if (!ctx) {
    throw new Error("useCallSession must be used within CallSessionProvider");
  }
  return ctx;
}
