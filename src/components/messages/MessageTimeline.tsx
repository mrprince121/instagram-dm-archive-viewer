import React, { useMemo, useState, useCallback } from "react";
import { Conversation } from "../../parser/types";
import { MessageRenderer } from "./MessageRenderer";
import { formatDateGroup } from "../../utils/dates";

interface MessageTimelineProps {
  conversation: Conversation;
  onMediaClick?: (url: string, type: "photo" | "video") => void;
}

export function MessageTimeline({ conversation, onMediaClick }: MessageTimelineProps) {
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Group messages by date
  const groupedMessages = useMemo(() => {
    const groups: { date: string; messages: typeof conversation.messages }[] = [];
    let currentGroup: typeof groups[0] | null = null;
    let currentDateStr = "";

    conversation.messages.forEach((msg) => {
      const dateStr = new Date(msg.timestamp).toDateString();
      if (dateStr !== currentDateStr) {
        currentDateStr = dateStr;
        currentGroup = {
          date: formatDateGroup(msg.timestamp),
          messages: [],
        };
        groups.push(currentGroup);
      }
      currentGroup?.messages.push(msg);
    });

    return groups;
  }, [conversation.messages]);

  const handleReplyClick = useCallback((targetId: string) => {
    if (!targetId) return;

    // Try direct ID match
    let targetElem = document.getElementById(`msg-${targetId}`);

    // If not found directly, search in DOM attributes
    if (!targetElem) {
      targetElem = document.querySelector(`[data-msg-id="${targetId}"]`);
    }

    if (targetElem) {
      targetElem.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedId(targetId);
      setTimeout(() => {
        setHighlightedId((prev) => (prev === targetId ? null : prev));
      }, 2000);
    }
  }, []);

  return (
    <div className="flex-1 overflow-y-auto bg-white dark:bg-gray-950 p-4 scroll-smooth">
      <div className="flex flex-col min-h-full justify-end">
        {groupedMessages.map((group, groupIdx) => (
          <div key={groupIdx} className="mb-6">
            <div className="flex justify-center mb-4 sticky top-2 z-10 pointer-events-none">
              <span className="bg-gray-100/90 dark:bg-gray-800/90 backdrop-blur-sm text-gray-500 dark:text-gray-400 text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
                {group.date}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {group.messages.map((message) => {
                const isHighlighted = highlightedId === message.id;
                return (
                  <div
                    key={message.id}
                    id={`msg-${message.id}`}
                    data-msg-id={message.id}
                    className={`transition-all duration-300 rounded-2xl ${
                      isHighlighted
                        ? "ring-4 ring-indigo-500/80 bg-indigo-50/70 dark:bg-indigo-950/70 p-1 -m-1 scale-[1.01]"
                        : ""
                    }`}
                  >
                    <MessageRenderer
                      message={message}
                      onMediaClick={onMediaClick}
                      onReplyClick={handleReplyClick}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {conversation.messages.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400 p-8 text-center h-full">
            No messages found in this conversation.
          </div>
        )}
      </div>
    </div>
  );
}
