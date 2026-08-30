import React, { useState, useMemo } from "react";
import { Conversation } from "../../parser/types";
import {
  Download,
  Copy,
  Check,
  FileText,
  Terminal,
  Code2,
  FileSpreadsheet,
  FileJson,
  Image,
  Video,
  Mic,
  User,
  Search,
  Filter,
  ArrowLeft,
  ExternalLink,
  ShieldCheck,
  HardDriveDownload,
  Layers,
} from "lucide-react";
import { formatTimeOnly, formatShortDate } from "../../utils/dates";

export interface ExtractedResource {
  id: string;
  url: string;
  type: "photo" | "video" | "audio" | "avatar" | "attachment";
  sender: string;
  conversationName: string;
  timestamp: string;
  filename: string;
  duration?: number;
}

export function extractResourcesFromArchive(
  conversations: Conversation[]
): ExtractedResource[] {
  const resources: ExtractedResource[] = [];
  const seenUrls = new Set<string>();

  conversations.forEach((conv) => {
    // 1. Participant Avatar (if valid external CDN)
    if (
      conv.participant.avatar &&
      conv.participant.avatar.startsWith("http") &&
      !conv.participant.avatar.includes("placeholder") &&
      !seenUrls.has(conv.participant.avatar)
    ) {
      seenUrls.add(conv.participant.avatar);
      const username = conv.participant.username || conv.id;
      resources.push({
        id: `avatar-${conv.id}`,
        url: conv.participant.avatar,
        type: "avatar",
        sender: conv.participant.displayName,
        conversationName: conv.participant.displayName,
        timestamp: new Date().toISOString(),
        filename: `avatar_${username.replace(/[^a-zA-Z0-9_-]/g, "")}.jpg`,
      });
    }

    // 2. Messages
    conv.messages.forEach((msg) => {
      // EXCLUDE REELS COMPLETELY
      if (msg.type === "reel") return;
      if (msg.metadata?.targetUrl?.includes("/reel/")) return;
      if (msg.media?.url?.includes("/reel/")) return;

      const mediaUrl = msg.media?.url || msg.media?.thumbnail;
      if (!mediaUrl || !mediaUrl.startsWith("http") || seenUrls.has(mediaUrl)) return;
      seenUrls.add(mediaUrl);

      let resType: ExtractedResource["type"] = "attachment";
      let ext = "bin";

      if (msg.type === "photo" || msg.metadata?.isRaven) {
        resType = "photo";
        ext = "jpg";
      } else if (msg.type === "video") {
        resType = "video";
        ext = "mp4";
      } else if (msg.type === "audio") {
        resType = "audio";
        ext = "mp4";
      } else if (msg.type === "shared_post") {
        resType = "photo";
        ext = "jpg";
      }

      // Try detecting file extension from URL
      try {
        const pathname = new URL(mediaUrl).pathname;
        const match = pathname.match(/\.([a-zA-Z0-9]{3,4})(?:\/|$|\?)/);
        if (match) {
          ext = match[1];
        }
      } catch (_) {}

      const cleanDate = msg.timestamp ? msg.timestamp.replace(/[:.]/g, "-") : Date.now();
      const cleanSender = (msg.sender === "me" ? "me" : conv.participant.username || "contact").replace(/[^a-zA-Z0-9_-]/g, "");
      const filename = `${resType}_${cleanSender}_${cleanDate}.${ext}`;

      resources.push({
        id: msg.id,
        url: mediaUrl,
        type: resType,
        sender: msg.sender === "me" ? "Me" : conv.participant.displayName,
        conversationName: conv.participant.displayName,
        timestamp: msg.timestamp,
        filename,
        duration: msg.media?.duration,
      });
    });
  });

  return resources;
}

interface SecretExporterProps {
  conversations: Conversation[];
  onLoadMsgsJson?: () => void;
  onBackToApp?: () => void;
}

