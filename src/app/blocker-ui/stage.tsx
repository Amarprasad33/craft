"use client";

import { Inter } from "next/font/google";
import { useEffect, useState } from "react";
import App, { type PopupProps } from "./popup/App";
import type { OpenTab } from "./popup/types";

// Hosts the copied Only Blocker popup with a mock store. Each scene seeds the
// store and the popup's UI state, so any state can be pulled up for capture.
// ?scene=<id>&theme=light|dark in the URL; press H to hide the controls.

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const SITES = ["youtube.com", "x.com", "reddit.com", "instagram.com"];

const s2 = (domain: string) =>
  `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;

const OPEN_TABS: OpenTab[] = [
  "news.ycombinator.com",
  "linkedin.com",
  "netflix.com",
  "github.com",
].map((host) => ({ host, favIconUrl: s2(host) }));

const MIN = 60 * 1000;

type Scene = {
  id: string;
  label: string;
  props: () => Omit<PopupProps, "openTabs">;
};

const base = {
  blocklist: SITES,
  isPaused: false,
  session: null,
  strict: null,
  justCompleted: null,
};

const runningSession = () => {
  const startedAt = Date.now() - 7 * MIN - 23 * 1000;
  return { startedAt, durationMinutes: 25, endsAt: startedAt + 25 * MIN };
};

const SCENES: Scene[] = [
  { id: "empty", label: "Empty", props: () => ({ seed: { ...base, blocklist: [] } }) },
  { id: "sites", label: "Sites", props: () => ({ seed: base }) },
  { id: "paused", label: "Paused", props: () => ({ seed: { ...base, isPaused: true } }) },
  { id: "menu", label: "Pill menu", props: () => ({ seed: base, initialPillMenuOpen: true }) },
  {
    id: "strict",
    label: "Strict",
    props: () => ({
      seed: { ...base, strict: { startedAt: Date.now(), until: Date.now() + 4 * 60 * MIN } },
    }),
  },
  { id: "session", label: "Session", props: () => ({ seed: { ...base, session: runningSession() } }) },
  {
    id: "stop",
    label: "Stop confirm",
    props: () => ({ seed: { ...base, session: runningSession() }, initialConfirmingStop: true }),
  },
  {
    id: "done",
    label: "Done",
    props: () => {
      const endsAt = Date.now() - 2 * MIN;
      return {
        seed: {
          ...base,
          justCompleted: { startedAt: endsAt - 30 * MIN, durationMinutes: 30, endsAt },
        },
      };
    },
  },
  { id: "schedules", label: "Schedules", props: () => ({ seed: base, initialTab: "schedules" }) },
];

type Theme = "dark" | "light";

export function BlockerStage() {
  const [sceneId, setSceneId] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>("dark");
  const [nonce, setNonce] = useState(0);
  const [controls, setControls] = useState(true);

  // Seeds use Date.now(), so the popup only renders after mount.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("scene");
    setSceneId(SCENES.some((s) => s.id === fromUrl) ? fromUrl : "sites");
    if (params.get("theme") === "light") setTheme("light");
  }, []);

  useEffect(() => {
    if (!sceneId) return;
    const params = new URLSearchParams({ scene: sceneId });
    if (theme === "light") params.set("theme", "light");
    window.history.replaceState(null, "", `?${params}`);
  }, [sceneId, theme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
      if (e.key === "h" || e.key === "H") setControls((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const scene = SCENES.find((s) => s.id === sceneId);

  const pick = (id: string) => {
    setSceneId(id);
    setNonce((n) => n + 1);
  };

  return (
    <div
      className={`${inter.variable} flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-16 transition-colors ${
        theme === "light" ? "bg-[#E9E9E7]" : "bg-[#050505]"
      }`}
    >
      <div
        className={`only-blocker overflow-hidden rounded-[10px] ${
          theme === "light"
            ? "shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_12px_40px_rgba(0,0,0,0.12)]"
            : "shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_12px_40px_rgba(0,0,0,0.6)]"
        }`}
        data-theme={theme}
      >
        {scene ? (
          <App key={`${scene.id}-${nonce}`} openTabs={OPEN_TABS} {...scene.props()} />
        ) : (
          <div className="h-[400px] w-[360px]" />
        )}
      </div>

      {controls && (
        <div className="fixed inset-x-0 top-4 flex justify-center px-4">
          <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-white/10 bg-[#141414]/90 p-1 text-[12px] backdrop-blur">
            {SCENES.map((s) => (
              <button
                key={s.id}
                onClick={() => pick(s.id)}
                className={`h-7 rounded-lg px-2.5 transition-colors ${
                  s.id === sceneId
                    ? "bg-white/10 text-white"
                    : "text-white/50 hover:text-white"
                }`}
              >
                {s.label}
              </button>
            ))}
            <span className="mx-1 h-4 w-px bg-white/10" />
            <button
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              className="h-7 rounded-lg px-2.5 text-white/50 transition-colors hover:text-white"
            >
              {theme === "dark" ? "Light" : "Dark"}
            </button>
            {/* Same look as the popup's Resume button; remounts the scene with a fresh seed. */}
            <button
              onClick={() => setNonce((n) => n + 1)}
              className="ml-1 h-7 shrink-0 rounded-[8px] border-0 bg-raised px-3 font-medium text-fg transition-all hover:brightness-110"
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
