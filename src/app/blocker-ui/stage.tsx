"use client";

import { Inter } from "next/font/google";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import PopupApp from "./popup/App";
import WelcomeApp from "./welcome/App";
import BlockApp from "./block/App";
import { BrowserFrame } from "./browser-frame";
import { Logo, PuzzleIcon } from "./lib/components";
import type { Badge } from "./lib/badge";
import type { OpenTab } from "./popup/types";

// Hosts copies of the Only Blocker surfaces with seeded data: the toolbar
// popup, plus the welcome and block pages inside a browser frame. Each scene
// seeds one surface, so any state can be pulled up for capture.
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

type Surface = "popup" | "welcome" | "block";

const SURFACES: { id: Surface; label: string }[] = [
  { id: "popup", label: "Popup" },
  { id: "welcome", label: "Welcome" },
  { id: "block", label: "Blocked page" },
];

// Browser tab title + path, from each entrypoint's index.html.
const PAGES = {
  welcome: { title: "Welcome · Only Blocker", path: "welcome.html" },
  block: { title: "Blocked · Only Blocker", path: "block.html" },
};

// `tryDomain` is set when the welcome page's "Try it" jumps to the block page.
// `onBadge` receives the popup's toolbar badge for the mock toolbar.
// `dither` turns on the block page's dither field experiment.
type SceneCtx = {
  tryDomain: string | null;
  onTry: (domain: string) => void;
  onBadge: (badge: Badge | null) => void;
  dither: boolean;
};

type Scene = {
  id: string;
  label: string;
  surface: Surface;
  render: (ctx: SceneCtx) => ReactNode;
};

const base = {
  blocklist: SITES,
  pausedUntil: null,
  session: null,
  strict: null,
  justCompleted: null,
  lastDuration: 25,
  visitsToday: { "x.com": 3, "reddit.com": 1 },
};

const LONG_LIST = [
  "youtube.com",
  "x.com",
  "reddit.com",
  "instagram.com",
  "news.ycombinator.com",
  "linkedin.com",
  "twitch.tv",
  "primevideo.com",
  "espn.com",
  "a-very-long-subdomain.example-news-site.co.uk",
];

const runningSession = () => {
  const startedAt = Date.now() - 7 * MIN - 23 * 1000;
  return { startedAt, durationMinutes: 25, endsAt: startedAt + 25 * MIN };
};

// Session that ended 2 minutes ago, matching the v0.2 recap design.
const doneSeed = () => {
  const endsAt = Date.now() - 2 * MIN;
  return {
    ...base,
    justCompleted: {
      startedAt: endsAt - 25 * MIN,
      durationMinutes: 25,
      endsAt,
      intent: "Reply to the design review thread",
      blockedBySite: { "x.com": 2, "youtube.com": 1 },
    },
    focusedTodayMinutes: 75,
  };
};

const popup = (
  id: string,
  label: string,
  props: () => Omit<ComponentProps<typeof PopupApp>, "openTabs" | "onBadge">,
): Scene => ({
  id,
  label,
  surface: "popup",
  render: (ctx) => <PopupApp openTabs={OPEN_TABS} onBadge={ctx.onBadge} {...props()} />,
});

const block = (
  id: string,
  label: string,
  seed: (ctx: SceneCtx) => ComponentProps<typeof BlockApp>["seed"],
): Scene => ({
  id,
  label,
  surface: "block",
  render: (ctx) => <BlockApp seed={seed(ctx)} dither={ctx.dither} />,
});

const welcome = (id: string, label: string, initialAdded: string | null): Scene => ({
  id,
  label,
  surface: "welcome",
  render: (ctx) => (
    <WelcomeApp openTabs={OPEN_TABS} initialAdded={initialAdded} onTry={ctx.onTry} />
  ),
});

const SCENES: Scene[] = [
  popup("empty", "Empty", () => ({ seed: { ...base, blocklist: [], visitsToday: {} } })),
  popup("sites", "Sites", () => ({ seed: base })),
  popup("long", "Long list", () => ({
    seed: { ...base, blocklist: LONG_LIST, visitsToday: { "x.com": 3, "reddit.com": 1, "twitch.tv": 2 } },
  })),
  popup("paused", "Paused", () => ({
    seed: { ...base, pausedUntil: Date.now() + 12 * MIN + 40 * 1000 },
  })),
  popup("menu", "Menu", () => ({ seed: base, initialMenu: "open" })),
  popup("strict-confirm", "Strict confirm", () => ({ seed: base, initialMenu: "confirm-strict" })),
  popup("strict", "Strict", () => ({
    seed: { ...base, strict: { startedAt: Date.now(), until: Date.now() + 4 * 60 * MIN } },
  })),
  popup("session", "Session", () => ({
    seed: { ...base, session: runningSession(), intent: "Reply to the design review thread" },
  })),
  popup("stop", "Stop confirm", () => ({
    seed: { ...base, session: runningSession() },
    initialConfirmingStop: true,
  })),
  popup("done", "Done", () => ({ seed: doneSeed() })),
  popup("break", "Break", () => ({
    seed: { ...doneSeed(), breakUntil: Date.now() + 4 * MIN + 32 * 1000 },
  })),

  welcome("welcome", "Step 1", null),
  welcome("welcome-added", "Step 2", "youtube.com"),

  block("blocked", "First visit", (ctx) => ({
    session: null,
    strict: null,
    domain: ctx.tryDomain ?? "x.com",
    tryCount: 1,
    savedIntent: null,
  })),
  block("blocked-session", "In session", () => ({
    session: runningSession(),
    strict: null,
    domain: "youtube.com",
    tryCount: 3,
    savedIntent: null,
  })),
  block("blocked-intent", "Intent saved", () => ({
    session: runningSession(),
    strict: null,
    domain: "reddit.com",
    tryCount: 4,
    savedIntent: "Reply to the design review thread",
  })),
  block("blocked-strict", "Strict", () => ({
    session: null,
    strict: { startedAt: Date.now(), until: Date.now() + 3 * 60 * MIN },
    domain: "instagram.com",
    tryCount: 2,
    savedIntent: null,
  })),
];

