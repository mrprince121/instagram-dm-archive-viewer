import { Conversation, Message, Participant, MessageReaction, MessageReply } from "./types";

/**
 * Universal Instagram Archive Parser
 * Supports:
 * 1. msgs.json dictionary format: { [igid: string]: MessageNode[] }
 * 2. Standard Instagram JSON export: { participants: [...], messages: [...] }
 * 3. Array of conversations or custom structures
 */
export function parseInstagramJson(rawData: any): Conversation[] {
  if (!rawData) return [];

  // Format 1: Dictionary with numeric/string igids as keys
  if (typeof rawData === "object" && !Array.isArray(rawData)) {
    if (rawData.participants && Array.isArray(rawData.messages)) {
      return [parseStandardExport(rawData, "conv_1")];
    }
    return parseDictFormat(rawData);
  }

  // Format 2: Array of conversation exports
  if (Array.isArray(rawData)) {
    if (rawData.length > 0 && rawData[0].participants && Array.isArray(rawData[0].messages)) {
      return rawData.map((item, idx) => parseStandardExport(item, `conv_${idx + 1}`));
    }
  }

  return [];
}

/**
 * Helper to extract emoji from reaction text fragments or reaction logs
 */
function extractReactionEmoji(m: any, plain: string): string | null {
  if (Array.isArray(m.reactions) && m.reactions.length > 0) {
    return m.reactions[0].reaction;
  }
  const match = plain.match(/Reacted\s+([\p{Extended_Pictographic}\u200d\uFE0F\uD800-\uDBFF\uDC00-\uDFFF\u2600-\u26FF\u2700-\u27BF]+)/u);
  if (match) {
    return match[1];
  }
  if (/Liked\s+a\s+message/i.test(plain) || /Liked/i.test(plain)) {
    return "❤️";
  }
  return null;
}

/**
 * Parser for msgs.json format: { [igid: string]: MessageNode[] }
 */
