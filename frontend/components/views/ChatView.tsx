import { useRef, useEffect, useState, useCallback } from "react";
import { Layout, Command, Loader2, ArrowUpRight, TrendingUp, DollarSign, AlertCircle, BarChart3 } from "lucide-react";
import { Message } from "../../types/index";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import AnalysisCard from "../AnalysisCard";
import Sidebar from "../Sidebar";
import COMPANIES from "../../data/companies.json";

function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

const T = {
  bg: "#f2efe8",
  surface: "#ffffff",
  border: "#e5e1d8",
  accent: "#3d3d3d",
  black: "#1c1c1c",
  ink: "#333333",
  gray: "#696969",
  muted: "#a0a0a0",
  rule: "#dddad2",
  green: "#2d6e4e",
  red: "#b83232",
};

const WELCOME_SUBTITLES = [
  "Ready when you are.",
  "Standing by.",
  "What can I help with?",
  "What's on your mind today?",
];

interface ChatViewProps {
  history: Message[];
  loading: boolean;
  modelWarm: boolean;
  inputTicker: string;
  setInputTicker: (val: string) => void;
  inputYear: string;
  setInputYear: (val: string) => void;
  onSendMessage: (msg: string) => void;
  currentView: string;
  onNavigate: (view: "chat" | "architecture" | "about") => void;
  onReset: () => void;
}

