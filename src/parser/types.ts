export type MessageType =
  | "text"
  | "photo"
  | "video"
  | "reel"
  | "audio"
  | "audio_call"
  | "video_call"
  | "shared_post"
  | "reaction"
  | "system"
  | "unknown";

export interface MediaData {
  url?: string;
  thumbnail?: string;
  width?: number;
  height?: number;
  duration?: number;
  waveform?: number[];
}

export interface MessageReaction {
  reaction: string;
  sender_fbid?: string;
  sender_igid?: string;
}

export interface MessageReply {
  id?: string;
  text?: string;
  senderName?: string;
  mediaType?: string;
}

export interface Message {
  id: string;
  type: MessageType;
  sender: "me" | "them";
  timestamp: string;
  text?: string;
  media?: MediaData;
  replyTo?: MessageReply;
  reactions?: MessageReaction[];
  metadata?: Record<string, any>;
}

export interface Participant {
  id: string;
  username: string;
  displayName: string;
  avatar?: string;
}

export interface Conversation {
  id: string;
  participant: Participant;
  messages: Message[];
}
