import { useState, useRef, useEffect } from "react";
import { FileText, Database, Search, Layers, Cpu, Terminal, GitBranch, Code2, CheckCircle2, Lock, ShieldAlert } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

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
  red: "#b83232",
  green: "#2d6e4e",
};

const steps = [
  {
    id: "01", title: "Ingestion", icon: FileText, short: "SEC Parsing",
    desc: "10-K filings are fetched via sec-edgar-downloader. BeautifulSoup strips scripts and boilerplate from the raw HTML. Custom regex then extracts Item 1, 1A, and 7 — with logic to skip Table of Contents matches and isolate actual body content.",
    stack: ["sec-edgar-downloader", "BeautifulSoup", "Regex"],
  },
  {
    id: "02", title: "Indexing", icon: Database, short: "Vector Store",
    desc: "Extracted sections are chunked and embedded via all-MiniLM-L6-v2 (384 dimensions). Each vector is stored in Qdrant with a metadata payload — ticker, fiscal year, section, and neighbor chunk IDs — enabling strict pre-filtering and small-to-big expansion at query time.",
    stack: ["Qdrant", "all-MiniLM-L6-v2", "Sentence-Transformers"],
  },
  {
    id: "03", title: "Retrieval", icon: Search, short: "ANN + Expansion",
    desc: "The query is embedded and matched against Qdrant with a hard metadata filter (ticker + year) applied before cosine similarity ranking. The top 15 candidates are fetched, then each is stitched with its prev/next neighbors — widening the context window for the re-ranker without flooding the model.",
    stack: ["Qdrant Filter", "HuggingFace Inference API", "Small-to-Big"],
  },
  {
    id: "04", title: "Re-ranking", icon: Layers, short: "Cross-Encoder",
    desc: "The expanded pool is passed to a cross-encoder (ms-marco-MiniLM-L-6-v2). Unlike the bi-encoder used for retrieval, it reads query and passage jointly — producing a much more precise relevance score. Scores are min-max normalized; the top 3 chunks are selected for generation.",
    stack: ["CrossEncoder", "ms-marco-MiniLM-L-6-v2", "Min-Max Normalization"],
  },
  {
    id: "05", title: "Generation", icon: Cpu, short: "Qwen · RunPod",
    desc: "Top 3 re-ranked chunks are injected into Qwen's system prompt via a structured RAG template. The model runs on RunPod via vLLM and returns a validated JSON response — sentiment, risk level, confidence, key catalysts, analysis. If confidence is 0.0, evidence is suppressed before returning to the frontend.",
    stack: ["Qwen (AWQ 4-bit)", "vLLM", "RunPod runsync", "Pydantic"],
  },
];

const roadmap = [
  { label: "Structured 10-K RAG", badge: "Live", live: true, locked: false, desc: "Full pipeline running in production — ingestion, indexing, retrieval, re-ranking, and generation." },
  { label: "Unstructured Document Input", badge: "Q3 '26", live: false, locked: false, desc: "OCR and layout-aware parsing for user-uploaded PDFs: earnings transcripts, 10-Qs, and other filings." },
  { label: "Live Market Data Retrieval", badge: "Future", live: false, locked: true, desc: "Search API integration for real-time news and macro indicators beyond static filing data." },
];

