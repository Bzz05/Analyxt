import { useState, useRef } from "react";
import { AlertTriangle, CheckCircle, FileText, TrendingUp, TrendingDown, Minus, ShieldAlert, Cpu, Clock, Zap, ExternalLink } from "lucide-react";
import { AnalysisData, MessageMetadata, Evidence } from "../types/index";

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
  red: "#b83232",
  green: "#2d6e4e",
  amber: "#a16c1f",
  blue: "#3567a0",
};

interface AnalysisCardProps {
  data?: AnalysisData;
  meta?: MessageMetadata;
  evidence?: Evidence[];
}

export default function AnalysisCard({ data, meta, evidence }: AnalysisCardProps) {
  const [hoveredEvidence, setHoveredEvidence] = useState<number | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<'bottom' | 'top'>('bottom');
  const [isTooltipHovered, setIsTooltipHovered] = useState(false);
  const leaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const safeData = {
    sentiment: data?.sentiment || "Neutral",
    price_direction: data?.price_direction || "Neutral",
    risk_level: data?.risk_level || "Low",
    confidence_score: data?.confidence_score || 0,
    summary_tldr: data?.summary_tldr || "Analysis processed.",
    analysis: data?.analysis || "No details provided.",
    key_catalysts: data?.key_catalysts || []
  };

  const getSentimentStyles = (s: string) => {
    const val = s.toLowerCase();
    if (val.includes("positive") || val.includes("bullish"))
      return { bg: T.green + "10", text: T.green, border: T.green + "30", icon: TrendingUp };
    if (val.includes("negative") || val.includes("bearish"))
      return { bg: T.red + "10", text: T.red, border: T.red + "30", icon: TrendingDown };
    return { bg: T.bg, text: T.gray, border: T.border, icon: Minus };
  };

  const getRiskColor = (r: string) => {
    const val = r.toLowerCase();
    if (val.includes("high")) return { bg: T.red + "10", text: T.red, border: T.red + "30" };
    if (val.includes("medium")) return { bg: T.amber + "10", text: T.amber, border: T.amber + "30" };
    return { bg: T.green + "10", text: T.green, border: T.green + "30" };
  };

  const handleEvidenceEnter = (i: number, event: React.MouseEvent<HTMLDivElement>) => {
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }

    const card = cardRef.current;
    const target = event.currentTarget;

    if (card && target) {
      const cardRect = card.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const spaceBelow = cardRect.bottom - targetRect.bottom;
      setTooltipPosition(spaceBelow < 350 ? 'top' : 'bottom');
    }

    setHoveredEvidence(i);
  };

  const handleEvidenceLeave = () => {
    leaveTimeoutRef.current = setTimeout(() => {
      if (!isTooltipHovered) {
        setHoveredEvidence(null);
      }
    }, 300);
  };

  const handleTooltipEnter = () => {
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }
    setIsTooltipHovered(true);
  };

  const handleTooltipLeave = () => {
    setIsTooltipHovered(false);
    setHoveredEvidence(null);
  };

  const sentimentStyle = getSentimentStyles(safeData.sentiment);
  const priceStyle = getSentimentStyles(safeData.price_direction);
  const riskStyle = getRiskColor(safeData.risk_level);

  const SentimentIcon = sentimentStyle.icon;
  const PriceIcon = priceStyle.icon;

  const confPct = (safeData.confidence_score * 100).toFixed(0);

  return (
    <div
      ref={cardRef}
      className="w-full rounded-xl border overflow-visible my-2 animate-in fade-in slide-in-from-bottom-2 duration-500"
      style={{ background: T.surface, borderColor: T.border, boxShadow: "0 2px 10px rgba(0,0,0,0.04)" }}
    >

      <div className="p-5 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center"
        style={{ borderBottom: `1px solid ${T.rule}`, background: T.bg + "80" }}>
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-widest font-mono border"
              style={{ background: sentimentStyle.bg, color: sentimentStyle.text, borderColor: sentimentStyle.border }}>
              <SentimentIcon size={11} /> {safeData.sentiment}
            </span>
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-widest font-mono border"
              style={{ background: priceStyle.bg, color: priceStyle.text, borderColor: priceStyle.border }}>
              <PriceIcon size={11} /> {safeData.price_direction}
            </span>
          </div>
          <h3 className="text-base font-bold leading-tight tracking-tight"
            style={{ color: T.black, fontFamily: "'Georgia', serif" }}>
            {safeData.summary_tldr}
          </h3>
        </div>

        <div className="flex items-center gap-3 px-3 py-2 rounded-xl border shrink-0"
          style={{ background: T.surface, borderColor: T.border }}>
          <div className="relative w-10 h-10 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none" stroke={T.rule} strokeWidth="3" />
              <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none" stroke={T.accent} strokeWidth="3"
                strokeDasharray={`${safeData.confidence_score * 100}, 100`}
                className="transition-all duration-1000 ease-out" />
            </svg>
            <span className="absolute text-[10px] font-bold" style={{ color: T.ink }}>{confPct}%</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.muted }}>Confidence</span>
            <span className="text-xs font-medium" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>Model Certainty</span>
          </div>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">

        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.muted }}>
            <FileText size={13} /> Strategic Analysis
          </div>
          <div className="max-h-[200px] overflow-y-auto pr-2" style={{ scrollbarWidth: "thin" }}>
            <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
              {safeData.analysis}
            </p>
          </div>

          {evidence && evidence.length > 0 && (
            <div className="pt-4 space-y-3" style={{ borderTop: `1px solid ${T.rule}` }}>
              <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.muted }}>
                <ExternalLink size={13} /> Source Evidence
              </div>
              <div className="space-y-2">
                {evidence.map((ev, i) => (
                  <div
                    key={i}
                    className="relative p-3 rounded-xl border transition-all cursor-pointer"
                    style={{ background: T.bg, borderColor: T.border }}
                    onMouseEnter={(e) => handleEvidenceEnter(i, e)}
                    onMouseLeave={handleEvidenceLeave}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.accent }}>{ev.section}</span>
                      <span className="text-[9px] font-mono" style={{ color: T.muted }}>• Match: {(ev.score * 100).toFixed(0)}%</span>
                    </div>
                    <p className="text-xs leading-snug line-clamp-2" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>{ev.text}</p>

                    {hoveredEvidence === i && (
                      <div
                        className={`absolute left-0 ${tooltipPosition === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2'} w-[500px] max-w-[90vw] rounded-xl border p-4 z-50 animate-in fade-in zoom-in-95 duration-200`}
                        style={{ background: T.surface, borderColor: T.border, boxShadow: "0 8px 30px rgba(0,0,0,0.1)" }}
                        onMouseEnter={handleTooltipEnter}
                        onMouseLeave={handleTooltipLeave}
                      >
                        <div className="flex items-center justify-between mb-3 pb-2" style={{ borderBottom: `1px solid ${T.rule}` }}>
                          <span className="text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.accent }}>{ev.section}</span>
                          <span className="text-[9px] font-mono" style={{ color: T.muted }}>Match: {(ev.score * 100).toFixed(0)}%</span>
                        </div>
                        <div className="max-h-[300px] overflow-y-auto pr-2" style={{ scrollbarWidth: "thin" }}>
                          <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
                            {ev.text}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6 pl-0 lg:pl-6" style={{ borderLeft: `1px solid ${T.rule}` }}>
          <div className="space-y-2">
            <h4 className="text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.muted }}>Risk Profile</h4>
            <div className="flex items-center gap-3 p-3 rounded-xl border"
              style={{ background: riskStyle.bg, color: riskStyle.text, borderColor: riskStyle.border }}>
              <ShieldAlert size={18} />
              <div className="flex flex-col">
                <span className="text-xs font-bold uppercase">{safeData.risk_level} Risk</span>
                <span className="text-[10px] opacity-80" style={{ fontFamily: "system-ui, sans-serif" }}>Requires monitoring</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.muted }}>Key Catalysts</h4>
            <ul className="space-y-2">
              {safeData.key_catalysts.length > 0 ? safeData.key_catalysts.map((cat, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle size={13} className="mt-0.5 flex-shrink-0" style={{ color: T.green }} />
                  <span className="text-xs leading-snug" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>{cat}</span>
                </li>
              )) : <li className="text-xs italic" style={{ color: T.muted, fontFamily: "system-ui, sans-serif" }}>No specific catalysts cited.</li>}
            </ul>
          </div>
        </div>
      </div>

      {meta && (
        <div className="px-5 py-3 flex items-center justify-between animate-in fade-in duration-700"
          style={{ borderTop: `1px solid ${T.rule}`, background: T.bg + "80" }}>
          <div className="flex items-center gap-4 text-[9px] font-mono" style={{ color: T.muted }}>
            {meta.chunks_retrieved !== undefined && (
              <>
                <div className="w-px h-3" style={{ background: T.rule }}></div>
                <div className="flex items-center gap-1.5" title="Chunks Retrieved">
                  <FileText size={11} />
                  <span>{meta.chunks_retrieved} chunks</span>
                </div>
              </>
            )}
            <div className="w-px h-3" style={{ background: T.rule }}></div>
            <div className="flex items-center gap-1.5" title="Generation Time">
              <Clock size={11} />
              <span>{meta.duration_sec}s</span>
            </div>
            <div className="flex items-center gap-1.5" title="Inference Speed">
              <Zap size={11} />
              <span>{meta.tokens_sec} tok/s</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}