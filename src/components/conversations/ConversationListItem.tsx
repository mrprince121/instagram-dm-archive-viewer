import React from "react";
import { Conversation } from "../../parser/types";
import { Avatar } from "../ui/Avatar";
import { formatTimestamp } from "../../utils/dates";
import { getMessagePreview } from "../../utils/messagePreview";

interface ConversationListItemProps {
  conversation: Conversation;
  isSelected: boolean;
  onClick: () => void;
}

export function ConversationListItem({
  conversation,
  isSelected,
  onClick,
}: ConversationListItemProps) {
  const lastMessage =
    conversation.messages.length > 0
      ? conversation.messages[conversation.messages.length - 1]
      : null;

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3.5 py-3 flex items-center gap-3 transition-all relative border-b border-gray-100/80 dark:border-gray-900/50 ${
        isSelected
          ? "bg-indigo-50/80 dark:bg-indigo-950/30 text-indigo-950 dark:text-indigo-100"
          : "hover:bg-gray-50 dark:hover:bg-gray-900/40 text-gray-900 dark:text-gray-100"
      }`}
    >
      {isSelected && (
        <div className="absolute left-0 top-2 bottom-2 w-1 bg-indigo-600 dark:bg-indigo-500 rounded-r-full" />
      )}

      <Avatar
        src={conversation.participant.avatar}
        alt={conversation.participant.displayName}
        size="md"
      />

      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <span className="font-semibold text-sm truncate">
            {conversation.participant.displayName}
          </span>
          {lastMessage && (
            <span className="text-[11px] text-gray-500 dark:text-gray-400 shrink-0 whitespace-nowrap">
              {formatTimestamp(lastMessage.timestamp)}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-gray-500 dark:text-gray-400 truncate flex-1">
            {lastMessage ? (
              getMessagePreview(lastMessage)
            ) : (
              <span className="italic opacity-70">No messages</span>
            )}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 shrink-0 font-medium">
            {conversation.messages.length}
          </span>
        </div>
      </div>
    </button>
  );
}
