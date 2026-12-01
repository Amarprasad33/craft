"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Logo } from "./lib/components";

// Chrome-like window around the full-page extension surfaces. The page renders
// at a fixed 1280×800 viewport (store screenshot size) and the whole window
// scales down to fit the screen.

export const VIEWPORT = { w: 1280, h: 800 } as const;
const CHROME_H = 82;
const EXTENSION_ID = "jcbbddknfpeaglbbmagagehggiikhhae";

type Theme = "dark" | "light";

const PALETTE = {
  dark: {
    frame: "#1A1A1A",
    toolbar: "#262626",
    omnibox: "#1A1A1A",
    text: "#E3E3E3",
    muted: "#9A9A9A",
    edge: "rgba(255,255,255,0.08)",
  },
  light: {
    frame: "#E3E3E3",
    toolbar: "#FFFFFF",
    omnibox: "#F1F1F1",
    text: "#1F1F1F",
    muted: "#6B6B6B",
    edge: "rgba(0,0,0,0.08)",
  },
};

export function BrowserFrame({
  theme,
  title,
  path,
  reserveTop,
  children,
}: {
  theme: Theme;
  title: string;
  path: string;
  reserveTop: number;
  children: ReactNode;
}) {
  const scale = useFitScale(reserveTop);
  const c = PALETTE[theme];
  const w = VIEWPORT.w;
  const h = VIEWPORT.h + CHROME_H;

  return (
    <div style={{ width: w * scale, height: h * scale }}>
      <div
        className="overflow-hidden rounded-[12px]"
        style={{
          width: w,
          height: h,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          boxShadow: `0 0 0 1px ${c.edge}, 0 24px 80px rgba(0,0,0,${theme === "dark" ? 0.6 : 0.18})`,
        }}
      >
        {/* Tab strip */}
        <div
          className="flex h-[40px] items-end gap-3 pl-4"
          style={{ background: c.frame }}
        >
          <div className="mb-[14px] flex gap-2">
            <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
            <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
            <span className="h-3 w-3 rounded-full bg-[#28C840]" />
          </div>
          <div
            className="ml-3 flex h-[32px] w-[240px] items-center gap-2 rounded-t-[10px] px-3 text-[12px]"
            style={{ background: c.toolbar, color: c.text }}
          >
            <Logo size={16} />
            <span className="truncate">{title}</span>
          </div>
        </div>

        {/* Toolbar */}
        <div
          className="flex h-[42px] items-center gap-3 px-3"
          style={{ background: c.toolbar, color: c.muted }}
        >
          <NavIcon d="M15 18l-6-6 6-6" />
          <NavIcon d="M9 18l6-6-6-6" />
          <NavIcon d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
          <div
            className="flex h-[30px] flex-1 items-center gap-2 rounded-full pl-1.5 pr-4 text-[13px]"
            style={{ background: c.omnibox }}
          >
            <span
              className="flex h-[22px] items-center gap-1.5 rounded-full px-2 text-[12px] font-medium"
              style={{ background: c.toolbar, color: c.text }}
            >
              <PuzzleIcon />
              Only Blocker
            </span>
            <span style={{ color: c.text }}>
              chrome-extension://{EXTENSION_ID}/{path}
            </span>
          </div>
          <PuzzleIcon />
          <Logo size={20} />
        </div>

        {/* Viewport */}
        <div
          className="only-blocker ob-viewport relative overflow-hidden"
          data-theme={theme}
          style={
            {
              width: VIEWPORT.w,
              height: VIEWPORT.h,
              "--ob-vh": `${VIEWPORT.h}px`,
            } as CSSProperties
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function useFitScale(reserveTop: number) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => {
      const aw = window.innerWidth - 32;
      const ah = window.innerHeight - reserveTop - 32;
      setScale(
        Math.min(1, aw / VIEWPORT.w, ah / (VIEWPORT.h + CHROME_H)),
      );
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [reserveTop]);
  return scale;
}

function NavIcon({ d }: { d: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

function PuzzleIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15.4 4.6a2 2 0 1 0-3.8 0H7a1 1 0 0 0-1 1v4.4a2 2 0 1 1 0 3.8V18a1 1 0 0 0 1 1h4.4a2 2 0 1 1 3.8 0H19a1 1 0 0 0 1-1v-4.2a2 2 0 1 0 0-3.8V5.6a1 1 0 0 0-1-1z" />
    </svg>
  );
}
