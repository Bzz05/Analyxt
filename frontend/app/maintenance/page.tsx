"use client";

const T = {
  bg: "#f2efe8",
  surface: "#ffffff",
  border: "#e5e1d8",
  accent: "#3d3d3d",
  black: "#1c1c1c",
  muted: "#a0a0a0",
  rule: "#dddad2",
};

export default function MaintenancePage() {
  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center overflow-hidden"
      style={{ background: T.bg, fontFamily: "system-ui, sans-serif" }}>

      <div className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.03) 100%)",
        }} />

      <div className="absolute inset-0 opacity-[0.025] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
          backgroundSize: "128px 128px",
        }} />

      <div className="z-10 flex flex-col items-center text-center space-y-7 px-8 animate-in fade-in slide-in-from-bottom-6 duration-700">

        <h1 className="text-7xl md:text-8xl font-bold tracking-tight leading-none"
          style={{ color: T.black, fontFamily: "'Georgia', serif" }}>
          Analyxt<span style={{ color: T.muted }}>.</span>
        </h1>

        <div className="h-px w-10" style={{ background: T.rule }} />

        <div className="space-y-2">
          <p className="text-base font-medium" style={{ color: T.black }}>
            Enhancing the platform.
          </p>
          <p className="text-sm font-light leading-relaxed max-w-xs mx-auto" style={{ color: T.muted }}>
            We are upgrading our systems to serve you better.
            We'll be back shortly.
          </p>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 rounded-full border text-[10px] font-mono"
          style={{ background: T.surface, borderColor: T.border, color: T.muted }}>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: T.accent, animationDuration: "2s" }} />
          scheduled maintenance
        </div>
      </div>

      <div className="absolute bottom-7 animate-in fade-in duration-1000 delay-300">
        <p className="text-[10px] tracking-widest uppercase font-mono" style={{ color: T.rule }}>
          © {new Date().getFullYear()} Analyxt Inc.
        </p>
      </div>
    </div>
  );
}