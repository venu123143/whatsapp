export type ConnectionType = "onetoone" | "group";
export type MessageType = "text" | "image" | "audio" | "file" | "notification";

export interface ApiErrorPayload {
  message: string;
  status: number;
  code?: string;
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

export interface ChatMessage {
  _id?: string;
  clientTempId?: string;
  room_id: string;
  message: string;
  date: string;
  msgType: MessageType;
  conn_type: ConnectionType;
  seen: boolean;
  send: boolean;
  isMyMsg: boolean;
  sender: MessageSender;
  replyFor: ReplyReference | null;
  file?: string | null;
}

export interface ChatConnection {
  _id?: string;
  room_id: string;
  conn_type: ConnectionType;
  messages: ChatMessage[];
  lastMessage: ChatMessage | null;
  display_name: string;
  profile?: string;
  about?: string | null;
  admins: string[];
  users: ChatMember[];
  online_status?: boolean;
  unreadCount: number;
  createdAt?: string;
  sortField?: string;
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
  socket_id: string;
  name?: string;
  profile?: string;
}

export interface CallRecord {
  _id: string;
  title?: string;
  socketId?: string;
  status: string;
  createdBy: CallParticipant;
  joinedUsers: CallParticipant[];
  pin?: string;
  callType: string;
  callDuration: number;
  createdAt: string;
  updatedAt: string;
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
