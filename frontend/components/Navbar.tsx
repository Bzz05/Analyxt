import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

const T = {
  bg: "#f2efe8",
  surface: "#ffffff",
  border: "#e5e1d8",
  accent: "#3d3d3d",
  black: "#1c1c1c",
  muted: "#a0a0a0",
};

interface NavbarProps {
  currentView: string;
  setCurrentView: (view: "chat" | "architecture" | "about") => void;
}

export default function Navbar({ currentView, setCurrentView }: NavbarProps) {
  return (
    <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-4 duration-700">
      <div
        className="flex items-center gap-0.5 p-1 rounded-full border"
        style={{
          background: T.surface + "e8",
          borderColor: T.border,
          backdropFilter: "blur(12px)",
          boxShadow: "0 2px 16px rgba(0,0,0,0.06)",
        }}
      >
        {(["chat", "architecture", "about"] as const).map(view => {
          const active = currentView === view;
          return (
            <button
              key={view}
              onClick={() => setCurrentView(view)}
              className="px-4 py-1.5 text-[13px] font-medium rounded-full transition-all duration-200 capitalize tracking-wide"
              style={{
                background: active ? T.accent : "transparent",
                color: active ? "#fff" : T.muted,
                fontFamily: "system-ui, sans-serif",
              }}
              onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.color = T.black; }}
              onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.color = T.muted; }}
            >
              {view}
            </button>
          );
        })}
      </div>
    </div>
  );
}