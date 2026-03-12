import { useState, useEffect } from "react";
import { Plus, Trash2, X, Sparkles, Layout, Search, RotateCcw, ChevronRight } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import COMPANIES from "../data/companies.json";

function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

const T = {
  bg:      "#f2efe8",
  surface: "#ffffff",
  border:  "#e5e1d8",
  accent:  "#3d3d3d",
  black:   "#1c1c1c",
  ink:     "#333333",
  gray:    "#696969",
  muted:   "#a0a0a0",
  rule:    "#dddad2",
  red:     "#b83232",
  green:   "#2d6e4e",
};

interface SidebarProps {
  isOpen: boolean;
  activeTicker: string;
  activeYear: string;
  onSelect: (ticker: string, year: string) => void;
  onToggle: () => void;
  onReset?: () => void;
}

export default function Sidebar({ isOpen, activeTicker, activeYear, onSelect, onToggle, onReset }: SidebarProps) {
  const [myWatchlist, setMyWatchlist] = useState<string[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [searchTicker, setSearchTicker] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(["AAPL"]));

  useEffect(() => {
    const saved = localStorage.getItem("analyxt_watchlist");
    if (saved) setMyWatchlist(JSON.parse(saved));
    else setMyWatchlist(["AAPL"]);
  }, []);

  useEffect(() => {
    localStorage.setItem("analyxt_watchlist", JSON.stringify(myWatchlist));
  }, [myWatchlist]);

  const handleResetSession = () => {
    if (confirm("Hard Reset: This will wipe all chat history and restore default settings. Continue?")) {
      setMyWatchlist(["AAPL"]);
      setExpandedIds(new Set());
      localStorage.removeItem("analyxt_watchlist");
      if (onReset) onReset();
      onToggle();
    }
  };

  const toggleExpand = (id: string) => {
    const s = new Set(expandedIds);
    s.has(id) ? s.delete(id) : s.add(id);
    setExpandedIds(s);
  };

  const handleAddCompany = (ticker: string) => {
    if (!myWatchlist.includes(ticker)) {
      setMyWatchlist([...myWatchlist, ticker]);
      setExpandedIds(prev => new Set(prev).add(ticker));
    }
    setIsAdding(false);
    setSearchTicker("");
  };

  const removeCompany = (e: React.MouseEvent, ticker: string) => {
    e.stopPropagation();
    setMyWatchlist(myWatchlist.filter(t => t !== ticker));
    if (activeTicker === ticker) onSelect("", "");
  };

  const searchResults = COMPANIES.filter(c =>
    !myWatchlist.includes(c.id) &&
    (c.name.toLowerCase().includes(searchTicker.toLowerCase()) || c.id.toLowerCase().includes(searchTicker.toLowerCase()))
  );

  return (
    <div
      className={cn(
        "flex-shrink-0 border-r transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] overflow-hidden z-50 flex flex-col",
        isOpen ? "w-64 opacity-100" : "w-0 opacity-0 border-r-0"
      )}
      style={{ background: T.bg, borderColor: T.rule }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between flex-shrink-0">
        <span className="font-bold text-lg tracking-tight" style={{ color: T.black, fontFamily: "'Georgia', serif" }}>
          Analyxt<span style={{ color: T.muted }}>.</span>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="p-2 rounded-lg border transition-all duration-200 active:scale-95"
            style={{
              background:  isAdding ? T.accent : T.surface,
              borderColor: isAdding ? T.accent : T.border,
              color:       isAdding ? "#fff"   : T.muted,
            }}
          >
            {isAdding ? <X size={14} /> : <Plus size={14} />}
          </button>
          <button
            onClick={onToggle}
            className="p-2 rounded-lg border transition-all duration-200 active:scale-95"
            style={{ background: T.surface, borderColor: T.border, color: T.muted }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = T.black; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = T.muted; }}
          >
            <Layout size={14} />
          </button>
        </div>
      </div>

      {/* Search */}
      {isAdding && (
        <div className="px-4 pb-3 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="relative">
            <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: T.muted }} />
            <input
              id="sidebar-search-input"
              autoFocus
              type="text"
              placeholder="Search asset..."
              value={searchTicker}
              onChange={e => setSearchTicker(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border outline-none"
              style={{ background: T.surface, borderColor: T.border, color: T.ink, caretColor: T.accent }}
              onFocus={e => (e.currentTarget.style.borderColor = T.accent)}
              onBlur={e => (e.currentTarget.style.borderColor = T.border)}
            />
          </div>
          {searchTicker && (
            <div className="mt-1.5 rounded-lg border overflow-hidden shadow-lg max-h-44 overflow-y-auto"
              style={{ background: T.surface, borderColor: T.border }}>
              {searchResults.map(c => (
                <button key={c.id} onClick={() => handleAddCompany(c.id)}
                  className="w-full text-left px-3 py-2.5 text-xs flex items-center justify-between border-b last:border-0 transition-colors"
                  style={{ borderColor: T.rule }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = T.bg}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                  <span className="font-medium" style={{ color: T.ink }}>{c.name}</span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border"
                    style={{ color: T.muted, borderColor: T.border, background: T.bg }}>{c.id}</span>
                </button>
              ))}
              {searchResults.length === 0 && (
                <div className="px-3 py-2.5 text-[10px] text-center" style={{ color: T.muted }}>No assets found</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Watchlist label */}
      <div className="px-5 pb-1.5">
        <span className="text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.muted }}>Watchlist</span>
      </div>

      {/* Watchlist */}
      <div className="flex-1 overflow-y-auto px-3 pb-3" style={{ scrollbarWidth: "none" }}>
        <div className="space-y-0.5">
          {myWatchlist.map(ticker => {
            const company = COMPANIES.find(c => c.id === ticker) || { id: ticker, name: ticker, years: [] as string[] };
            const years = (company as any).years?.length > 0 ? (company as any).years : ["2023"];
            const isExpanded = expandedIds.has(ticker);
            const isActive = activeTicker === ticker;

            return (
              <div key={ticker} className="group/item">
                <div
                  onClick={() => toggleExpand(ticker)}
                  className="flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all duration-150 select-none border"
                  style={{
                    background:  isActive ? T.surface : "transparent",
                    borderColor: isActive ? T.border  : "transparent",
                  }}
                  onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = T.surface + "80"; }}
                  onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ background: isActive ? T.accent : T.muted }} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: isActive ? T.black : T.ink }}>
                        {company.name}
                      </p>
                      <p className="text-[9px] font-mono" style={{ color: T.muted }}>{ticker}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={e => removeCompany(e, ticker)}
                      className="opacity-0 group-hover/item:opacity-100 p-1 rounded transition-all"
                      style={{ color: T.muted }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = T.red; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = T.muted; }}
                    >
                      <Trash2 size={11} />
                    </button>
                    <div style={{ color: T.muted, transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>
                      <ChevronRight size={11} />
                    </div>
                  </div>
                </div>

                <div className={cn("overflow-hidden transition-all duration-250", isExpanded ? "max-h-48 opacity-100" : "max-h-0 opacity-0")}>
                  <div className="ml-5 pl-3 py-1 space-y-0.5" style={{ borderLeft: `1px solid ${T.rule}` }}>
                    {years.map((year: string) => {
                      const isYearActive = activeTicker === ticker && activeYear === year;
                      return (
                        <button key={year} onClick={() => onSelect(ticker, year)}
                          className="w-full text-left px-2.5 py-1.5 text-[11px] rounded-md transition-all flex items-center justify-between"
                          style={{
                            background:  isYearActive ? T.accent : "transparent",
                            color:       isYearActive ? "#fff"   : T.gray,
                            fontFamily:  "monospace",
                          }}
                          onMouseEnter={e => { if (!isYearActive) { (e.currentTarget as HTMLElement).style.background = T.surface; (e.currentTarget as HTMLElement).style.color = T.black; }}}
                          onMouseLeave={e => { if (!isYearActive) { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = T.gray; }}}>
                          <span>FY{year}</span>
                          {isYearActive && <Sparkles size={8} style={{ opacity: 0.6 }} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-4 border-t flex-shrink-0" style={{ borderColor: T.rule }}>
        <button
          onClick={handleResetSession}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-xs font-medium transition-all duration-200"
          style={{ background: T.surface, borderColor: T.border, color: T.muted, fontFamily: "system-ui, sans-serif" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = T.red; (e.currentTarget as HTMLElement).style.color = T.red; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = T.border; (e.currentTarget as HTMLElement).style.color = T.muted; }}
        >
          <span>Reset Session</span>
          <RotateCcw size={12} />
        </button>
      </div>
    </div>
  );
}