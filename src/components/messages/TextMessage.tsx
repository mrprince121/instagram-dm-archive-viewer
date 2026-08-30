import React from "react";
import { Message } from "../../parser/types";
import { formatTimeOnly } from "../../utils/dates";
import { CornerDownRight } from "lucide-react";

interface BaseProps {
  message: Message;
  children: React.ReactNode;
  onReplyClick?: (replyId: string) => void;
}

export function MessageBubble({ message, children, onReplyClick }: BaseProps) {
  const isMe = message.sender === "me";
  const hasReactions = message.reactions && message.reactions.length > 0;
  const reply = message.replyTo;

  return (
    <div className={`flex flex-col w-full ${isMe ? "items-end" : "items-start"} mb-1.5`}>
      {/* Replied-to Preview (Clickable to jump back) */}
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
          <span className="truncate italic opacity-80">{reply.text || "Message"}</span>
        </button>
      )}

      <div className="relative group max-w-[85%] md:max-w-[70%]">
        <div
          className={`rounded-2xl px-4 py-2.5 flex flex-col gap-1 shadow-sm transition-all ${
            isMe
              ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white rounded-br-sm"
              : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-bl-sm border border-gray-200/80 dark:border-gray-700/60"
          }`}
        >
          <div className="break-words whitespace-pre-wrap text-sm leading-relaxed">
            {children}
          </div>
          <div
            className={`text-[10px] font-medium leading-none self-end mt-0.5 select-none ${
              isMe ? "text-blue-100/80" : "text-gray-400 dark:text-gray-500"
            }`}
          >
            {formatTimeOnly(message.timestamp)}
          </div>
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

export function TextMessage({
  message,
  onReplyClick,
}: {
  message: Message;
  onReplyClick?: (replyId: string) => void;
}) {
  // Check for urls to make them clickable
  const renderText = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.split(urlRegex).map((part, i) => {
      if (part.match(urlRegex)) {
        return (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 break-all hover:opacity-80"
          >
            {part}
          </a>
        );
      }
      return part;
    });
  };

  return (
    <MessageBubble message={message} onReplyClick={onReplyClick}>
      {message.text ? renderText(message.text) : null}
    </MessageBubble>
  );
}
