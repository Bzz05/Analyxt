import { Github, Linkedin } from "lucide-react";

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

const decisions = [
  {
    title: "Why self-hosted inference?",
    body: "Analyxt runs Qwen via vLLM on RunPod rather than delegating to a third-party API. This keeps the pipeline fully controllable — the system prompt, sampling parameters, and output schema are defined explicitly. It also made the tradeoffs around quantization and inference latency concrete rather than abstract.",
  },
  {
    title: "Why a cross-encoder for re-ranking?",
    body: "Cosine similarity retrieval is fast but coarse — it finds semantically adjacent text, not necessarily the most answer-relevant passage. A cross-encoder reads query and passage together, which produces a significantly more precise relevance signal. For financial analysis, a wrong passage is worse than no passage.",
  },
  {
    title: "Why small-to-big expansion?",
    body: "10-K filings are long and densely cross-referenced. A retrieved chunk often only makes sense in context. Expanding each candidate with its neighboring chunks before re-ranking gives the cross-encoder enough surrounding text to score accurately, without bloating the model's final context window.",
  },
  {
    title: "Why Qdrant with hard metadata filters?",
    body: "Vector similarity alone isn't sufficient when the question is about a specific company and fiscal year. Qdrant's payload filtering runs before ANN search, ensuring the model only ever sees text from the filing you asked about — not a semantically similar passage from a different company's document.",
  },
];

export default function AboutView() {
  return (
    <div className="h-full w-full overflow-hidden relative" style={{ background: T.bg }}>
      <div className="absolute top-0 left-0 right-0 h-20 z-40 pointer-events-none"
        style={{ background: `linear-gradient(to bottom, ${T.bg} 40%, transparent)` }} />

      <div className="h-full w-full overflow-y-auto" style={{ scrollbarWidth: "none" }}>
        <div className="w-full px-8 md:px-14 lg:px-20 pt-24 pb-16">

          <div className="pb-6 mb-8"
            style={{ borderBottom: `1px solid ${T.rule}` }}>
            <p className="text-[9px] tracking-[0.3em] uppercase font-mono mb-3" style={{ color: T.muted }}>
              About this project
            </p>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-none"
              style={{ color: T.black, fontFamily: "'Georgia', serif" }}>
              Analyxt<span style={{ color: T.muted }}>.</span>
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            <div className="space-y-3">
              <p className="text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.muted }}>The problem</p>
              <p className="text-sm leading-relaxed" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
                Annual reports are the most comprehensive public source of truth about a company — and one of
                the hardest documents to extract insight from. They run hundreds of pages, written in language
                that is precise in the legal sense without necessarily being clear in the analytical sense.
              </p>
              <p className="text-sm leading-relaxed" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
                Most AI tools that claim to analyze filings either hallucinate with confidence, summarize the
                executive overview without reading further, or rely on a general-purpose model with no grounding
                in the actual document. The core failure is treating generation as the hard problem —
                when <em style={{ color: T.ink }}>retrieval is where accuracy lives.</em>
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.muted }}>The approach</p>
              <p className="text-sm leading-relaxed" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
                Analyxt is built around a strict retrieval-first constraint: the model only ever sees text
                directly retrieved from the filing you asked about, re-ranked for precision, and verified
                relevant before generation is triggered. If the answer isn't in the document, the pipeline
                returns nothing rather than fabricating one.
              </p>
              <p className="text-sm leading-relaxed" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
                Every response is accompanied by the source passages it was derived from — so the output is
                verifiable, not just trustworthy-sounding. Structured output (sentiment, risk level,
                confidence, key catalysts) is validated server-side before it reaches the UI.
              </p>
            </div>
          </div>

          <div className="mb-10">
            <p className="text-[9px] font-bold uppercase tracking-widest font-mono mb-4" style={{ color: T.muted }}>
              Design decisions
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {decisions.map((d, i) => (
                <div key={i} className="rounded-xl border px-5 py-4 space-y-1.5 transition-all duration-200 hover:-translate-y-0.5"
                  style={{
                    background: T.surface,
                    borderColor: T.border,
                  }}>
                  <p className="text-xs font-semibold" style={{ color: T.ink, fontFamily: "system-ui, sans-serif" }}>
                    {d.title}
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
                    {d.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-6 space-y-2" style={{ borderTop: `1px solid ${T.rule}` }}>
            <p className="text-[9px] font-bold uppercase tracking-widest font-mono" style={{ color: T.muted }}>Built by</p>
            <div className="flex items-center gap-3">
              <p className="text-sm font-semibold" style={{ color: T.black, fontFamily: "system-ui, sans-serif" }}>Andreas Wijaya</p>
              {[
                { href: "https://github.com/Bzz05/Analyxt", icon: <Github size={14} /> },
                { href: "https://www.linkedin.com/in/andreaswijaya0253/", icon: <Linkedin size={14} /> },
              ].map((l, i) => (
                <a key={i} href={l.href} target="_blank"
                  className="w-7 h-7 rounded-lg border flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5"
                  style={{ background: T.surface, borderColor: T.border, color: T.gray }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = T.black; (e.currentTarget as HTMLElement).style.borderColor = T.accent; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = T.gray; (e.currentTarget as HTMLElement).style.borderColor = T.border; }}>
                  {l.icon}
                </a>
              ))}
            </div>
            <p className="text-xs leading-relaxed max-w-lg" style={{ color: T.gray, fontFamily: "system-ui, sans-serif" }}>
              CS student interested in applied ML and system design. Analyxt was built to go beyond
              tutorials — to understand RAG by building something with real constraints, real data,
              and real failure modes.
            </p>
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