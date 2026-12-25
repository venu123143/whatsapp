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
import { SOCKET_EVENTS } from "@/lib/constants";
import { RTC_CONFIG } from "@/lib/constants/rtcConfig";
import { queryClient } from "@/lib/query/queryClient";
import { queryKeys } from "@/lib/query/queryKeys";
import { formatCallDuration } from "@/lib/utils/date";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveCallRoomId,
  selectConnections,
  selectIncomingCall,
  selectIsInCall,
} from "@/store/selectors";
import { setIncomingCall } from "@/store/slices/authSlice";
import {
  setActiveCallRoomId,
  setIsConnectingCall,
  setIsInCall,
} from "@/store/slices/callsSlice";
import type {
  CallAnswerRelayPayload,
  CallEndReason,
  CallMediaStatePayload,
  CallStopRelayPayload,
  CallType,
  ChatConnection,
  InCallChatMessage,
  IncomingCallOfferPayload,
  SocketAckResponse,
} from "@/types/models";
import incomingCallWav from "@/static/incomming_call.wav";

interface CallSessionContextValue {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  activeCallType: CallType;
  isFrontCamera: boolean;
  isAudioMuted: boolean;
  isVideoMuted: boolean;
  remoteAudioMuted: boolean;
  remoteVideoMuted: boolean;
  callMessages: InCallChatMessage[];
  incomingCallerConnection: ChatConnection | null;
  startPeerVideoCall: (room: ChatConnection) => Promise<void>;
  startPeerAudioCall: (room: ChatConnection) => Promise<void>;
  acceptIncomingCall: () => Promise<void>;
  rejectIncomingCall: () => void;
  endActiveCall: (notifyPeer?: boolean, reason?: CallEndReason) => void;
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

function invalidateCallsQueries() {
  void queryClient.invalidateQueries({ queryKey: queryKeys.calls.all });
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
  const isInCall = useAppSelector(selectIsInCall);

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [activeCallType, setActiveCallType] = useState<CallType>("video_call");
  const [isFrontCamera, setIsFrontCamera] = useState(true);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [remoteAudioMuted, setRemoteAudioMuted] = useState(false);
  const [remoteVideoMuted, setRemoteVideoMuted] = useState(false);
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
  const activeCallIdRef = useRef<string | null>(null);
  const activeCallTypeRef = useRef<CallType>("video_call");
  const isInCallRef = useRef<boolean>(isInCall);

  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  useEffect(() => {
    remoteStreamRef.current = remoteStream;
  }, [remoteStream]);

  useEffect(() => {
    activeCallRoomRef.current = activeCallRoomId;
  }, [activeCallRoomId]);

  useEffect(() => {
    isInCallRef.current = isInCall;
  }, [isInCall]);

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
    callsSocket.emit(SOCKET_EVENTS.CALLS.JOIN_ROOM, oneToOneRoomIds);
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

  const resetCallResources = useCallback(() => {
    if (callTimeoutRef.current) {
      window.clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }
    stopRingtone();

    stopMediaTracks(localStreamRef.current);
    stopMediaTracks(remoteStreamRef.current);
    setLocalStream(null);
    setRemoteStream(null);
    setIsAudioMuted(false);
    setIsVideoMuted(false);
    setRemoteAudioMuted(false);
    setRemoteVideoMuted(false);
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
    activeCallIdRef.current = null;
    dispatch(setIsInCall(false));
    dispatch(setIsConnectingCall(false));
    dispatch(
      setIncomingCall({
        roomId: null,
        callId: null,
        active: false,
      })
    );
  }, [dispatch, stopRingtone]);

  const endActiveCall = useCallback(
    (notifyPeer = true, reason: CallEndReason = "completed") => {
      const targetRoom = activeCallRoomRef.current;
      const callId = activeCallIdRef.current;

      if (notifyPeer && targetRoom && callsSocket?.connected) {
        callsSocket.emit(
          SOCKET_EVENTS.CALLS.STOP_CALL,
          { to: targetRoom, callId: callId ?? undefined, reason },
          () => {
            invalidateCallsQueries();
          }
        );
      }

      resetCallResources();
      invalidateCallsQueries();
    },
    [callsSocket, resetCallResources]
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
            role === "caller"
              ? SOCKET_EVENTS.CALLS.ICE_OFFER
              : SOCKET_EVENTS.CALLS.ICE_ANSWER;
          callsSocket.emit(eventName, {
            candidate: event.candidate,
            to: roomId,
            callId: activeCallIdRef.current ?? undefined,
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

    const onCallOffer = (data: IncomingCallOfferPayload) => {
      if (isInCallRef.current || activeCallRoomRef.current) {
        callsSocket.emit(SOCKET_EVENTS.CALLS.CALL_BUSY, {
          to: data.from,
          callId: data.callId,
        });
        return;
      }

      pendingOfferRef.current = data.offer;
      activeCallIdRef.current = data.callId ?? null;
      const incomingType: CallType =
        data.callType === "audio_call" ? "audio_call" : "video_call";
      activeCallTypeRef.current = incomingType;
      setActiveCallType(incomingType);

      dispatch(
        setIncomingCall({
          roomId: data.from,
          callId: data.callId ?? null,
          callType: incomingType,
          callerName: data.caller?.name || data.caller?.mobile,
          callerProfile: data.caller?.profile,
          active: true,
        })
      );
      playRingtone();
    };

    const onCallAnswer = async (data: CallAnswerRelayPayload) => {
      stopRingtone();
      if (data.callId) {
        activeCallIdRef.current = data.callId;
      }
      const pc = peerRef.current;
      if (pc && data.answer) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        await flushQueuedIceCandidates(pc);
        dispatch(setIsConnectingCall(false));
      }
    };

    const onStopCall = (data: CallStopRelayPayload) => {
      if (data?.status === "rejected") {
        toast.info("Call was declined");
      } else if (data?.status === "missed") {
        toast.info("Missed call");
      } else if (data?.callDuration && data.callDuration > 0) {
        toast.info(`Call ended · ${formatCallDuration(data.callDuration)}`);
      }
      resetCallResources();
      invalidateCallsQueries();
    };

    const onCallBusy = () => {
      toast.info("User is busy on another call");
      resetCallResources();
      invalidateCallsQueries();
    };

    const onCallMissed = () => {
      toast.info("No answer — call missed");
      resetCallResources();
      invalidateCallsQueries();
    };

    const onCallMediaState = (data: CallMediaStatePayload) => {
      if (typeof data.audioMuted === "boolean") {
        setRemoteAudioMuted(data.audioMuted);
      }
      if (typeof data.videoMuted === "boolean") {
        setRemoteVideoMuted(data.videoMuted);
      }
    };

    callsSocket.on(SOCKET_EVENTS.CALLS.ICE_OFFER, onIceCandidateOffer);
    callsSocket.on(SOCKET_EVENTS.CALLS.ICE_ANSWER, onIceCandidateAnswer);
    callsSocket.on(SOCKET_EVENTS.CALLS.CALL_OFFER, onCallOffer);
    callsSocket.on(SOCKET_EVENTS.CALLS.CALL_ANSWER, onCallAnswer);
    callsSocket.on(SOCKET_EVENTS.CALLS.STOP_CALL, onStopCall);
    callsSocket.on(SOCKET_EVENTS.CALLS.CALL_BUSY, onCallBusy);
    callsSocket.on(SOCKET_EVENTS.CALLS.CALL_MISSED, onCallMissed);
    callsSocket.on(SOCKET_EVENTS.CALLS.CALL_MEDIA_STATE, onCallMediaState);

    return () => {
      callsSocket.off(SOCKET_EVENTS.CALLS.ICE_OFFER, onIceCandidateOffer);
      callsSocket.off(SOCKET_EVENTS.CALLS.ICE_ANSWER, onIceCandidateAnswer);
      callsSocket.off(SOCKET_EVENTS.CALLS.CALL_OFFER, onCallOffer);
      callsSocket.off(SOCKET_EVENTS.CALLS.CALL_ANSWER, onCallAnswer);
      callsSocket.off(SOCKET_EVENTS.CALLS.STOP_CALL, onStopCall);
      callsSocket.off(SOCKET_EVENTS.CALLS.CALL_BUSY, onCallBusy);
      callsSocket.off(SOCKET_EVENTS.CALLS.CALL_MISSED, onCallMissed);
      callsSocket.off(SOCKET_EVENTS.CALLS.CALL_MEDIA_STATE, onCallMediaState);
    };
  }, [
    callsSocket,
    isCallsConnected,
    dispatch,
    flushQueuedIceCandidates,
    playRingtone,
    resetCallResources,
    stopRingtone,
  ]);

  const startPeerCall = useCallback(
    async (room: ChatConnection, callType: CallType) => {
      if (room.conn_type === "group") {
        toast.info(
          "Direct calls are available for 1-on-1 chats. Use Calls Hub for group rooms."
        );
        return;
      }
      if (!callsSocket?.connected) {
        toast.error("Call server is connecting, please try again.");
        return;
      }

      try {
        activeCallTypeRef.current = callType;
        setActiveCallType(callType);
        dispatch(setIsConnectingCall(true));
        dispatch(setActiveCallRoomId(room.room_id));

        const wantVideo = callType === "video_call";
        const stream = await navigator.mediaDevices.getUserMedia({
          video: wantVideo,
          audio: true,
        });
        setLocalStream(stream);
        setIsVideoMuted(!wantVideo);

        const pc = createPeerConnection(room.room_id, "caller");
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        const channel = pc.createDataChannel("chat");
        attachDataChannelHandlers(channel);

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        callsSocket.emit(
          SOCKET_EVENTS.CALLS.CALL_OFFER,
          {
            offer,
            to: room.room_id,
            callType,
            title: room.display_name,
            isGroupCall: false,
          },
          (ack: SocketAckResponse<{ callId: string; status: string }>) => {
            if (ack?.data?.callId) {
              activeCallIdRef.current = ack.data.callId;
            }
            invalidateCallsQueries();
          }
        );

        dispatch(setIsInCall(true));

        callTimeoutRef.current = window.setTimeout(() => {
          if (peerRef.current?.iceConnectionState !== "connected") {
            toast.error("No answer — call timed out.");
            endActiveCall(true, "timeout");
          }
        }, 45_000);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to access camera/microphone";
        toast.error(message);
        endActiveCall(false, "error");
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

  const startPeerVideoCall = useCallback(
    (room: ChatConnection) => startPeerCall(room, "video_call"),
    [startPeerCall]
  );

  const startPeerAudioCall = useCallback(
    (room: ChatConnection) => startPeerCall(room, "audio_call"),
    [startPeerCall]
  );

  const acceptIncomingCall = useCallback(async () => {
    const roomId = incomingCall.roomId;
    const offer = pendingOfferRef.current;
    if (!roomId || !offer || !callsSocket?.connected) return;

    try {
      stopRingtone();
      const wantVideo = activeCallTypeRef.current === "video_call";
      dispatch(setIsConnectingCall(true));
      dispatch(setActiveCallRoomId(roomId));

      const pc = createPeerConnection(roomId, "callee");
      pc.ondatachannel = (event) => {
        attachDataChannelHandlers(event.channel);
      };

      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      await flushQueuedIceCandidates(pc);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: wantVideo,
        audio: true,
      });
      setLocalStream(stream);
      setIsVideoMuted(!wantVideo);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      callsSocket.emit(
        SOCKET_EVENTS.CALLS.CALL_ANSWER,
        {
          answer,
          to: roomId,
          callId: incomingCall.callId ?? activeCallIdRef.current ?? undefined,
        },
        (ack: SocketAckResponse<{ callId: string | null; answeredAt: string }>) => {
          if (ack?.data?.callId) {
            activeCallIdRef.current = ack.data.callId;
          }
          invalidateCallsQueries();
        }
      );

      dispatch(
        setIncomingCall({
          roomId: null,
          callId: null,
          active: false,
        })
      );
      dispatch(setIsInCall(true));
      dispatch(setIsConnectingCall(false));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to join incoming call";
      toast.error(message);
      endActiveCall(true, "error");
    }
  }, [
    attachDataChannelHandlers,
    callsSocket,
    createPeerConnection,
    dispatch,
    endActiveCall,
    flushQueuedIceCandidates,
    incomingCall.callId,
    incomingCall.roomId,
    stopRingtone,
  ]);

  const rejectIncomingCall = useCallback(() => {
    stopRingtone();
    if (incomingCall.roomId && callsSocket?.connected) {
      callsSocket.emit(
        SOCKET_EVENTS.CALLS.REJECT_CALL,
        {
          to: incomingCall.roomId,
          callId: incomingCall.callId ?? activeCallIdRef.current ?? undefined,
          reason: "rejected",
        },
        () => {
          invalidateCallsQueries();
        }
      );
    }
    pendingOfferRef.current = null;
    pendingIceCandidatesRef.current = [];
    activeCallIdRef.current = null;
    dispatch(
      setIncomingCall({
        roomId: null,
        callId: null,
        active: false,
      })
    );
  }, [callsSocket, dispatch, incomingCall.callId, incomingCall.roomId, stopRingtone]);

  const toggleMuteAudio = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      const nextMuted = !track.enabled;
      setIsAudioMuted(nextMuted);
      if (activeCallRoomRef.current && callsSocket?.connected) {
        callsSocket.emit(SOCKET_EVENTS.CALLS.CALL_MEDIA_STATE, {
          to: activeCallRoomRef.current,
          callId: activeCallIdRef.current ?? undefined,
          audioMuted: nextMuted,
        });
      }
    }
  }, [callsSocket]);

  const toggleMuteVideo = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      const nextMuted = !track.enabled;
      setIsVideoMuted(nextMuted);
      if (activeCallRoomRef.current && callsSocket?.connected) {
        callsSocket.emit(SOCKET_EVENTS.CALLS.CALL_MEDIA_STATE, {
          to: activeCallRoomRef.current,
          callId: activeCallIdRef.current ?? undefined,
          videoMuted: nextMuted,
        });
      }
    }
  }, [callsSocket]);

  const flipCamera = useCallback(async () => {
    if (!localStreamRef.current || activeCallTypeRef.current !== "video_call") {
      return;
    }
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
      activeCallType,
      isFrontCamera,
      isAudioMuted,
      isVideoMuted,
      remoteAudioMuted,
      remoteVideoMuted,
      callMessages,
      incomingCallerConnection,
      startPeerVideoCall,
      startPeerAudioCall,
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
      activeCallType,
      isFrontCamera,
      isAudioMuted,
      isVideoMuted,
      remoteAudioMuted,
      remoteVideoMuted,
      callMessages,
      incomingCallerConnection,
      startPeerVideoCall,
      startPeerAudioCall,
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
