export type ConnectionType = "onetoone" | "group";
export type MessageType = "text" | "image" | "audio" | "file" | "video" | "notification";
export type MessageDeliveryStatus = "sent" | "delivered" | "read";

export type CallType = "video_call" | "audio_call";
export type CallTypeInput = CallType | "video" | "audio";
export type CallStatus =
  | "ringing"
  | "live"
  | "completed"
  | "missed"
  | "rejected"
  | "cancelled"
  | "failed";
export type CallEndReason =
  | "completed"
  | "rejected"
  | "cancelled"
  | "missed"
  | "timeout"
  | "disconnect"
  | "error";

export interface ApiErrorPayload {
  message: string;
  status: number;
  code?: string;
  title?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface CursorPaginationMeta {
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

export interface SocketAckResponse<T = Record<string, unknown>> {
  success?: boolean | string;
  status?: boolean;
  error?: string;
  message?: string;
  data?: T;
}

export interface User {
  _id: string;
  socket_id: string;
  name?: string;
  about?: string;
  profile?: string;
  email?: string | null;
  mobile: string;
  role?: string | null;
  isBlocked?: string | null;
  online_status?: boolean | string;
  lastSeen?: string | null;
}

export interface ChatMember {
  _id: string;
  name?: string;
  display_name: string;
  phoneNumber: string;
  profile?: string;
}

export interface ReplyReference {
  id: string;
  name: string | null;
  message: string;
}

export interface MessageSender {
  id: string;
  name?: string;
  mobile: string;
  profile?: string;
}

export interface MessageReaction {
  userId: string;
  emoji: string;
  createdAt?: string;
}

export interface ChatMessage {
  _id?: string;
  clientTempId?: string;
  room_id: string;
  message: string;
  date: string;
  msgType: MessageType;
  conn_type: ConnectionType;
  seen: boolean;
  seenAt?: string | null;
  seenBy?: string[];
  deliveredAt?: string | null;
  status?: MessageDeliveryStatus;
  send: boolean;
  isMyMsg: boolean;
  isEdited?: boolean;
  editedAt?: string | null;
  isDeleted?: boolean;
  deletedAt?: string | null;
  forwarded?: boolean;
  reactions?: MessageReaction[];
  sender: MessageSender;
  replyFor: ReplyReference | null;
  file?: string | null;
}

export interface TypingUser {
  userId: string;
  userName?: string;
}

export interface LastMessagePreview {
  _id?: string;
  message: string;
  date: string;
}

export interface ChatConnection {
  _id?: string;
  room_id: string;
  conn_type: ConnectionType;
  messages: ChatMessage[];
  lastMessage: LastMessagePreview | null;
  display_name: string;
  profile?: string;
  about?: string | null;
  admins: string[];
  users: ChatMember[];
  online_status?: boolean;
  lastSeen?: string | null;
  unreadCount: number;
  createdAt?: string;
  sortField?: string;
  hasMoreMessages?: boolean;
}

export interface GroupDetails {
  _id: string;
  socket_id?: string;
  name: string;
  description?: string;
  about?: string;
  profile?: string;
  status?: string;
  users: User[];
  admins: User[];
  maxUsers?: number;
  createdBy?: User;
}

export interface CallParticipant {
  _id: string;
  mobile: string;
  socket_id?: string;
  name?: string;
  profile?: string;
}

export interface CallRecord {
  _id: string;
  title?: string;
  roomId?: string;
  socketId?: string;
  status: CallStatus | string;
  createdBy: CallParticipant;
  receivers?: CallParticipant[];
  joinedUsers: CallParticipant[];
  pin?: string;
  callType: CallTypeInput | string;
  isGroupCall?: boolean;
  startedAt?: string;
  answeredAt?: string | null;
  endedAt?: string | null;
  endedBy?: string | null;
  endReason?: CallEndReason | null;
  callDuration: number;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateViewEventPayload {
  room_id: string;
  messageIds: string[];
  seenBy: string;
  seenAt: string;
}

export interface MessageDeliveredEventPayload {
  room_id: string;
  messageIds: string[];
  deliveredAt: string;
}

export interface MessageReactionEventPayload {
  _id: string;
  room_id: string;
  reactions: MessageReaction[];
}

export interface UserTypingEventPayload {
  room_id: string;
  userId: string;
  userName?: string;
  isTyping: boolean;
}

export interface UserPresenceEventPayload {
  userId: string;
  online_status: boolean;
  lastSeen: string | null;
}

export interface CallLogUpdatedEventPayload {
  callId: string;
  roomId: string;
  status: CallStatus | string;
  callDuration: number;
  endedAt: string;
}

export interface IncomingCallOfferPayload {
  offer: RTCSessionDescriptionInit;
  from: string;
  callId: string;
  callType: CallType;
  caller?: Pick<CallParticipant, "_id" | "name" | "mobile" | "profile">;
  isGroupCall?: boolean;
  startedAt?: string;
}

export interface CallAnswerRelayPayload {
  answer: RTCSessionDescriptionInit;
  from: string;
  callId: string | null;
  answeredAt: string;
  answeredBy: string;
}

export interface CallStopRelayPayload {
  from: string;
  callId: string | null;
  status: CallStatus | null;
  callDuration: number;
  endedAt: string;
  endedBy: string | null;
  endReason: CallEndReason;
}

export interface CallMediaStatePayload {
  from?: string;
  userId?: string;
  callId?: string;
  audioMuted?: boolean;
  videoMuted?: boolean;
}

export interface InCallChatMessage {
  id: string;
  sender: "local" | "remote";
  content: string;
  timestamp: string;
}

export interface StatusSlide {
  id: string;
  imageUrl: string;
  caption?: string;
  createdAt: string;
}

export interface StatusStory {
  id: string;
  userName: string;
  userAvatar?: string;
  timestamp: string;
  isMyStatus?: boolean;
  isViewed?: boolean;
  slides: StatusSlide[];
}
