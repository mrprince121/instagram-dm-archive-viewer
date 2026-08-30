import { Message } from "../parser/types";

export function getMessagePreview(message: Message): string {
  if (message.type === "text" && message.text) {
    return message.text;
  }

  if (message.type === "reel") {
    if (message.metadata?.eyebrow) {
      return `${message.metadata.eyebrow}${message.text ? `: ${message.text}` : ""}`;
    }
    return message.text ? `🎞️ ${message.text}` : "🎞️ Shared story / reel";
  }

  if (message.type === "photo") {
    return message.metadata?.isRaven ? "💣 Disappearing photo" : "📷 Photo";
  }

  if (message.type === "audio") {
    const dur = message.media?.duration ? ` (${message.media.duration}s)` : "";
    return `🎵 Voice message${dur}`;
  }

  if (message.type === "audio_call") {
    return message.metadata?.status ? `📞 ${message.metadata.status}` : "📞 Audio call";
  }

  if (message.type === "video_call") {
    return message.metadata?.status ? `📹 ${message.metadata.status}` : "📹 Video call";
  }

  if (message.type === "reaction") {
    return message.text || "❤️ Reaction";
  }

  if (message.type === "system") {
    return message.text || "System notice";
  }

  const prefixes: Record<string, string> = {
    video: "🎥 Video",
    shared_post: "🖼️ Shared a post",
    unknown: "Unsupported message",
  };

  return prefixes[message.type] || prefixes.unknown;
}
