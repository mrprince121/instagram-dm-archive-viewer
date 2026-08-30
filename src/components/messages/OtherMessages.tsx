import React from "react";
import { Message } from "../../parser/types";
import { Info, ExternalLink, AlertCircle } from "lucide-react";
import { MessageBubble } from "./TextMessage";
import { formatTimeOnly } from "../../utils/dates";

export function ReactionMessage({ message }: { message: Message }) {
  const isMe = message.sender === "me";
  const reaction = message.metadata?.reaction || "❤️";

  return (
    <div className={`flex w-full ${isMe ? "justify-end" : "justify-start"} my-1 px-2`}>
      <div className="bg-gray-100/90 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 text-xs px-3 py-1 rounded-full font-medium flex items-center gap-1.5 border border-gray-200/60 dark:border-gray-700/60 shadow-xs">
        <span>{message.text || `Reacted ${reaction}`}</span>
        <span className="text-[10px] opacity-60 ml-1">{formatTimeOnly(message.timestamp)}</span>
      </div>
    </div>
  );
}

export function SystemMessage({ message }: { message: Message }) {
  return (
    <div className="flex w-full justify-center my-2">
      <div className="bg-gray-100/90 dark:bg-gray-800/80 text-gray-500 dark:text-gray-400 text-xs px-3.5 py-1 rounded-full font-medium flex items-center gap-1.5 border border-gray-200/60 dark:border-gray-700/60 shadow-xs">
        <Info size={12} className="opacity-70 shrink-0" />
        <span>{message.text || "System notice"}</span>
        <span className="text-[10px] opacity-60 ml-1">{formatTimeOnly(message.timestamp)}</span>
      </div>
    </div>
  );
}

export function UnknownMessage({ message }: { message: Message }) {
  return (
    <MessageBubble message={message}>
      <div className="flex items-start gap-2.5 opacity-90 py-1 text-xs">
        <AlertCircle size={16} className="mt-0.5 text-amber-500 shrink-0" />
        <div className="flex flex-col">
          <span className="font-semibold text-gray-800 dark:text-gray-200">
            {message.metadata?.error ? "Message parse note" : "Archive event"}
          </span>
          <span className="opacity-80 mt-0.5">{message.text || "No preview available"}</span>
          {message.metadata?.error && (
            <span className="font-mono text-[10px] text-red-400 mt-1">
              {message.metadata.error}
            </span>
          )}
        </div>
      </div>
    </MessageBubble>
  );
}

export function SharedPostMessage({
  message,
  onMediaClick,
}: {
  message: Message;
  onMediaClick?: (url: string, type: "photo") => void;
}) {
  const isMe = message.sender === "me";
  const hasReactions = message.reactions && message.reactions.length > 0;
  const targetUrl = message.metadata?.targetUrl || (message.media?.url?.startsWith("http") ? message.media.url : null);
  const previewImg = message.media?.thumbnail || (message.media?.url?.includes(".jpg") || message.media?.url?.includes(".png") ? message.media.url : null);

  return (
    <div className={`flex flex-col w-full ${isMe ? "items-end" : "items-start"} mb-2`}>
      <div className="relative group max-w-[85%] md:max-w-[280px] w-full">
        <div
          className={`w-full flex flex-col rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800 shadow-sm ${
            isMe ? "rounded-br-sm" : "rounded-bl-sm"
          }`}
        >
          <div className="p-3 border-b border-gray-100 dark:border-gray-700/50 flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                {message.metadata?.creator ? String(message.metadata.creator) : "Instagram Post"}
              </p>
            </div>
            {targetUrl && (
              <a
                href={targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-pink-600 dark:hover:text-pink-400 p-1 shrink-0 transition-colors"
                title="Open on Instagram"
              >
                <ExternalLink size={13} />
              </a>
            )}
          </div>

          {targetUrl ? (
            <a
              href={targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="relative aspect-square bg-gray-100 dark:bg-gray-900 cursor-pointer overflow-hidden flex items-center justify-center group/post"
              title="Open Post on Instagram (opens in new tab)"
            >
              {previewImg ? (
                <img
                  src={previewImg}
                  alt="Shared post"
                  className="w-full h-full object-cover group-hover/post:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
              ) : (
                <span className="text-gray-400 text-sm">Open on Instagram ↗</span>
              )}
            </a>
          ) : (
            <div
              className="relative aspect-square bg-gray-100 dark:bg-gray-900 cursor-pointer overflow-hidden flex items-center justify-center"
              onClick={() => {
                if (previewImg && onMediaClick) {
                  onMediaClick(previewImg, "photo");
                }
              }}
            >
              {previewImg ? (
                <img
                  src={previewImg}
                  alt="Shared post"
                  className="w-full h-full object-cover hover:scale-105 transition-transform"
                  loading="lazy"
                />
              ) : (
                <span className="text-gray-400 text-sm">Media unavailable</span>
              )}
            </div>
          )}

          {message.metadata?.caption && (
            <div className="p-3 text-sm text-gray-700 dark:text-gray-300">
              <p className="line-clamp-2">{String(message.metadata.caption)}</p>
            </div>
          )}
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