function parseDictFormat(dict: Record<string, any[]>): Conversation[] {
  // Discover owner profile and all participant profiles
  const senderCounts: Record<string, number> = {};
  const senderProfiles: Record<string, { name: string; username: string; avatar?: string }> = {};

  for (const [igid, rawMsgList] of Object.entries(dict)) {
    if (!Array.isArray(rawMsgList)) continue;
    for (const m of rawMsgList) {
      const s = m.sender;
      if (s) {
        const id = s.igid || s.id;
        if (id) {
          senderCounts[id] = (senderCounts[id] || 0) + 1;
          if (!senderProfiles[id] && s.user_dict) {
            senderProfiles[id] = {
              name: s.user_dict.full_name || s.name || s.user_dict.username || id,
              username: s.user_dict.username || s.username || id,
              avatar: s.user_dict.profile_pic_url,
            };
          }
        }
      }
    }
  }

  // Owner is the participant appearing across all threads
  let ownerId = "";
  let maxCount = -1;
  for (const [id, count] of Object.entries(senderCounts)) {
    if (count > maxCount) {
      maxCount = count;
      ownerId = id;
    }
  }

  const conversations: Conversation[] = [];

  for (const [igid, rawMsgList] of Object.entries(dict)) {
    if (!Array.isArray(rawMsgList) || rawMsgList.length === 0) continue;

    // Sort raw messages by timestamp ascending
    const msgList = [...rawMsgList].sort(
      (a, b) => (Number(a.timestamp_ms) || 0) - (Number(b.timestamp_ms) || 0)
    );

    // Identify the participant for this conversation
    let participant: Participant = {
      id: igid,
      username: igid,
      displayName: `User ${igid}`,
      avatar: undefined,
    };

    // Look for the other person's details in this thread
    for (const m of msgList) {
      const s = m.sender;
      if (s && (s.igid === igid || (s.igid !== ownerId && s.id !== ownerId))) {
        participant = {
          id: igid,
          username: s.user_dict?.username || s.username || igid,
          displayName:
            s.user_dict?.full_name ||
            s.name ||
            s.user_dict?.username ||
            s.username ||
            `User ${igid}`,
          avatar: s.user_dict?.profile_pic_url,
        };
        break;
      }
    }

    // Fallback if all messages were sent by owner
    if (!participant.avatar && igid === ownerId && senderProfiles[ownerId]) {
      participant = {
        id: igid,
        username: senderProfiles[ownerId].username || "Saved Messages",
        displayName: "Saved Messages",
        avatar: senderProfiles[ownerId].avatar,
      };
    }

    const messages: Message[] = [];
    const messageMap = new Map<string, Message>();
    const pendingReactions: { targetId?: string | null; emoji: string; senderFbid?: string; timestampMs: number }[] = [];

    for (const m of msgList) {
      try {
        const content = m.content || {};
        const typename = content.__typename || "";
        const frags = content.text_fragments || [];
        const plain = frags.map((f: any) => f.plaintext).join(" ").trim();

        // Check if this is a reaction log message
        const isReactionLog =
          content.is_reaction_action_log === true ||
          m.content_type === "REACTION_LOG_XMAT" ||
          /^Reacted\s+/i.test(plain) ||
          /^Liked\s+a\s+message/i.test(plain);

        if (isReactionLog) {
          const emoji = extractReactionEmoji(m, plain);
          if (emoji) {
            pendingReactions.push({
              targetId: m.replied_to_message_id || null,
              emoji,
              senderFbid: m.sender_fbid || m.sender?.id,
              timestampMs: Number(m.timestamp_ms) || 0,
            });
          }
        }

        const isMe = m.sender ? m.sender.igid === ownerId || m.sender.id === ownerId : false;
        const timestamp = m.timestamp_ms
          ? new Date(parseInt(String(m.timestamp_ms), 10)).toISOString()
          : m.timestamp
          ? new Date(m.timestamp).toISOString()
          : new Date().toISOString();

        let type: Message["type"] = "unknown";
        let text = m.text_body || content.text_body || "";
        let media: Message["media"] = undefined;
        let replyTo: MessageReply | undefined = undefined;
        const metadata: Record<string, any> = {};

        // Direct reactions on message object
        let reactions: MessageReaction[] | undefined = undefined;
        if (Array.isArray(m.reactions) && m.reactions.length > 0) {
          reactions = m.reactions.map((r: any) => ({
            reaction: r.reaction,
            sender_fbid: r.sender_fbid,
          }));
        }

        // Quoted / Replied-to message
        if (m.replied_to_message) {
          const rep = m.replied_to_message;
          replyTo = {
            id: m.replied_to_message_id || rep.id,
            text: rep.text_body || rep.content?.text_body || "Media message",
            senderName: rep.sender?.name || rep.sender?.user_dict?.full_name,
          };
        }

        // Handle Typenames
        if (isReactionLog) {
          type = "reaction";
          text = plain || "Reacted to a message";
          metadata.reaction = extractReactionEmoji(m, plain) || "❤️";
        } else if (typename === "SlideMessageText") {
          type = "text";
          text = content.text_body || m.text_body || "";
        } else if (typename === "SlideMessageImageContent") {
          type = "photo";
          const att = content.attachments?.[0];
          if (att) {
            media = {
              url: att.attachment_cdn_url || att.preview_cdn_url,
              thumbnail: att.preview_cdn_url,
              width: att.preview_width,
              height: att.preview_height,
            };
          }
        } else if (typename === "SlideMessageRavenImageContent") {
          type = "photo";
          metadata.isRaven = true;
          text = "Disappearing photo";
        } else if (typename === "SlideMessageVideosContent") {
          type = "video";
          const vid = content.videos?.[0];
          if (vid) {
            media = {
              url: vid.attachment_cdn_url || vid.preview_cdn_url,
              thumbnail: vid.preview_cdn_url,
              width: vid.preview_width,
              height: vid.preview_height,
            };
          }
        } else if (typename === "SlideMessageAudiosContent") {
          type = "audio";
          const aud = content.audio_attachments?.[0];
          if (aud) {
            media = {
              url: aud.attachment_cdn_url,
              duration: aud.playable_duration_ms
                ? Math.round(aud.playable_duration_ms / 1000)
                : undefined,
              waveform: aud.waveform_data,
            };
            metadata.waveform = aud.waveform_data;
          }
        } else if (typename === "SlideMessageXMAContent") {
          type = "reel";
          const xma = content.xma || {};
          metadata.creator = xma.xmaHeaderTitle || xma.header_title_text || "Instagram Post";
          metadata.targetUrl = xma.target_url || content.target_url || m.target_url;
          metadata.eyebrow = xma.eyebrow_text;
          text = content.xma_text_body || "";
          media = {
            thumbnail: xma.preview_image?.url || xma.xmaPreviewImage?.url,
            url: xma.target_url || content.target_url || m.target_url,
          };
        } else if (typename === "SlideMessageAdminText") {
          if (
            m.content_type === "IG_VIDEO_CALL_XMAT" ||
            plain.toLowerCase().includes("call")
          ) {
            type = plain.toLowerCase().includes("video") ? "video_call" : "audio_call";
            metadata.status = plain;
          } else {
            type = "system";
            text = plain || "Admin notification";
          }
        } else if (m.text_body || m.text) {
          type = "text";
          text = m.text_body || m.text;
        } else {
          // Keep unhandled message types visible
          type = "unknown";
          text = plain || m.text_body || typename || "Unrecognized message content";
          metadata.rawTypename = typename;
        }

        const msgObj: Message = {
          id: m.id || m.message_id || String(m.timestamp_ms || Math.random()),
          type,
          sender: isMe ? "me" : "them",
          timestamp,
          text: text || undefined,
          media,
          replyTo,
          reactions,
          metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
        };

        messages.push(msgObj);
        messageMap.set(msgObj.id, msgObj);
        if (m.offline_threading_id) {
          messageMap.set(String(m.offline_threading_id), msgObj);
        }
      } catch (nodeErr: any) {
        // If an error happens while parsing a specific message node, preserve it with error details!
        const fallbackMsg: Message = {
          id: m.id || m.message_id || String(m.timestamp_ms || Math.random()),
          type: "unknown",
          sender: m.sender?.igid === ownerId ? "me" : "them",
          timestamp: m.timestamp_ms
            ? new Date(parseInt(String(m.timestamp_ms), 10)).toISOString()
            : new Date().toISOString(),
          text: `Message parse note: ${nodeErr?.message || "Check format"}`,
          metadata: {
            error: String(nodeErr),
            rawContent: m.content,
          },
        };
        messages.push(fallbackMsg);
      }
    }

    // Attach all pending reaction logs directly onto the target messages
    for (const pr of pendingReactions) {
      let target: Message | undefined = undefined;

      if (pr.targetId && messageMap.has(pr.targetId)) {
        target = messageMap.get(pr.targetId);
      } else {
        // Find the closest message before or around this timestamp
        for (let i = messages.length - 1; i >= 0; i--) {
          const mTime = new Date(messages[i].timestamp).getTime();
          if (mTime <= pr.timestampMs && messages[i].type !== "reaction") {
            target = messages[i];
            break;
          }
        }
        if (!target && messages.length > 0) {
          target = messages[messages.length - 1];
        }
      }

      if (target) {
        if (!target.reactions) {
          target.reactions = [];
        }
        if (!target.reactions.some((r) => r.reaction === pr.emoji && r.sender_fbid === pr.senderFbid)) {
          target.reactions.push({
            reaction: pr.emoji,
            sender_fbid: pr.senderFbid,
          });
        }
      }
    }

    conversations.push({
      id: igid,
      participant,
      messages,
      lastMessage: messages.length > 0 ? messages[messages.length - 1] : undefined,
      unreadCount: 0,
    });
  }

  // Sort conversations: most recent message first
  conversations.sort((a, b) => {
    const timeA = a.lastMessage ? new Date(a.lastMessage.timestamp).getTime() : 0;
    const timeB = b.lastMessage ? new Date(b.lastMessage.timestamp).getTime() : 0;
    return timeB - timeA;
  });

  return conversations;
}