export default function ChatView(props: ChatViewProps) {
  const { history, loading, modelWarm, inputTicker, setInputTicker, inputYear, setInputYear, onSendMessage, onReset } = props;

  const [query, setQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [subtitle, setSubtitle] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [loadingSec, setLoadingSec] = useState(0);

  useEffect(() => {
    if (!loading) { setLoadingSec(0); return; }
    const t = setInterval(() => setLoadingSec(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [loading]);

  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const lineHeight = 20;
    const maxLines = 3;
    const maxH = lineHeight * maxLines + 16;
    el.style.height = Math.min(el.scrollHeight, maxH) + "px";
    el.style.overflowY = el.scrollHeight > maxH ? "auto" : "hidden";
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  useEffect(() => {
    setSubtitle(WELCOME_SUBTITLES[Math.floor(Math.random() * WELCOME_SUBTITLES.length)]);
  }, []);

  useEffect(() => {
    if (scrollRef.current)
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [history, loading]);

  const onSearch = (textOverride?: string) => {
    const text = textOverride || query;
    if (!text.trim() || loading) return;
    onSendMessage(text);
    setQuery("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.overflowY = "hidden";
    }
  };

  const handleSelectCompany = () => {
    setSidebarOpen(true);
    setTimeout(() => document.getElementById("sidebar-search-input")?.focus(), 100);
  };

  const parseBotContent = (content: string) => {
    try { return JSON.parse(content); }
    catch { return { analysis: content }; }
  };

  const activeCompany = COMPANIES.find(c => c.id === inputTicker);
  const isLanding = !inputTicker || !inputYear;

  const SUGGESTIONS = [
    { icon: AlertCircle, label: "Risk Factors", prompt: "What are the primary risk factors?" },
    { icon: TrendingUp, label: "Revenue Performance", prompt: "How did revenue perform this year?" },
    { icon: DollarSign, label: "Cash & Liquidity", prompt: "Analyze cash flow and liquidity position." },
    { icon: BarChart3, label: "Segment Performance", prompt: "Which business segments performed best?" },
  ];

  return (
    <div className="flex h-full w-full overflow-hidden" style={{ background: T.bg }}>

      <Sidebar
        isOpen={sidebarOpen}
        activeTicker={inputTicker}
        activeYear={inputYear}
        onSelect={(t, y) => { setInputTicker(t); setInputYear(y); }}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        onReset={onReset}
      />

      <div className="flex-1 flex flex-col h-full relative min-w-0" style={{ background: T.bg }}>

        <div
          className="absolute top-0 left-0 right-0 h-32 z-30 pointer-events-none"
          style={{ background: `linear-gradient(to bottom, ${T.bg} 30%, transparent)` }}
        />

        <header className="absolute top-0 left-0 right-0 z-40 px-5 pt-4 flex justify-between items-center pointer-events-none"
          style={{ height: "56px" }}>

          <div className="flex items-center gap-2 pointer-events-auto">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-lg border transition-all duration-200 animate-in fade-in zoom-in"
                style={{ background: T.surface, borderColor: T.border, color: T.muted }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = T.black; (e.currentTarget as HTMLElement).style.borderColor = T.accent; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = T.muted; (e.currentTarget as HTMLElement).style.borderColor = T.border; }}
              >
                <Layout size={15} />
              </button>
            )}
            {inputTicker && (
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border animate-in slide-in-from-left-4 duration-300"
                style={{ background: T.surface, borderColor: T.border }}>
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: T.green }} />
                <span className="text-xs font-semibold" style={{ color: T.black }}>{activeCompany?.name}</span>
                <span style={{ color: T.rule }}>|</span>
                <span className="text-[11px] font-mono" style={{ color: T.muted }}>FY{inputYear}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border pointer-events-auto"
            style={{ background: T.surface, borderColor: T.border }}>
            <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: T.green }} />
            <span className="text-[11px] font-mono" style={{ color: T.muted }}>analyxt-qwen</span>
          </div>
        </header>

        <div
          ref={scrollRef}
          className={cn("flex-1 overflow-y-auto pb-40 relative z-20", isLanding ? "flex flex-col pt-14" : "pt-32 px-5 space-y-6")}
          style={{ scrollbarWidth: "none" }}
        >

          {isLanding ? (
            <div className="flex-1 flex flex-col items-center justify-center animate-in fade-in duration-700 px-5">
              <div className="flex flex-col items-center space-y-8 text-center">
                <div className="w-10 h-10 rounded-xl border flex items-center justify-center"
                  style={{ background: T.surface, borderColor: T.border }}>
                  <Command size={18} style={{ color: T.muted }} />
                </div>
                <div className="space-y-1.5">
                  <h1 className="text-3xl font-light tracking-tight" style={{ color: T.black, fontFamily: "'Georgia', serif" }}>
                    {greeting}
                  </h1>
                  <p className="text-sm" style={{ color: T.muted, fontFamily: "system-ui, sans-serif" }}>{subtitle}</p>
                </div>
                <button
                  onClick={handleSelectCompany}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl border text-sm font-medium transition-all duration-200 hover:-translate-y-0.5"
                  style={{ background: T.surface, borderColor: T.border, color: T.gray, fontFamily: "system-ui, sans-serif" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = T.accent; (e.currentTarget as HTMLElement).style.color = T.black; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = T.border; (e.currentTarget as HTMLElement).style.color = T.gray; }}
                >
                  Select a company
                  <ArrowUpRight size={14} />
                </button>
              </div>
            </div>

          ) : history.length === 0 ? (
            <div className="flex flex-col justify-center min-h-[55vh] max-w-3xl mx-auto w-full space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500">
              <div>
                <h1 className="text-2xl font-medium tracking-tight mb-1" style={{ color: T.black, fontFamily: "'Georgia', serif" }}>
                  {greeting}
                </h1>
                <p className="text-sm" style={{ color: T.muted, fontFamily: "system-ui, sans-serif" }}>
                  Ready to analyze{" "}
                  <span className="font-semibold" style={{ color: T.ink }}>{inputTicker} {inputYear}</span>.
                  What would you like to know?
                </p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {SUGGESTIONS.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => onSearch(s.prompt)}
                    className="flex flex-col items-start justify-between p-4 h-28 rounded-xl border text-left transition-all duration-200 group hover:-translate-y-0.5"
                    style={{ background: T.surface, borderColor: T.border }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = T.accent; (e.currentTarget as HTMLElement).style.boxShadow = "0 2px 12px rgba(0,0,0,0.06)"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = T.border; (e.currentTarget as HTMLElement).style.boxShadow = "none"; }}
                  >
                    <s.icon size={16} style={{ color: T.muted }} />
                    <div>
                      <p className="text-xs font-bold mb-0.5" style={{ color: T.ink, fontFamily: "system-ui, sans-serif" }}>{s.label}</p>
                      <p className="text-[10px] leading-tight" style={{ color: T.muted, fontFamily: "system-ui, sans-serif" }}>{s.prompt}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

          ) : (
            <div className="max-w-3xl mx-auto w-full space-y-6">
              {history.map((msg, i) => (
                msg.role === "user" ? (
                  <div key={i} className="flex justify-end animate-in fade-in slide-in-from-bottom-3 duration-400">
                    <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm text-sm shadow-sm"
                      style={{
                        background: T.accent, color: "#fff", fontFamily: "system-ui, sans-serif",
                        maxWidth: "55ch", lineHeight: "1.5",
                        maxHeight: "100px", overflowY: "auto", overflowX: "hidden",
                        overflowWrap: "break-word", wordBreak: "break-word",
                        scrollbarWidth: "thin",
                      }}>
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <div key={i} className="w-full animate-in fade-in slide-in-from-bottom-3 duration-400">
                    <AnalysisCard data={parseBotContent(msg.content)} meta={msg.meta} evidence={msg.evidence} />
                  </div>
                )
              ))}
            </div>
          )}

          {loading && (
            <div className="max-w-3xl mx-auto w-full flex items-center gap-3 py-3 animate-in fade-in duration-300">
              <div className="w-7 h-7 rounded-full border flex items-center justify-center"
                style={{ background: T.surface, borderColor: T.border }}>
                <Loader2 size={13} className="animate-spin" style={{ color: T.accent }} />
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
                  {modelWarm
                    ? (loadingSec < 8
                      ? "Analyzing filing..."
                      : loadingSec < 20
                        ? "Processing query..."
                        : "Generating analysis — hang tight...")
                    : (loadingSec < 8
                      ? "Analyzing filing..."
                      : loadingSec < 20
                        ? "Loading model into GPU..."
                        : loadingSec < 40
                          ? "Almost ready — initializing model..."
                          : "Generating analysis — hang tight...")}
                </p>
                <p className="text-[10px] font-mono" style={{ color: T.muted }}>
                  {modelWarm
                    ? (loadingSec < 8
                      ? `Retrieving ${inputTicker} ${inputYear} data`
                      : `Processing · ${loadingSec}s`)
                    : (loadingSec < 8
                      ? `Retrieving ${inputTicker} ${inputYear} data`
                      : loadingSec < 20
                        ? `First request takes a moment · ${loadingSec}s`
                        : `Processing · ${loadingSec}s`)}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="absolute bottom-0 left-0 right-0 z-20 px-5 pb-5 pt-2" style={{ background: T.bg }}>
          <div className="h-8 -mt-8 pointer-events-none"
            style={{ background: `linear-gradient(to top, ${T.bg}, transparent)` }} />
          <div className="max-w-2xl mx-auto">
            <div className="relative rounded-2xl border overflow-hidden transition-all duration-200"
              style={{ background: T.surface, borderColor: T.border, boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={query}
                maxLength={500}
                onChange={e => { setQuery(e.target.value); autoResize(); }}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !loading) { e.preventDefault(); onSearch(); } }}
                onFocus={e => { (e.currentTarget.closest("div") as HTMLElement).style.borderColor = T.accent; }}
                onBlur={e => { (e.currentTarget.closest("div") as HTMLElement).style.borderColor = T.border; }}
                disabled={!inputTicker || !inputYear}
                placeholder={
                  loading ? "Analyzing filing..."
                    : inputTicker ? `Ask about ${inputTicker}'s financials, risks, or performance...`
                      : "Select a company first..."
                }
                className="w-full pl-5 pr-14 py-3 bg-transparent outline-none text-sm disabled:opacity-40 resize-none"
                style={{ color: T.ink, fontFamily: "system-ui, sans-serif", caretColor: T.accent, lineHeight: "20px", maxHeight: "76px", overflowY: "hidden", scrollbarWidth: "thin" }}
              />
              <button
                onClick={() => onSearch()}
                disabled={loading || !query || !inputTicker || !inputYear}
                className="absolute right-3 bottom-2.5 w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 active:scale-95 disabled:opacity-0 disabled:scale-75"
                style={{ background: T.accent, color: "#fff" }}
              >
                <ArrowUpRight size={17} strokeWidth={2.5} />
              </button>
            </div>
            <div className="flex flex-col items-center mt-2 gap-0.5">
              <p className="text-[10px] font-mono" style={{ color: T.muted }}>
                AI-generated · not financial advice · verify before acting
              </p>
              {query.length > 0 && (
                <p className="text-[10px] font-mono" style={{ color: query.length >= 480 ? T.red : T.muted }}>
                  {query.length}/500
                </p>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}