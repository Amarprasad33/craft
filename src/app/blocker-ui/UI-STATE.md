# Only Blocker UI — state & changelog

Living record of the Only Blocker UI copy (toolbar popup, welcome page, block page) at `craft/src/app/blocker-ui`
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
| `welcome/App.tsx` | `entrypoints/welcome/App.tsx` | **adapted**: `handleAdd` no longer writes to chrome.storage or calls `window.close()` (a comment marks the spot). Everything else is verbatim. |
| `block/App.tsx` | `entrypoints/block/App.tsx` | **adapted**: takes `seed: BlockSeed` (`session`, `domain`, `tryCount`, `savedIntent`) instead of the chrome.storage/tabs effect. The intent save/clear only changes local state. "Edit blocklist" is a no-op (extension: `chrome.action.openPopup()`). Port JSX/copy changes; keep the extension's data loading. |
| `stage.tsx`, `page.tsx`, `browser-frame.tsx` | — | craft-only scaffolding (surface switch, scene switcher, theme toggle, reset, Chrome-like window). Never port. |
| — | `entrypoints/*/main.tsx`, `index.html`, `popup/useOpenTabs.ts`, `lib/fonts.ts` | not copied. Open tabs are seeded in `stage.tsx`. Tab titles/paths come from `index.html` (`PAGES` in `stage.tsx`). Fonts come from `next/font` (Inter as `--font-inter`; Geist Mono from the root layout). |

The welcome and block pages use `min-h-screen`. Inside the frame,
`only-blocker.css` remaps that to the frame's 1280×800 viewport (`.ob-viewport`,
`--ob-vh`) so the files stay verbatim. Craft-only; don't port.

---

## Current state (snapshot)

Matches baseline `f1d4b1e` exactly. No UI changes yet.

### Popup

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

### Welcome page (`welcome.html`, opens on install)
Full-page, `bg-ground`, fades in (250ms); the content block does `fade-up` (400ms).
- Header (absolute, `px-8 py-6`): Brand 24px with "Only Blocker" on the left. Right: 12px fg-2 "Pin it from the puzzle icon so it's one click away." (max-w 220, right-aligned).
- Centered column, max-w 720: 11px "WELCOME" (fg-3, tracking 0.18em) → 64/68px semibold h1 "Block the sites that / steal your time." (tracking -0.04em) → 18px fg-2 "No shame, just space."
- Form (max-w 560): 13px label "Start with the one that takes the most right now." Then a 46px input (placeholder "youtube.com", line border, accent on focus) and a 46px accent "Add" button, which becomes "Added" (60% opacity) on success. Error: "Try a full domain, like youtube.com".
- Footer (12px fg-3): "Everything stays on this device. No account, no tracking." on the left and "Takes ten seconds." on the right.

### Block page (`block.html`, shown on a blocked site)
Same shell and animations as the welcome page.
- Header: Brand 22px. On the right during a session: an accent pill with a dot, "Focus ends in MM : SS" (live).
- Column: 11px "BLOCKED · X.COM" → 64px h1 "What did you come / here to do?" → an underline input (18px, "Type it out...", accent bottom border on focus).
  - Saved intent shows as clickable text; clicking it moves the text back into the input to edit.
- Hint (12px fg-3), which changes with intent/session:
  - "Press Enter to save. We'll keep it until you clear it."
  - "Press Enter. We'll hold onto it until the session ends."
  - "Saved. Click to edit."
  - "Saved for this session. Click to edit."
- Footer: left, when tryCount > 0, a 28px mono ordinal ("1st") + 13px fg-2 "time you've tried x.com today."; right, 12px fg-3 "Edit blocklist".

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

### 2026-12-02: Welcome + block pages added to the stage
Port: no (craft-only)
Files: `welcome/App.tsx`, `block/App.tsx` (copies, adapted as in the file map), `browser-frame.tsx`, `stage.tsx`, `only-blocker.css` (`.ob-viewport` rule)
What: Copied the welcome and block pages from `f1d4b1e` with no visual changes. The bar now has a Popup / Welcome / Blocked page switch.
- Welcome scene: Welcome.
- Block scenes: First try (x.com, no session), In session (youtube.com, 3rd, countdown pill), Intent saved (reddit.com, 4th, session + saved intent).
- Pages render in a Chrome-like window: tab strip, omnibox `chrome-extension://<id>/welcome.html|block.html`, 1280×800 viewport (store screenshot size), scaled down to fit the screen.
Why: These surfaces are store screenshots too, and they're up for enhancement alongside the popup.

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
