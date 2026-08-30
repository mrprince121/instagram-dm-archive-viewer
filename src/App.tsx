import React, { useState, useEffect } from "react";
import { ThemeProvider } from "./components/ui/ThemeToggle";
import { UploadScreen } from "./components/upload/UploadScreen";
import { AppShell } from "./components/layout/AppShell";
import { ConversationList } from "./components/conversations/ConversationList";
import { ConversationPanel } from "./components/layout/ConversationPanel";
import { MediaViewer } from "./components/media/MediaViewer";
import { SecretResourceExporter } from "./components/secret/SecretResourceExporter";
import { Conversation } from "./parser/types";
import { parseInstagramJson } from "./parser/instagramParser";
import dummyData from "./data/dummyData.json";

function isSecretRouteActive(): boolean {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  const search = window.location.search.toLowerCase();
  return (
    hash.includes("secret") ||
    hash.includes("export") ||
    hash.includes("download") ||
    path.includes("secret") ||
    path.includes("export") ||
    path.includes("download") ||
    search.includes("secret") ||
    search.includes("export")
  );
}

export default function App() {
  const [appState, setAppState] = useState<"upload" | "parsing" | "archive">("upload");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSecretRoute, setIsSecretRoute] = useState<boolean>(isSecretRouteActive);

  // Fullscreen media state
  const [mediaViewer, setMediaViewer] = useState<{ url: string; type: "photo" | "video" } | null>(
    null
  );

  // Listen to route changes (hash / history)
  useEffect(() => {
    const handleRouteChange = () => {
      setIsSecretRoute(isSecretRouteActive());
    };

    window.addEventListener("hashchange", handleRouteChange);
    window.addEventListener("popstate", handleRouteChange);
    return () => {
      window.removeEventListener("hashchange", handleRouteChange);
      window.removeEventListener("popstate", handleRouteChange);
    };
  }, []);

  // Auto-load msgs.json if visiting secret route with empty data
  useEffect(() => {
    if (isSecretRoute && conversations.length === 0) {
      handleLoadMsgsJson();
    }
  }, [isSecretRoute]);

  const handleLoadDemo = () => {
    setAppState("parsing");
    setError(null);

    setTimeout(() => {
      try {
        const parsed = parseInstagramJson(dummyData);
        setConversations(parsed);
        if (parsed.length > 0) {
          setSelectedConvId(parsed[0].id);
        }
        setAppState("archive");
      } catch (err: any) {
        setError(err.message || "Failed to load demo data.");
        setAppState("upload");
      }
    }, 400);
  };

  const handleLoadMsgsJson = async () => {
    setAppState("parsing");
    setError(null);

    try {
      const response = await fetch("/msgs.json");
      if (!response.ok) {
        throw new Error(`Could not find msgs.json (HTTP ${response.status})`);
      }
      const rawJson = await response.json();
      const parsed = parseInstagramJson(rawJson);
      setConversations(parsed);
      if (parsed.length > 0) {
        setSelectedConvId(parsed[0].id);
      }
      setAppState("archive");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load msgs.json archive.");
      setAppState("upload");
    }
  };

  const handleFileUpload = (file: File) => {
    setAppState("parsing");
    setError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const rawJson = JSON.parse(content);
        const parsed = parseInstagramJson(rawJson);
        setConversations(parsed);
        if (parsed.length > 0) {
          setSelectedConvId(parsed[0].id);
        }
        setAppState("archive");
      } catch (err: any) {
        console.error(err);
        setError("Invalid JSON format. Please upload a valid Instagram archive or msgs.json.");
        setAppState("upload");
      }
    };
    reader.onerror = () => {
      setError("Failed to read file.");
      setAppState("upload");
    };

    setTimeout(() => {
      reader.readAsText(file);
    }, 300);
  };

  const handleReset = () => {
    setAppState("upload");
    setConversations([]);
    setSelectedConvId(null);
    setError(null);
  };

  const selectedConversation = conversations.find((c) => c.id === selectedConvId) || null;

  // Render Secret Exporter Route (Unlinked from main UI)
  if (isSecretRoute) {
    return (
      <ThemeProvider>
        <SecretResourceExporter
          conversations={conversations}
          onLoadMsgsJson={handleLoadMsgsJson}
          onBackToApp={() => {
            window.location.hash = "";
            window.history.pushState(null, "", "/");
            setIsSecretRoute(false);
          }}
        />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      {appState === "upload" || appState === "parsing" ? (
        <UploadScreen
          onFileSelect={handleFileUpload}
          onLoadMsgsJson={handleLoadMsgsJson}
          onLoadDemo={handleLoadDemo}
          isParsing={appState === "parsing"}
          error={error}
        />
      ) : (
        <AppShell
          onReset={handleReset}
          showMainOnMobile={selectedConvId !== null}
          sidebar={
            <ConversationList
              conversations={conversations}
              selectedId={selectedConvId}
              onSelect={(id) => setSelectedConvId(id)}
            />
          }
          main={
            <ConversationPanel
              conversation={selectedConversation}
              onBack={() => setSelectedConvId(null)}
              onMediaClick={(url, type) => setMediaViewer({ url, type })}
            />
          }
        />
      )}

      {mediaViewer && (
        <MediaViewer
          url={mediaViewer.url}
          type={mediaViewer.type}
          onClose={() => setMediaViewer(null)}
        />
      )}
    </ThemeProvider>
  );
}
