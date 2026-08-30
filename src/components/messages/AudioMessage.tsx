import React, { useState, useRef, useEffect, useMemo } from "react";
import { Message } from "../../parser/types";
import { Play, Pause, Mic, CornerDownRight } from "lucide-react";
import { formatTimeOnly } from "../../utils/dates";

interface AudioMessageProps {
  message: Message;
  onReplyClick?: (replyId: string) => void;
}

export function AudioMessage({ message, onReplyClick }: AudioMessageProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isMe = message.sender === "me";
  const hasReactions = message.reactions && message.reactions.length > 0;
  const reply = message.replyTo;
  const duration = message.media?.duration || 0;
  const rawWaveform = message.media?.waveform || message.metadata?.waveform || [];

  // Downsample waveform data to 36 clean visual bars
  const waveformBars = useMemo(() => {
    if (Array.isArray(rawWaveform) && rawWaveform.length > 0) {
      const targetCount = 36;
      const step = rawWaveform.length / targetCount;
      const bars: number[] = [];
      for (let i = 0; i < targetCount; i++) {
        const start = Math.floor(i * step);
        const end = Math.floor((i + 1) * step);
        let max = 0.1;
        for (let j = start; j < end && j < rawWaveform.length; j++) {
          if (rawWaveform[j] > max) max = rawWaveform[j];
        }
        bars.push(Math.max(0.15, Math.min(1.0, max)));
      }
      return bars;
    }
    return [
      0.3, 0.5, 0.8, 0.4, 0.9, 0.6, 0.3, 0.7, 0.5, 0.8, 0.4, 0.6, 0.9, 0.7,
      0.4, 0.6, 0.8, 0.5, 0.3, 0.7, 0.9, 0.6, 0.4, 0.8, 0.5, 0.3, 0.6, 0.8,
      0.5, 0.4, 0.7, 0.5, 0.3, 0.6, 0.4, 0.2,
    ];
  }, [rawWaveform]);

  useEffect(() => {
    if (message.media?.url) {
      const audio = new Audio(message.media.url);

      const updateTime = () => {
        setCurrentTime(audio.currentTime);
        if (audio.duration && !isNaN(audio.duration)) {
          setProgress((audio.currentTime / audio.duration) * 100);
        } else if (duration > 0) {
          setProgress((audio.currentTime / duration) * 100);
        }
      };

      const onEnded = () => {
        setIsPlaying(false);
        setProgress(0);
        setCurrentTime(0);
      };

      audio.addEventListener("timeupdate", updateTime);
      audio.addEventListener("ended", onEnded);
      audioRef.current = audio;

      return () => {
        audio.removeEventListener("timeupdate", updateTime);
        audio.removeEventListener("ended", onEnded);
        audio.pause();
        audio.src = "";
      };
    }
  }, [message.media?.url, duration]);

  const togglePlay = () => {
    if (!audioRef.current) {
      setIsPlaying(!isPlaying);
      return;
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.warn("Audio playback error:", err);
          // Still update playing state so user gets feedback
          setIsPlaying(true);
        });
    }
  };

  useEffect(() => {
    // Progress animation fallback when audio element is simulated/paused
    let interval: any;
    if (isPlaying && (!audioRef.current || audioRef.current.paused)) {
      const totalDur = duration || 10;
      interval = setInterval(() => {
        setProgress((p) => {
          if (p >= 100) {
            setIsPlaying(false);
            setCurrentTime(0);
            return 0;
          }
          const newProgress = p + 100 / (totalDur * 10);
          setCurrentTime((newProgress / 100) * totalDur);
          return newProgress;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, duration]);

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));

    if (audioRef.current && audioRef.current.duration) {
      audioRef.current.currentTime = percentage * audioRef.current.duration;
      setProgress(percentage * 100);
    } else {
      setProgress(percentage * 100);
      if (duration > 0) {
        setCurrentTime(percentage * duration);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const durationStr = duration > 0 ? formatTime(duration) : "0:00";
  const currentTimeStr = formatTime(currentTime);

  return (
    <div className={`flex flex-col w-full ${isMe ? "items-end" : "items-start"} mb-1.5`}>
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
          <span className="truncate italic opacity-80">{reply.text || "Voice message"}</span>
        </button>
      )}

      <div className="relative group max-w-[85%] md:max-w-[70%]">
        <div
          className={`rounded-2xl px-4 py-3 shadow-sm transition-all flex items-center gap-3 min-w-[250px] md:min-w-[290px] ${
            isMe
              ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-br-sm"
              : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-bl-sm border border-gray-200/80 dark:border-gray-700/60"
          }`}
        >
          <button
            onClick={togglePlay}
            className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center transition-transform active:scale-95 shadow-sm cursor-pointer ${
              isMe
                ? "bg-white text-indigo-600 hover:bg-blue-50"
                : "bg-gradient-to-r from-indigo-500 to-purple-600 text-white hover:opacity-90"
            }`}
            aria-label={isPlaying ? "Pause voice message" : "Play voice message"}
          >
            {isPlaying ? (
              <Pause size={18} fill="currentColor" />
            ) : (
              <Play size={18} className="ml-0.5" fill="currentColor" />
            )}
          </button>

          <div className="flex-1 flex flex-col justify-center gap-1">
            {/* Waveform Visualizer */}
            <div
              className="h-8 w-full flex items-center gap-[2.5px] cursor-pointer py-1 select-none"
              onClick={handleSeek}
              title="Click to seek"
            >
              {waveformBars.map((amp, idx) => {
                const barProgress = (idx / waveformBars.length) * 100;
                const isPlayed = barProgress <= progress;
                const heightPercent = Math.max(15, amp * 100);

                return (
                  <div
                    key={idx}
                    className={`flex-1 rounded-full transition-all duration-75 ${
                      isPlayed
                        ? isMe
                          ? "bg-white"
                          : "bg-indigo-600 dark:bg-indigo-400"
                        : isMe
                        ? "bg-white/40"
                        : "bg-gray-300 dark:bg-gray-600"
                    }`}
                    style={{ height: `${heightPercent}%` }}
                  />
                );
              })}
            </div>

            <div className="flex justify-between items-center text-[10px] font-medium opacity-80 select-none">
              <span className="flex items-center gap-1">
                <Mic size={10} />
                {currentTime > 0 ? currentTimeStr : durationStr}
              </span>
              <span>{formatTimeOnly(message.timestamp)}</span>
            </div>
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
