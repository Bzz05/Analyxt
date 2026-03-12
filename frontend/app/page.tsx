"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Message } from "../types/index";
import Navbar from "../components/Navbar";
import ChatView from "../components/views/ChatView";
import ArchitectureView from "../components/views/ArchitectureView";
import AboutView from "../components/views/AboutView";

const STORAGE_KEY_CHATS = "analyxt_all_chats";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function Dashboard() {
  const router = useRouter();
  const [currentView, setCurrentView] = useState<"chat" | "architecture" | "about">("chat");
  const [allChats, setAllChats] = useState<Record<string, Message[]>>({});
  const [ticker, setTicker] = useState<string>("");
  const [year, setYear] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [modelWarm, setModelWarm] = useState(false);

  useEffect(() => {
    const init = async () => {

      try {
        const response = await fetch(`${API_URL}/health`);
        const data = await response.json();
        if (data.maintenance) router.push("/maintenance");
      } catch (err) {
        console.error("Failed to check maintenance status:", err);
      }
    };
    init();
  }, [router]);

  useEffect(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY_CHATS);
    if (saved) {
      try {
        setAllChats(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load chat history:", e);
      }
    }
  }, []);

  useEffect(() => {
    if (Object.keys(allChats).length > 0) {
      sessionStorage.setItem(STORAGE_KEY_CHATS, JSON.stringify(allChats));
    }
  }, [allChats]);

  const activeKey = `${ticker}-${year}`;
  const currentHistory = allChats[activeKey] || [];

  const handleChatRequest = async (message: string) => {
    if (!ticker || !year) return;

    setLoading(true);

    const userMsg: Message = { role: "user", content: message };
    const newHistory = [...currentHistory, userMsg];
    setAllChats(prev => ({ ...prev, [activeKey]: newHistory }));

    try {
      let response: Response | null = null;
      let lastError: Error | null = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          response = await fetch(`${API_URL}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message, ticker, year: parseInt(year) })
          });
          break;
        } catch (e: any) {
          lastError = e;
          if (attempt < 2) await new Promise(r => setTimeout(r, 3000));
        }
      }

      if (!response) {
        throw lastError || new Error("Request failed after 3 attempts");
      }

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const rawText = await response.text();

      let data;
      try {
        data = JSON.parse(rawText);
      } catch (e) {
        console.error("JSON PARSE ERROR. Raw text:", rawText);
        throw new Error("Invalid JSON response from server");
      }


      let parsedResponse;
      try {
        parsedResponse = JSON.parse(data.response);
      } catch (e) {
        parsedResponse = { analysis: data.response };
      }

      const botMsg: Message = {
        role: "bot",
        content: JSON.stringify(parsedResponse),
        meta: data.meta,
        evidence: data.evidence || []
      };

      setAllChats(prev => ({
        ...prev,
        [activeKey]: [...newHistory, botMsg]
      }));
      setModelWarm(true);

    } catch (err: any) {
      console.error("Chat error details:", err);

      const errorMsg: Message = {
        role: "bot",
        content: JSON.stringify({
          analysis: `System Error: ${err.message || "Unknown error"}. \n\nPlease ensure the backend is running and the model is loaded.`,
          summary_tldr: "Connection Error",
          sentiment: "Neutral",
          risk_level: "High",
          price_direction: "Neutral",
          confidence_score: 0,
          key_catalysts: []
        }),
        meta: {
          model: "error",
          chunks_retrieved: 0,
          duration_sec: 0,
          tokens_sec: 0
        },
        evidence: []
      };

      setAllChats(prev => ({
        ...prev,
        [activeKey]: [...newHistory, errorMsg]
      }));
    } finally {
      setLoading(false);
    }
  };

  const handleHardReset = () => {
    setAllChats({});
    setTicker("");
    setYear("");
    sessionStorage.removeItem(STORAGE_KEY_CHATS);
  };

  return (
    <div className="relative flex h-[100dvh] w-full bg-white font-sans text-gray-900 overflow-hidden">
      <Navbar currentView={currentView} setCurrentView={setCurrentView} />

      <div className="flex-1 flex flex-col h-full min-h-0 relative">
        {currentView === "architecture" && <ArchitectureView />}
        {currentView === "about" && <AboutView />}

        <div className={currentView !== "chat" ? "hidden" : "h-full w-full"}>
          <ChatView
            history={currentHistory}
            loading={loading}
            modelWarm={modelWarm}
            inputTicker={ticker}
            setInputTicker={setTicker}
            inputYear={year}
            setInputYear={setYear}
            onSendMessage={handleChatRequest}
            currentView={currentView}
            onNavigate={setCurrentView as any}
            onReset={handleHardReset}
          />
        </div>
      </div>
    </div>
  );
}