export function SecretResourceExporter({
  conversations,
  onLoadMsgsJson,
  onBackToApp,
}: SecretExporterProps) {
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedConv, setSelectedConv] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Extract all non-reel resources
  const allResources = useMemo(() => {
    return extractResourcesFromArchive(conversations);
  }, [conversations]);

  // Unique conversations for filter
  const conversationNames = useMemo(() => {
    const names = new Set<string>();
    allResources.forEach((r) => names.add(r.conversationName));
    return Array.from(names).sort();
  }, [allResources]);

  // Filtered resources
  const filteredResources = useMemo(() => {
    return allResources.filter((res) => {
      if (selectedType !== "all" && res.type !== selectedType) return false;
      if (selectedConv !== "all" && res.conversationName !== selectedConv) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          res.filename.toLowerCase().includes(q) ||
          res.sender.toLowerCase().includes(q) ||
          res.conversationName.toLowerCase().includes(q) ||
          res.url.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allResources, selectedType, selectedConv, searchQuery]);

  // Type counts
  const counts = useMemo(() => {
    const c: Record<string, number> = {
      all: allResources.length,
      photo: 0,
      video: 0,
      audio: 0,
      avatar: 0,
      attachment: 0,
    };
    allResources.forEach((r) => {
      c[r.type] = (c[r.type] || 0) + 1;
    });
    return c;
  }, [allResources]);

  // Toggle selection
  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const selectAllFiltered = () => {
    if (selectedIds.size === filteredResources.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredResources.map((r) => r.id)));
    }
  };

  const getTargetResources = () => {
    if (selectedIds.size > 0) {
      return allResources.filter((r) => selectedIds.has(r.id));
    }
    return filteredResources;
  };

  // 1. Download as plain TXT (one URL per line)
  const handleDownloadTxt = () => {
    const targets = getTargetResources();
    const urls = targets.map((r) => r.url).join("\n");
    const blob = new Blob([urls], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `instagram_resources_${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  // 2. Copy URLs to clipboard
  const handleCopyUrls = () => {
    const targets = getTargetResources();
    const urls = targets.map((r) => r.url).join("\n");
    navigator.clipboard.writeText(urls);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 3. Download as Bash Script
  const handleDownloadBashScript = () => {
    const targets = getTargetResources();
    const lines = [
      "#!/usr/bin/env bash",
      "# ====================================================================",
      "# Instagram Media Resource Batch Downloader",
      `# Total files: ${targets.length} (Reels excluded)`,
      "# ====================================================================",
      "",
      "mkdir -p ig_archive_downloads/photos ig_archive_downloads/videos ig_archive_downloads/audio ig_archive_downloads/avatars ig_archive_downloads/misc",
      "",
      'echo "Starting download of ' + targets.length + ' media resources..."',
      "",
    ];

    targets.forEach((res, i) => {
      let folder = "ig_archive_downloads/misc";
      if (res.type === "photo") folder = "ig_archive_downloads/photos";
      else if (res.type === "video") folder = "ig_archive_downloads/videos";
      else if (res.type === "audio") folder = "ig_archive_downloads/audio";
      else if (res.type === "avatar") folder = "ig_archive_downloads/avatars";

      lines.push(
        `echo "[${i + 1}/${targets.length}] Downloading ${res.filename}..."`
      );
      lines.push(
        `curl -s -L --compressed -A "Mozilla/5.0" "${res.url}" -o "${folder}/${res.filename}" || echo "Failed to download ${res.filename}"`
      );
    });

    lines.push("");
    lines.push('echo "🎉 All downloads complete! Check the ig_archive_downloads folder."');

    const content = lines.join("\n");
    const blob = new Blob([content], { type: "text/x-sh;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `download_instagram_resources.sh`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  // 4. Download as Python Script
  const handleDownloadPythonScript = () => {
    const targets = getTargetResources();
    const pyCode = `#!/usr/bin/env python3
"""
Instagram Media Resource Multi-Threaded Downloader
Total files: ${targets.length} (Excluding Reels)
Usage: python3 download_resources.py
"""

import os
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

RESOURCES = ${JSON.stringify(
      targets.map((r) => ({
        url: r.url,
        filename: r.filename,
        type: r.type,
        sender: r.sender,
      })),
      null,
      2
    )}

OUTPUT_DIR = "ig_archive_downloads"

def download_item(item):
    type_dir = os.path.join(OUTPUT_DIR, item["type"] + "s")
    os.makedirs(type_dir, exist_ok=True)
    target_path = os.path.join(type_dir, item["filename"])
    
    if os.path.exists(target_path) and os.path.getsize(target_path) > 0:
        return item["filename"], True, "Already exists"
        
    req = urllib.request.Request(
        item["url"],
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp, open(target_path, "wb") as f:
            f.write(resp.read())
        return item["filename"], True, "Success"
    except Exception as e:
        return item["filename"], False, str(e)

def main():
    print(f"🚀 Starting multi-threaded download of {len(RESOURCES)} media items...")
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    success = 0
    failed = 0

    with ThreadPoolExecutor(max_workers=8) as executor:
        futures = {executor.submit(download_item, res): res for res in RESOURCES}
        for future in as_completed(futures):
            filename, ok, msg = future.result()
            if ok:
                success += 1
                print(f"✅ [{success}/{len(RESOURCES)}] {filename}: {msg}")
            else:
                failed += 1
                print(f"❌ Failed {filename}: {msg}")

    print(f"\\n🏁 Done! Success: {success}, Failed: {failed}. Saved in ./{OUTPUT_DIR}/")

if __name__ == "__main__":
    main()
`;

    const blob = new Blob([pyCode], { type: "text/x-python;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `download_instagram_resources.py`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  // 5. Download as JSON
  const handleDownloadJson = () => {
    const targets = getTargetResources();
    const content = JSON.stringify(targets, null, 2);
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `instagram_resources_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  // 6. Download as CSV
  const handleDownloadCsv = () => {
    const targets = getTargetResources();
    const headers = ["Filename", "Type", "Sender", "Conversation", "Timestamp", "URL"];
    const rows = targets.map((r) => [
      `"${r.filename.replace(/"/g, '""')}"`,
      `"${r.type}"`,
      `"${r.sender.replace(/"/g, '""')}"`,
      `"${r.conversationName.replace(/"/g, '""')}"`,
      `"${r.timestamp}"`,
      `"${r.url.replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `instagram_resources_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const getTypeIcon = (type: ExtractedResource["type"]) => {
    switch (type) {
      case "photo":
        return <Image size={14} className="text-emerald-500" />;
      case "video":
        return <Video size={14} className="text-blue-500" />;
      case "audio":
        return <Mic size={14} className="text-purple-500" />;
      case "avatar":
        return <User size={14} className="text-amber-500" />;
      default:
        return <Layers size={14} className="text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col font-sans">
      {/* Top Secret Header Bar */}
      <header className="h-16 border-b border-gray-800/80 bg-gray-900/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-3">
          {onBackToApp && (
            <button
              onClick={onBackToApp}
              className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors cursor-pointer"
              title="Return to Main Archive Viewer"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white shadow-md">
            <HardDriveDownload size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white tracking-wide">
                Direct Resource Links Exporter
              </h1>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                Secret Route
              </span>
            </div>
            <p className="text-xs text-gray-400">
              Extract, filter, and batch-download all media resource URLs (Reels excluded)
            </p>
          </div>
        </div>

        {allResources.length === 0 && onLoadMsgsJson && (
          <button
            onClick={onLoadMsgsJson}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer flex items-center gap-2"
          >
            <Download size={14} />
            Load msgs.json Archive
          </button>
        )}
      </header>

      {/* Main Content Area */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 flex flex-col gap-6">
        {/* Stats & Batch Export Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gray-900/70 border border-gray-800 rounded-xl p-4 flex flex-col justify-between shadow-sm">
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
              Total Resources Found
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-extrabold text-white">
                {allResources.length}
              </span>
              <span className="text-xs text-gray-500">files</span>
            </div>
            <span className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
              <ShieldCheck size={12} />
              Reels automatically filtered out
            </span>
          </div>

          <div className="bg-gray-900/70 border border-gray-800 rounded-xl p-4 flex flex-col justify-between shadow-sm">
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
              Media Breakdown
            </span>
            <div className="flex items-center gap-3 mt-2 text-xs font-medium">
              <span className="text-emerald-400">📷 {counts.photo} photos</span>
              <span className="text-blue-400">🎥 {counts.video} videos</span>
              <span className="text-purple-400">🎤 {counts.audio} voice</span>
            </div>
            <span className="text-[11px] text-amber-400 mt-1">
              👤 {counts.avatar} profile avatars
            </span>
          </div>

          <div className="md:col-span-2 bg-gradient-to-r from-gray-900 to-indigo-950/40 border border-indigo-900/50 rounded-xl p-4 flex flex-col justify-between shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                <Download size={14} />
                Batch Export & Download Tools
              </span>
              {selectedIds.size > 0 && (
                <span className="text-xs font-semibold px-2 py-0.5 bg-indigo-600/40 text-indigo-300 rounded-full border border-indigo-500/40">
                  {selectedIds.size} selected
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
              {/* Plain URLs List */}
              <button
                onClick={handleDownloadTxt}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-white transition-colors cursor-pointer border border-gray-700/60"
                title="Download plain TXT file of URLs (for wget/curl/aria2)"
              >
                <FileText size={13} className="text-blue-400" />
                <span>URLs (.txt)</span>
              </button>

              {/* Copy All */}
              <button
                onClick={handleCopyUrls}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-white transition-colors cursor-pointer border border-gray-700/60"
                title="Copy all filtered URLs to clipboard"
              >
                {copied ? (
                  <Check size={13} className="text-emerald-400" />
                ) : (
                  <Copy size={13} className="text-amber-400" />
                )}
                <span>{copied ? "Copied!" : "Copy URLs"}</span>
              </button>

              {/* Bash Script */}
              <button
                onClick={handleDownloadBashScript}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600/40 hover:bg-indigo-600 text-xs font-semibold text-indigo-200 hover:text-white transition-all cursor-pointer border border-indigo-500/50"
                title="Download bash script to auto-download all files with curl"
              >
                <Terminal size={13} className="text-indigo-300" />
                <span>Bash (.sh)</span>
              </button>

              {/* Python Script */}
              <button
                onClick={handleDownloadPythonScript}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600/40 hover:bg-indigo-600 text-xs font-semibold text-indigo-200 hover:text-white transition-all cursor-pointer border border-indigo-500/50"
                title="Download multi-threaded Python 3 script"
              >
                <Code2 size={13} className="text-yellow-400" />
                <span>Python (.py)</span>
              </button>

              {/* JSON */}
              <button
                onClick={handleDownloadJson}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-white transition-colors cursor-pointer border border-gray-700/60"
                title="Download structured JSON file"
              >
                <FileJson size={13} className="text-emerald-400" />
                <span>JSON (.json)</span>
              </button>

              {/* CSV */}
              <button
                onClick={handleDownloadCsv}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-white transition-colors cursor-pointer border border-gray-700/60"
                title="Download spreadsheet CSV file"
              >
                <FileSpreadsheet size={13} className="text-teal-400" />
                <span>CSV (.csv)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filters & Search Bar */}
        <div className="bg-gray-900/60 border border-gray-800/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          {/* Type Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { key: "all", label: `All (${counts.all})` },
              { key: "photo", label: `Photos (${counts.photo})` },
              { key: "video", label: `Videos (${counts.video})` },
              { key: "audio", label: `Voice Notes (${counts.audio})` },
              { key: "avatar", label: `Avatars (${counts.avatar})` },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setSelectedType(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  selectedType === tab.key
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-gray-800/80 text-gray-400 hover:text-gray-200 hover:bg-gray-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Conversation Filter */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            {/* Conversation Dropdown */}
            <div className="flex items-center gap-1.5 bg-gray-800/80 border border-gray-700/60 rounded-lg px-2.5 py-1.5 text-xs text-gray-300">
              <Filter size={12} className="text-gray-400 shrink-0" />
              <select
                value={selectedConv}
                onChange={(e) => setSelectedConv(e.target.value)}
                aria-label="Filter by conversation"
                className="bg-transparent border-none text-xs text-gray-200 focus:outline-hidden cursor-pointer"
              >
                <option value="all" className="bg-gray-900 text-white">
                  All Chats ({conversationNames.length})
                </option>
                {conversationNames.map((name) => (
                  <option key={name} value={name} className="bg-gray-900 text-white">
                    {name}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div className="relative flex-1 md:w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                type="text"
                placeholder="Search filename, sender..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-800/80 border border-gray-700/60 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-hidden focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Resources Table */}
        <div className="bg-gray-900/60 border border-gray-800/80 rounded-xl overflow-hidden shadow-sm flex flex-col">
          <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between text-xs text-gray-400">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={
                  filteredResources.length > 0 &&
                  selectedIds.size === filteredResources.length
                }
                onChange={selectAllFiltered}
                aria-label="Select all filtered resources"
                className="rounded-sm border-gray-700 bg-gray-800 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span className="font-semibold text-gray-300">
                Showing {filteredResources.length} of {allResources.length} resources
              </span>
            </div>

            {selectedIds.size > 0 && (
              <button
                onClick={() => setSelectedIds(new Set())}
                className="text-xs text-indigo-400 hover:underline cursor-pointer"
              >
                Clear selection
              </button>
            )}
          </div>

          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="bg-gray-900/90 sticky top-0 z-10 text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-800">
                <tr>
                  <th className="p-3 w-10"></th>
                  <th className="p-3 w-16">Preview</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Filename / Sender</th>
                  <th className="p-3">Conversation</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Resource URL</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {filteredResources.map((res) => {
                  const isSelected = selectedIds.has(res.id);
                  return (
                    <tr
                      key={res.id}
                      className={`hover:bg-gray-800/40 transition-colors ${
                        isSelected ? "bg-indigo-950/20" : ""
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(res.id)}
                          aria-label={`Select ${res.filename}`}
                          className="rounded-sm border-gray-700 bg-gray-800 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>

                      {/* Preview */}
                      <td className="p-3">
                        <div className="w-10 h-10 rounded-lg bg-gray-800 overflow-hidden flex items-center justify-center border border-gray-700/50">
                          {res.type === "photo" || res.type === "avatar" ? (
                            <img
                              src={res.url}
                              alt="thumb"
                              className="w-full h-full object-cover"
                              loading="lazy"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = "none";
                              }}
                            />
                          ) : res.type === "video" ? (
                            <Video size={16} className="text-blue-400" />
                          ) : (
                            <Mic size={16} className="text-purple-400" />
                          )}
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td className="p-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-800 border border-gray-700 text-[10px] font-medium uppercase tracking-wider">
                          {getTypeIcon(res.type)}
                          <span>{res.type}</span>
                        </span>
                      </td>

                      {/* Filename & Sender */}
                      <td className="p-3">
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-200 truncate max-w-[200px]">
                            {res.filename}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            By {res.sender}
                          </span>
                        </div>
                      </td>

                      {/* Conversation */}
                      <td className="p-3">
                        <span className="truncate max-w-[150px] text-gray-400">
                          {res.conversationName}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="p-3 whitespace-nowrap text-gray-500">
                        {formatShortDate(res.timestamp)} {formatTimeOnly(res.timestamp)}
                      </td>

                      {/* Direct URL */}
                      <td className="p-3">
                        <div className="flex items-center gap-2 max-w-[280px]">
                          <span className="truncate font-mono text-[10px] text-gray-400 bg-gray-950 px-2 py-1 rounded-sm border border-gray-800 select-all">
                            {res.url}
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(res.url);
                            }}
                            className="p-1 text-gray-500 hover:text-gray-200 transition-colors cursor-pointer"
                            title="Copy link"
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      </td>

                      {/* Open Action */}
                      <td className="p-3 text-right">
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-medium transition-colors"
                          title="Open resource URL in new tab"
                        >
                          <span>Open</span>
                          <ExternalLink size={11} />
                        </a>
                      </td>
                    </tr>
                  );
                })}

                {filteredResources.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-gray-500">
                      {allResources.length === 0
                        ? "No media resources loaded yet. Click 'Load msgs.json Archive' above to import your data."
                        : "No resources matched your filter criteria."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