/**
 * Fallback parser for standard Instagram JSON exports
 */
function parseStandardExport(data: any, defaultId: string): Conversation {
  const participantsList = data.participants || [];
  const otherPerson =
    participantsList.find((p: any) => p.name !== "You" && p.name !== "me") ||
    participantsList[0] || { name: "User" };

  const participant: Participant = {
    id: defaultId,
    username: otherPerson.name.toLowerCase().replace(/\s+/g, "_"),
    displayName: otherPerson.name,
    avatar: otherPerson.avatar,
  };

  const rawMessages = Array.isArray(data.messages) ? data.messages : [];
  const messages: Message[] = [];

  for (let i = rawMessages.length - 1; i >= 0; i--) {
    const m = rawMessages[i];
    try {
      const isMe = m.sender_name === "You" || m.sender_name === "me";
      let type: Message["type"] = "text";
      let media: Message["media"] = undefined;
      const metadata: Record<string, any> = {};

      if (m.photos && m.photos.length > 0) {
        type = "photo";
        media = { url: m.photos[0].uri };
      } else if (m.videos && m.videos.length > 0) {
        type = "video";
        media = { url: m.videos[0].uri };
      } else if (m.audio_files && m.audio_files.length > 0) {
        type = "audio";
        media = { url: m.audio_files[0].uri };
      } else if (m.share) {
        type = "reel";
        metadata.share = m.share;
        media = { url: m.share.link };
      }

      let reactions: MessageReaction[] | undefined = undefined;
      if (m.reactions && Array.isArray(m.reactions)) {
        reactions = m.reactions.map((r: any) => ({
          reaction: r.reaction,
          sender_fbid: r.actor,
        }));
      }

      messages.push({
        id: `std_${i}_${m.timestamp_ms || Math.random()}`,
        type,
        sender: isMe ? "me" : "them",
        timestamp: m.timestamp_ms ? new Date(m.timestamp_ms).toISOString() : new Date().toISOString(),
        text: m.content || undefined,
        media,
        reactions,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
      });
    } catch (stdErr: any) {
      messages.push({
        id: `std_err_${i}`,
        type: "unknown",
        sender: "them",
        timestamp: new Date().toISOString(),
        text: `Message parse error: ${stdErr?.message || "Unknown error"}`,
        metadata: { raw: m },
      });
    }
  }

  return {
    id: defaultId,
    participant,
    messages,
    lastMessage: messages.length > 0 ? messages[messages.length - 1] : undefined,
    unreadCount: 0,
  };
}
