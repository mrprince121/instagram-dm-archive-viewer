import React, { useState } from "react";
import { Message } from "../../parser/types";
import { Film, Play, CornerDownRight } from "lucide-react";
import { formatTimeOnly } from "../../utils/dates";

interface MediaMessageProps {
  message: Message;
  onMediaClick?: (url: string, type: "photo" | "video") => void;
  onReplyClick?: (replyId: string) => void;
}

export function VideoMessage({
  message,
  onMediaClick,
  onReplyClick,
}: MediaMessageProps) {
  const [error, setError] = useState(false);
  const isMe = message.sender === "me";
  const hasReactions = message.reactions && message.reactions.length > 0;
  const reply = message.replyTo;

  return (
    <div className={`flex flex-col w-full ${isMe ? "items-end" : "items-start"} mb-2`}>
      {/* Replied-to Preview */}
      {reply && (
        <button
          type="button"
          onClick={() => reply.id && onReplyClick?.(reply.id)}
          className={`flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-1 max-w-[85%] px-2.5 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800/80 transition-all cursor-pointer group text-left ${
            isMe ? "justify-end self-end" : "justify-start self-start"
          }`}
          title="Click to jump to original message"
        >
          <CornerDownRight
            size={12}
            className="shrink-0 opacity-60 group-hover:text-indigo-500 group-hover:scale-110 transition-all"
          />
          <span className="font-semibold text-gray-700 dark:text-gray-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {reply.senderName || "Replying"}:
          </span>
          <span className="truncate italic opacity-80">{reply.text || "Video"}</span>
        </button>
      )}

      <div className="relative group max-w-[85%] md:max-w-[60%]">
        <div
          className={`overflow-hidden rounded-2xl cursor-pointer shadow-sm transition-transform active:scale-[0.99] ${
            isMe ? "rounded-br-sm" : "rounded-bl-sm"
          } bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700/50 flex flex-col items-center justify-center min-h-[150px] min-w-[200px] relative`}
          onClick={() => {
            if (!error && message.media?.url && onMediaClick) {
              onMediaClick(message.media.url, "video");
            }
          }}
        >
          {error || !message.media?.url ? (
            <div className="flex flex-col items-center gap-2 p-6 text-gray-400">
              <Film size={32} />
              <span className="text-sm font-medium">Video unavailable</span>
            </div>
          ) : (
            <div className="relative w-full h-full flex items-center justify-center">
              {message.media.thumbnail ? (
                <img
                  src={message.media.thumbnail}
                  alt="Video thumbnail"
                  className="w-full h-auto object-cover max-h-[420px]"
                  onError={() => setError(true)}
                  loading="lazy"
                />
              ) : (
                <video
                  src={message.media.url}
                  className="w-full max-h-[420px] object-cover"
                  onError={() => setError(true)}
                  controls={false}
                  preload="metadata"
                />
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
                <div className="w-12 h-12 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center text-white backdrop-blur-sm transition-transform group-hover:scale-110">
                  <Play size={22} className="ml-1" fill="currentColor" />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="text-[10px] font-medium leading-none absolute bottom-2 right-3 bg-black/60 text-white px-2 py-1 rounded-full backdrop-blur-sm pointer-events-none select-none">
          {formatTimeOnly(message.timestamp)}
        </div>

        {/* Reaction badge */}
        {hasReactions && (
          <div
            className={`absolute -bottom-2 ${
              isMe ? "right-2" : "left-2"
            } bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-md rounded-full px-1.5 py-0.5 flex items-center gap-0.5 text-xs z-10`}
          >
            {message.reactions!.map((r, i) => (
              <span key={i} title={r.sender_fbid ? `Reaction by ${r.sender_fbid}` : "Reaction"}>
                {r.reaction}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
