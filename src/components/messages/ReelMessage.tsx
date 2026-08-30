import React from "react";
import { Message } from "../../parser/types";
import { Play, ExternalLink, CornerDownRight, Heart } from "lucide-react";
import { formatTimeOnly } from "../../utils/dates";

export function ReelMessage({
  message,
  onMediaClick,
  onReplyClick,
}: {
  message: Message;
  onMediaClick?: (url: string, type: "photo" | "video") => void;
  onReplyClick?: (replyId: string) => void;
}) {
  const isMe = message.sender === "me";
  const hasReactions = message.reactions && message.reactions.length > 0;
  const reply = message.replyTo;
  const creator = message.metadata?.creator ? String(message.metadata.creator) : "Instagram Reel";
  const eyebrow = message.metadata?.eyebrow ? String(message.metadata.eyebrow) : null;
  const targetUrl = message.metadata?.targetUrl || (message.media?.url?.startsWith("http") ? message.media.url : null);
  const previewImg = message.media?.thumbnail || (message.media?.url?.includes(".jpg") || message.media?.url?.includes(".png") ? message.media.url : null);

  const isReel = targetUrl?.includes("/reel/") || eyebrow?.toLowerCase().includes("reel") || true;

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
          <span className="truncate italic opacity-80">{reply.text || "Story / Reel"}</span>
        </button>
      )}

      <div className="relative group max-w-[85%] md:max-w-[300px] w-full">
        <div
          className={`w-full flex flex-col rounded-2xl overflow-hidden border shadow-sm ${
            isMe
              ? "bg-white dark:bg-gray-800 border-indigo-200 dark:border-indigo-900/40 rounded-br-sm"
              : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700/60 rounded-bl-sm"
          }`}
        >
          {/* Header Card */}
          <div className="p-3 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800/90 dark:to-gray-800/50 border-b border-gray-100 dark:border-gray-700/50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 flex items-center justify-center text-white shrink-0 shadow-xs">
                {eyebrow?.toLowerCase().includes("reacted") ? (
                  <Heart size={11} fill="currentColor" />
                ) : (
                  <Play size={10} fill="currentColor" className="ml-0.5" />
                )}
              </div>
              <div className="flex flex-col min-w-0">
                {eyebrow && (
                  <span className="text-[10px] font-medium text-pink-600 dark:text-pink-400 truncate leading-tight">
                    {eyebrow}
                  </span>
                )}
                <p className="text-xs font-semibold text-gray-900 dark:text-white truncate leading-tight">
                  {creator.startsWith("@") ? creator : `@${creator}`}
                </p>
              </div>
            </div>

            {targetUrl && (
              <a
                href={targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-[11px] font-semibold text-pink-600 dark:text-pink-400 hover:text-pink-700 dark:hover:text-pink-300 transition-colors p-1 shrink-0"
                title="Watch on Instagram"
                onClick={(e) => e.stopPropagation()}
              >
                <span>View</span>
                <ExternalLink size={12} />
              </a>
            )}
          </div>

          {/* Media Preview Container - Clicking opens the target URL in a new tab */}
          {targetUrl ? (
            <a
              href={targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block relative aspect-[4/5] bg-gray-100 dark:bg-gray-900 cursor-pointer overflow-hidden group/reel"
              title="Watch Reel on Instagram (opens in new tab)"
            >
              {previewImg ? (
                <img
                  src={previewImg}
                  alt="Reel preview"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover/reel:scale-105"
                  loading="lazy"
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full gap-2 p-6 text-gray-400 text-center">
                  <div className="w-12 h-12 rounded-full bg-pink-500/10 text-pink-500 flex items-center justify-center">
                    <Play size={20} className="ml-0.5" fill="currentColor" />
                  </div>
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Watch Reel on Instagram
                  </span>
                </div>
              )}

              {/* Play Overlay with 'Watch on Instagram' banner */}
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/20 group-hover/reel:bg-black/40 transition-colors">
                <div className="w-12 h-12 bg-black/60 group-hover/reel:bg-pink-600 text-white rounded-full flex items-center justify-center shadow-lg backdrop-blur-sm transition-all duration-300 group-hover/reel:scale-110">
                  <Play size={22} className="ml-0.5" fill="currentColor" />
                </div>
                <span className="text-[11px] font-semibold text-white/90 bg-black/60 px-2.5 py-1 rounded-full mt-2 opacity-0 group-hover/reel:opacity-100 transition-opacity backdrop-blur-sm shadow-md">
                  Watch on Instagram ↗
                </span>
              </div>

              <div className="text-[10px] font-medium leading-none absolute bottom-2 right-2 bg-black/60 text-white px-2 py-1 rounded-full backdrop-blur-sm pointer-events-none select-none">
                {formatTimeOnly(message.timestamp)}
              </div>
            </a>
          ) : (
            <div
              className="relative aspect-[4/5] bg-gray-100 dark:bg-gray-900 cursor-pointer overflow-hidden flex items-center justify-center group/modal"
              onClick={() => {
                if (previewImg && onMediaClick) {
                  onMediaClick(previewImg, "photo");
                }
              }}
            >
              {previewImg ? (
                <img
                  src={previewImg}
                  alt="Story or Reel"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover/modal:scale-105"
                  loading="lazy"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 p-6 text-gray-400 text-center">
                  <span className="text-xs font-medium">Story or Reel Expired</span>
                </div>
              )}

              <div className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover/modal:bg-black/25 transition-colors">
                <div className="w-11 h-11 bg-black/40 group-hover/modal:bg-black/60 rounded-full flex items-center justify-center text-white backdrop-blur-sm transition-transform group-hover/modal:scale-110">
                  <Play size={20} className="ml-0.5" fill="currentColor" />
                </div>
              </div>

              <div className="text-[10px] font-medium leading-none absolute bottom-2 right-2 bg-black/60 text-white px-2 py-1 rounded-full backdrop-blur-sm pointer-events-none select-none">
                {formatTimeOnly(message.timestamp)}
              </div>
            </div>
          )}

          {/* Attached Message / Caption */}
          {message.text && (
            <div className="p-3 text-sm text-gray-800 dark:text-gray-200 border-t border-gray-100 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-800/50">
              <p className="break-words font-medium">{message.text}</p>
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