function PipelineCard({ step }: { step: typeof steps[0] }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, w: 0 });
  const ref = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timer = useRef<NodeJS.Timeout | null>(null);

  const close = () => { setOpen(false); };
  const show = () => {
    if (timer.current) clearTimeout(timer.current);
    if (ref.current) {
      const r = ref.current.getBoundingClientRect();
      setPos({ top: r.bottom + 6, left: r.left, w: r.width });
    }
    setOpen(true);
  };
  const hide = (ms = 30) => { timer.current = setTimeout(close, ms); };
  const cancel = () => { if (timer.current) clearTimeout(timer.current); };

  useEffect(() => {
    if (!open) return;
    const scrollEl = ref.current?.closest("[data-scroll-area]");
    if (!scrollEl) return;
    const onScroll = () => close();
    scrollEl.addEventListener("scroll", onScroll, { passive: true });
    return () => scrollEl.removeEventListener("scroll", onScroll);
  }, [open]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <>
      <div ref={ref}
        className="flex-1 min-w-0 rounded-xl border p-4 cursor-default select-none transition-all duration-200"
        style={{
          background: T.surface,
          borderColor: open ? T.accent : T.border,
          boxShadow: open ? "0 2px 14px rgba(0,0,0,0.07)" : "none",
        }}
        onMouseEnter={show}
        onMouseLeave={() => hide()}>
        <div className="flex items-center justify-between mb-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200"
            style={{ background: open ? T.accent : T.bg, color: open ? "#fff" : T.muted }}>
            <step.icon size={15} />
          </div>
          <span className="text-[9px] font-mono font-bold" style={{ color: T.muted }}>{step.id}</span>
        </div>
        <p className="text-xs font-bold mb-0.5" style={{ color: T.ink, fontFamily: "system-ui, sans-serif" }}>{step.title}</p>
        <p className="text-[9px] font-mono uppercase tracking-wider" style={{ color: T.muted }}>{step.short}</p>
      </div>

      {open && (
        <div
          ref={tooltipRef}
          className="fixed z-[9999] rounded-xl border p-4 shadow-xl animate-in fade-in zoom-in-95 duration-150 origin-top-left"
          style={{
            top: pos.top, left: pos.left, width: Math.max(pos.w, 260), maxWidth: 300,
            background: T.surface, borderColor: T.border
          }}
          onMouseEnter={cancel}
          onMouseLeave={() => hide(30)}>
          <div className="flex items-center gap-1.5 mb-2.5 pb-2.5" style={{ borderBottom: `1px solid ${T.rule}` }}>
            <Code2 size={10} style={{ color: T.muted }} />
            <span className="text-[9px] font-mono font-bold uppercase tracking-wider" style={{ color: T.muted }}>Detail</span>
          </div>
          <p className="text-xs leading-relaxed mb-3" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>{step.desc}</p>
          <div className="flex flex-wrap gap-1.5">
            {step.stack.map(t => (
              <span key={t} className="px-2 py-0.5 rounded border text-[9px] font-mono"
                style={{ background: T.bg, borderColor: T.border, color: T.gray }}>{t}</span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default function ArchitectureView() {
  return (
    <div className="h-full w-full overflow-hidden relative" style={{ background: T.bg }}>
      <div className="absolute top-0 left-0 right-0 h-20 z-40 pointer-events-none"
        style={{ background: `linear-gradient(to bottom, ${T.bg} 40%, transparent)` }} />

      <div data-scroll-area className="h-full w-full overflow-y-auto" style={{ scrollbarWidth: "none" }}>
        <div className="w-full px-8 md:px-14 lg:px-20 pt-24 pb-16">

          <div className="pb-6 mb-8" style={{ borderBottom: `1px solid ${T.rule}` }}>
            <p className="text-[9px] tracking-[0.3em] uppercase font-mono mb-3" style={{ color: T.muted }}>
              System Architecture
            </p>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight"
              style={{ color: T.black, fontFamily: "'Georgia', serif" }}>
              How it works<span style={{ color: T.muted }}>.</span>
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-10">

            <div className="space-y-5">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-widest font-mono mb-3" style={{ color: T.muted }}>
                  Five-stage pipeline · hover each to expand
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {steps.slice(0, 3).map(s => <PipelineCard key={s.id} step={s} />)}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {steps.slice(3).map(s => <PipelineCard key={s.id} step={s} />)}
                </div>
              </div>

              <div className="pt-5" style={{ borderTop: `1px solid ${T.rule}` }}>
                <p className="text-[9px] font-bold uppercase tracking-widest font-mono mb-3" style={{ color: T.muted }}>
                  System overview
                </p>
                <div className="space-y-2">
                  {[
                    { label: "Backend", value: "FastAPI · Koyeb", sub: "Async orchestration layer" },
                    { label: "Vector store", value: "Qdrant", sub: "Hard metadata pre-filtering" },
                    { label: "Embedding", value: "all-MiniLM-L6-v2", sub: "384-dim · HF Inference API" },
                    { label: "Re-ranking", value: "ms-marco-MiniLM-L6", sub: "Cross-encoder · RunPod" },
                    { label: "Generation", value: "Qwen (AWQ 4-bit)", sub: "vLLM · RunPod runsync" },
                    { label: "Frontend", value: "Next.js 14", sub: "App Router · Tailwind CSS" },
                  ].map((s, i) => (
                    <div key={i} className="flex items-center justify-between py-2"
                      style={{ borderBottom: i < 5 ? `1px solid ${T.rule}` : "none" }}>
                      <span className="text-[9px] uppercase tracking-wider font-mono" style={{ color: T.muted }}>{s.label}</span>
                      <div className="text-right">
                        <p className="text-xs font-semibold" style={{ color: T.ink, fontFamily: "system-ui, sans-serif" }}>{s.value}</p>
                        <p className="text-[9px] font-mono" style={{ color: T.muted }}>{s.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-5">

              <div className="rounded-xl border p-4 flex gap-3 items-start"
                style={{ background: T.surface, borderColor: T.border }}>
                <div className="p-2 rounded-lg border shrink-0" style={{ background: T.bg, borderColor: T.border }}>
                  <Terminal size={13} style={{ color: T.muted }} />
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-widest font-mono mb-1" style={{ color: T.muted }}>Orchestration · FastAPI on Koyeb</p>
                  <p className="text-xs leading-relaxed" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
                    FastAPI handles all coordination — embedding queries via HuggingFace Inference API,
                    querying Qdrant, performing small-to-big expansion, and forwarding the expanded pool
                    to RunPod. Evidence is suppressed from the frontend if the model's confidence score
                    is 0.0, keeping refusals clean.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border p-4 flex gap-3 items-start"
                style={{ background: T.surface, borderColor: T.border }}>
                <div className="p-2 rounded-lg border shrink-0"
                  style={{ background: T.red + "0d", borderColor: T.red + "30" }}>
                  <ShieldAlert size={13} style={{ color: T.red }} />
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-widest font-mono mb-1" style={{ color: T.red }}>
                    Hallucination prevention
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
                    Qwen's system prompt is explicitly constrained to retrieved passages only.
                    If Qdrant returns no results, the pipeline short-circuits before generation is
                    ever triggered. The cross-encoder ensures only the most precisely relevant text
                    — not just semantically adjacent — ends up in the context window.
                  </p>
                </div>
              </div>

              <div className="pt-5" style={{ borderTop: `1px solid ${T.rule}` }}>
                <div className="flex items-center gap-2 mb-4">
                  <GitBranch size={12} style={{ color: T.muted }} />
                  <p className="text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.muted }}>Roadmap</p>
                </div>
                <div className="space-y-5">
                  {roadmap.map((item, i) => (
                    <div key={i} className="flex gap-3"
                      style={{ opacity: item.live ? 1 : item.locked ? 0.35 : 0.55 }}>
                      <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5">
                        <div className="w-4 h-4 rounded-full border-2 flex items-center justify-center"
                          style={{
                            background: item.live ? T.accent : T.bg,
                            borderColor: item.locked ? T.muted : item.live ? T.accent : T.gray,
                            borderStyle: item.locked ? "dashed" : "solid",
                          }}>
                          {item.live && <CheckCircle2 size={8} color="#fff" />}
                          {item.locked && <Lock size={7} style={{ color: T.muted }} />}
                        </div>
                        {i < roadmap.length - 1 && (
                          <div className="w-px flex-1" style={{ background: T.rule, minHeight: "16px" }} />
                        )}
                      </div>
                      <div className="pb-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <p className="text-xs font-bold" style={{ color: T.ink, fontFamily: "system-ui, sans-serif" }}>
                            {item.label}
                          </p>
                          <span className="inline-flex items-center gap-1 text-[8px] font-bold font-mono px-1.5 py-0.5 rounded border"
                            style={{
                              background: item.live ? T.accent : T.bg,
                              color: item.live ? "#fff" : T.muted,
                              borderColor: item.live ? T.accent : T.rule,
                            }}>
                            {item.live && (
                              <span className="relative flex h-1.5 w-1.5">
                                <span className="animate-ping absolute h-full w-full rounded-full opacity-50 bg-white" />
                                <span className="relative h-1.5 w-1.5 rounded-full bg-white" />
                              </span>
                            )}
                            {item.badge}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center mt-10 pt-5" style={{ borderTop: `1px solid ${T.rule}` }}>
            <p className="text-[10px] font-mono" style={{ color: T.muted }}>© 2025 Analyxt · Andreas Wijaya</p>
            <p className="text-[10px] font-mono" style={{ color: T.muted }}>MIT License · Build 8f92a1</p>
          </div>
        </div>
      </div>
    </div>
  );
}