type Theme = "dark" | "light";

// Space kept clear above the browser frame for the controls bar.
const BAR_SPACE = 72;

export function BlockerStage() {
  const [sceneId, setSceneId] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>("dark");
  const [nonce, setNonce] = useState(0);
  const [controls, setControls] = useState(true);
  const [tryDomain, setTryDomain] = useState<string | null>(null);
  const [badge, setBadge] = useState<Badge | null>(null);
  const [dither, setDither] = useState(true);

  // Seeds use Date.now(), so surfaces only render after mount.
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
  const surface = scene?.surface ?? "popup";

  const pick = (id: string, fromTry: string | null = null) => {
    setSceneId(id);
    setTryDomain(fromTry);
    setNonce((n) => n + 1);
  };

  const ctx: SceneCtx = {
    tryDomain,
    onTry: (domain) => pick("blocked", domain),
    onBadge: setBadge,
    dither,
  };

  const content = scene ? (
    <div key={`${scene.id}-${nonce}`} className="contents">
      {scene.render(ctx)}
    </div>
  ) : null;

  return (
    <div
      className={`${inter.variable} flex min-h-dvh flex-col items-center justify-center gap-8 px-4 transition-colors ${
        theme === "light" ? "bg-[#E9E9E7]" : "bg-[#050505]"
      }`}
      style={{ paddingTop: controls ? BAR_SPACE : 16, paddingBottom: 16 }}
    >
      {surface === "popup" ? (
        <div className="flex flex-col items-end gap-1.5">
          <ToolbarStrip theme={theme} badge={badge} />
          <div
            className={`only-blocker overflow-hidden rounded-[10px] ${
              theme === "light"
                ? "shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_12px_40px_rgba(0,0,0,0.12)]"
                : "shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_12px_40px_rgba(0,0,0,0.6)]"
            }`}
            data-theme={theme}
          >
            {content ?? <div className="h-[440px] w-[360px]" />}
          </div>
        </div>
      ) : (
        <BrowserFrame
          theme={theme}
          title={PAGES[surface].title}
          path={PAGES[surface].path}
          reserveTop={controls ? BAR_SPACE : 16}
        >
          {content}
        </BrowserFrame>
      )}

      {controls && (
        <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
          <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-white/10 bg-[#141414]/90 p-1 text-[12px] backdrop-blur">
            {/* Surface switch */}
            <div className="flex gap-0.5 rounded-lg bg-white/5 p-0.5">
              {SURFACES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => pick(SCENES.find((x) => x.surface === s.id)!.id)}
                  className={`h-6 rounded-md px-2.5 transition-colors ${
                    s.id === surface
                      ? "bg-white/15 text-white"
                      : "text-white/50 hover:text-white"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <span className="mx-1 h-4 w-px bg-white/10" />
            {SCENES.filter((s) => s.surface === surface).map((s) => (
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
            {surface === "block" && (
              <button
                onClick={() => setDither((d) => !d)}
                className={`h-7 rounded-lg px-2.5 transition-colors ${
                  dither ? "bg-white/10 text-white" : "text-white/50 hover:text-white"
                }`}
              >
                Dither {dither ? "on" : "off"}
              </button>
            )}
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

// The end of Chrome's toolbar: extensions button + Only Blocker's icon with
// its badge (from badgeFor, the same function the background worker uses).
function ToolbarStrip({ theme, badge }: { theme: Theme; badge: Badge | null }) {
  const dark = theme === "dark";
  return (
    <div
      className="flex h-9 w-[360px] items-center justify-end gap-3 rounded-[10px] px-3"
      style={{
        background: dark ? "#262626" : "#FFFFFF",
        color: dark ? "#9A9A9A" : "#6B6B6B",
        boxShadow: dark ? "0 0 0 1px rgba(255,255,255,0.06)" : "0 0 0 1px rgba(0,0,0,0.08)",
      }}
    >
      <PuzzleIcon size={16} />
      <span className="relative inline-flex h-7 w-7 items-center justify-center rounded-full" style={{ background: dark ? "#333" : "#EDEDED" }}>
        <Logo size={18} />
        {badge && (
          <span
            className="absolute -bottom-0.5 -right-1.5 min-w-4 rounded-[3px] px-[3px] text-center text-[9px] font-semibold leading-[13px]"
            style={{ background: badge.background, color: badge.color }}
          >
            {badge.text}
          </span>
        )}
      </span>
    </div>
  );
}
