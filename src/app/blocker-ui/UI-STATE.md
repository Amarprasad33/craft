# Only Blocker popup — UI state & changelog

Living record of the Only Blocker popup copy at `craft/src/app/blocker-ui`
(route `/blocker-ui`). Two readers:

1. **An agent iterating here in craft.** Read this first, then the code.
2. **An agent porting changes back to the extension**
   (`/Users/amarprasad/Desktop/code/experiments/only-blocker`). Apply every
   changelog entry marked `Port: yes` that is newer than the extension's last
   synced entry (see "Sync status").

**Rule for whoever edits the popup here:** every UI change gets a changelog
entry in the same commit, and the "Current state" section is updated to match.
The code is the source of truth for exact classes. This file records *what*
changed, *why*, and *where it goes in the extension*.

---

## Sync status

- Baseline: extension commit `f1d4b1e` ("favicon fix for blocked list"), copied 2026-12-02.
- Last changelog entry ported to the extension: **none yet** (nothing to port).

---

## File map (craft → extension)

Files under `popup/views/` and `lib/` are verbatim copies. The only change
is that `@/lib/...` imports were rewritten to relative paths. When porting,
turn those back into `@/lib/...`.

| craft (`src/app/blocker-ui/`) | extension | Notes |
|---|---|---|
| `popup/views/Header.tsx` | `entrypoints/popup/views/Header.tsx` | verbatim |
| `popup/views/SitesView.tsx` | `entrypoints/popup/views/SitesView.tsx` | verbatim |
| `popup/views/EmptyView.tsx` | `entrypoints/popup/views/EmptyView.tsx` | verbatim |
| `popup/views/OpenTabsChips.tsx` | `entrypoints/popup/views/OpenTabsChips.tsx` | verbatim |
| `popup/views/SessionViews.tsx` | `entrypoints/popup/views/SessionViews.tsx` | verbatim |
| `popup/types.ts` | `entrypoints/popup/types.ts` | verbatim |
| `lib/blocklist.ts` | `lib/blocklist.ts` | verbatim |
| `lib/components.tsx` | `lib/components.tsx` | verbatim |
| `popup/App.tsx` | `entrypoints/popup/App.tsx` | **adapted**: takes `seed`, `openTabs`, `initialTab`, `initialPillMenuOpen`, `initialConfirmingStop` as props instead of calling `useBlockerStore()` / `useOpenTabs()`. Port only the JSX/logic changes, not the props. |
| `popup/state.ts` | `entrypoints/popup/state.ts` | **replaced**: in-memory mock with the same `BlockerStore` shape. Never port it. Port action-rule changes (e.g. validation) by hand into the chrome.storage version. |
| `only-blocker.css` | `assets/tailwind.css` | **adapted**: same token values. Colors are registered in `@theme`. Radii, font and light theme are scoped to `.only-blocker` so craft's own pages aren't affected. Port token *values*; keep the extension's `:root` / `prefers-color-scheme` structure. |
| `stage.tsx`, `page.tsx` | — | craft-only scaffolding (scene switcher, theme toggle, reset). Never port. |
| — | `entrypoints/popup/useOpenTabs.ts`, `main.tsx`, `lib/fonts.ts` | not copied. Open tabs are seeded in `stage.tsx`. Fonts come from `next/font` (Inter as `--font-inter`; Geist Mono from the root layout). |

---

## Current state (snapshot)

Matches baseline `f1d4b1e` exactly. No popup UI changes yet.

**Frame:** `<main>` is 360px wide, `bg-ground text-fg font-sans`. Dark by
default; the light theme comes from `data-theme="light"` on the `.only-blocker` wrapper.

**Tokens** (dark / light):
- ground `#0A0A0A` / `#FFFFFF`, surface `#141414` / `#F5F5F5`, raised `#1C1C1C` / `#EDEDED`, line `#232323` / `#E6E6E6`
- fg `#FAFAFA` / `#0A0A0A`, fg-2 `#A3A3A3` / `#525252`, fg-3 `#737373` / `#8A8A8A`, fg-disabled `#454545` / `#C7C7C7`
- accent `#A3B8FF` / `#2F4FCC`, on-accent `#0A0A0A` / `#FFFFFF`, paused `#A3A3A3` / `#6B6B6B`, strict `#F2555A` / `#C62828`, done `#4FBF7F` / `#1F8A50`, error `#F27272` (both)
- radii xs 4 / sm 6 / md 8 / lg 12 / pill 9999; ease `cubic-bezier(0.22, 0.61, 0.36, 1)`
- fonts: Inter 400/500/600 (sans, `cv11` + `ss01`), Geist Mono (timer, duration presets, count)

**Views** (App picks the first that applies):
1. Schedules tab: "coming next" placeholder (clock icon, two lines of copy).
2. Session running (`SessionView`): "FOCUS · N MIN" label, 56px mono `MM : SS` countdown, "Blocking until h:mmam", 2px accent progress bar. Footer: avatar row + "N sites blocked" + "Pause is off", then a text "Stop session" button.
   - Stop confirm: "Stop now? **N minutes** were still yours." plus [Keep going (accent)] [Stop session (raised)].
3. Session done (`SessionDoneView`): green dot + "SESSION DONE · time", 30px "N minutes back.", [Another N (accent)] [Done (raised)].
4. Empty (`EmptyView`): 20px "Add the site that / steals your time.", an input with an accent border and an Add button, "From your open tabs" chips, and the footer "Focus sessions unlock after your first site."
5. Sites (`SitesView`), top to bottom: Paused banner (if paused) → Focus row (25/50/90 mono presets + "Start focus", "until h:mm") → Add site form → "From open tabs" chips → Blocked list (favicon + domain; × on hover, lock when strict) → strict footer note (if strict).

**Header:** Logo (22px) · Sites / Schedules tabs · status pill on the right.
- Pill variants: Blocking (outline + dot), Paused, In session (accent), Strict until X (strict red).
- Pill menu: Pause blocking / Strict for 1 hour / 4 hours / until midnight.

**Copy voice:** calm, plain, short. No emoji, no productivity clichés.

---

## Changelog

Newest first. Format:

```
### YYYY-MM-DD — short title
Port: yes | no (craft-only)
Files: craft paths → extension paths
What: the visible change (before → after, with exact values/copy)
Why: one line
```

### 2026-12-02: Stage reset button
Port: no (craft-only)
Files: `stage.tsx`
What: Added a Reset button to the stage bar (styled like the popup's Resume button). It remounts the current scene with a fresh seed.
Why: Lets you get back to a clean state after interacting with the popup.

### 2026-12-02: Initial copy into craft
Port: no (craft-only)
Files: everything under `src/app/blocker-ui/`; `src/app/globals.css` (+1 `@import` line)
What: Copied the popup from extension commit `f1d4b1e`. Replaced chrome.storage/chrome.tabs with a seeded mock. Added a scene switcher (9 states: empty, sites, paused, menu, strict, session, stop, done, schedules), a light/dark toggle, `?scene=&theme=` URL params, and H to hide the bar.
Why: Lets the popup be iterated on, captured and animated outside the extension.
