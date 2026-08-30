import React, { useState, useRef } from "react";
import { UploadCloud, FileJson, AlertCircle, ShieldCheck, Sparkles, MessageSquare, Flame, AudioWaveform } from "lucide-react";

interface UploadScreenProps {
  onFileSelect: (file: File) => void;
  onLoadMsgsJson: () => void;
  onLoadDemo: () => void;
  isParsing: boolean;
  error: string | null;
}

export function UploadScreen({
  onFileSelect,
  onLoadMsgsJson,
  onLoadDemo,
  isParsing,
  error,
}: UploadScreenProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith(".json") || file.type === "application/json") {
        onFileSelect(file);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center p-4 sm:p-6 transition-colors">
      <div className="max-w-xl w-full flex flex-col items-center text-center space-y-7">
        {/* App Branding */}
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 flex items-center justify-center text-white shadow-lg mb-4">
            <MessageSquare size={32} />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Instagram DM Archive
          </h1>
          <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mt-1 max-w-sm">
            High-fidelity viewer for your Instagram messages, reels, voice notes & stories
          </p>
        </div>

        {/* Error Notice */}
        {error && (
          <div className="w-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/80 text-red-700 dark:text-red-300 px-4 py-3.5 rounded-2xl flex items-start gap-3 text-left shadow-xs">
            <AlertCircle className="shrink-0 mt-0.5" size={18} />
            <div>
              <h3 className="font-semibold text-sm">Failed to parse archive</h3>
              <p className="text-xs mt-0.5 opacity-90">{error}</p>
            </div>
          </div>
        )}

        {/* Drag & Drop Upload Zone */}
        <div
          className={`w-full rounded-3xl border-2 border-dashed transition-all duration-200 ${
            isDragging
              ? "border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15 scale-102"
              : "border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-indigo-400 dark:hover:border-indigo-500 shadow-sm"
          } p-8 sm:p-10 cursor-pointer`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          {isParsing ? (
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="w-12 h-12 border-4 border-indigo-200 dark:border-indigo-900 border-t-indigo-600 rounded-full animate-spin"></div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white text-base">Reading archive...</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Parsing messages & conversations</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-tr from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-800 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-inner">
                <UploadCloud size={32} />
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white text-base">
                  Upload msgs.json or Archive
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Drag and drop your JSON file here, or click to browse
                </p>
              </div>
            </div>
          )}
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".json,application/json"
            onChange={handleFileChange}
            disabled={isParsing}
          />
        </div>

        {/* Quick Launch Buttons */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={onLoadMsgsJson}
            disabled={isParsing}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 disabled:opacity-50"
          >
            <Sparkles size={16} />
            <span>Load msgs.json Archive</span>
          </button>

          <button
            onClick={onLoadDemo}
            disabled={isParsing}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 font-medium text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <FileJson size={16} />
            <span>Explore Demo Data</span>
          </button>
        </div>

        {/* Feature Badges */}
        <div className="grid grid-cols-3 gap-2 w-full pt-2">
          <div className="p-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800/80 flex flex-col items-center gap-1 shadow-2xs">
            <AudioWaveform size={18} className="text-indigo-500" />
            <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">Voice Waveforms</span>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800/80 flex flex-col items-center gap-1 shadow-2xs">
            <Flame size={18} className="text-pink-500" />
            <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">Story & Reels</span>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800/80 flex flex-col items-center gap-1 shadow-2xs">
            <ShieldCheck size={18} className="text-emerald-500" />
            <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">100% Private</span>
          </div>
        </div>

        {/* Privacy Note */}
        <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center justify-center gap-1.5 pt-2">
          <ShieldCheck size={14} className="text-emerald-500" />
          <span>All data is processed client-side. Nothing is uploaded to any server.</span>
        </p>
      </div>
    </div>
  );
}
