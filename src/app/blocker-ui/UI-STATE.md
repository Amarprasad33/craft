# Only Blocker UI — state & changelog

Living record of the Only Blocker UI copy (toolbar popup, welcome page, block
page) at `craft/src/app/blocker-ui` (route `/blocker-ui`). Two readers:

1. **An agent iterating here in craft.** Read this first, then the code.
2. **An agent porting changes back to the extension**
   (`/Users/amarprasad/Desktop/code/experiments/only-blocker`). Apply every
   changelog entry marked `Port: yes` with a number higher than "Last ported"
   in Sync status, oldest first. Then update Sync status.

**Rule for whoever edits the UI here:** every change gets a numbered
changelog entry in the same commit, and "Current state" is updated to match.
The code is the source of truth for exact classes. This file records *what*
changed, *why*, and *what the extension needs beyond copying files*.

---

## Sync status

- Baseline: extension commit `f1d4b1e` ("favicon fix for blocked list"), copied 2026-12-02.
- **#04–#19: ported into the extension working tree, NOT committed.** Checked 2026-12-07:
  - All 11 extension files match the craft copies, apart from the planned `chrome.*` adaptations.
  - `npm run compile` passes.
  - Extension `HEAD` is still `71c997f font changes` (one ahead of `origin/main`). The port sits uncommitted in the working tree.
  - **Porting agent: run `git status` in the extension first. If those 11 files are still modified, commit them as "Port UI-STATE #04–#19" before starting #22.**
- Last ported entry: **#19** (in the working tree, uncommitted).
- **Design canvas** (https://claude.ai/artifact/QBcteUZ3HB6LoCV1ygUYiR, "Only Blocker v1", Screens page): synced to craft at **#48** on 2026-12-08 (canvas version 60).
  - 59 "v0.3 · …" boards, all drawn by `design-sync/` (#48):
    - 19 popup states, in Dark and Light.
    - Welcome and block page, 9 states each, in Dark and Light.
    - The toolbar badge sheet.
    - Design system v0.3, Dark and Light.
  - The v0.1 and v0.2 boards are untouched.
  - After a UI change, re-run `design-sync` and publish what it lists (see `design-sync/README.md`); until then the canvas is stale.
  - **Stale since #50:** `design-sync` has been re-run, and 16 boards are redrawn locally and listed in `out/to-publish.json`, but not published. These are the 7 welcome/block boards that have a field, in Dark and Light, plus both DS sheets.
- Pending `Port: yes` entries: **#22 to #47, then #50** (the popup critique round, the v0.2 colours, the session field and Done recap, the preset centring fix, then the borderless page fields). Start with the port checklist below.

---

## File map (craft → extension)

"Copy wholesale" means the craft file can replace the extension file as-is.
The only edit is turning relative `../lib/...` / `../../lib/...` imports back
into `@/lib/...`.

| craft (`src/app/blocker-ui/`) | extension | How to port |
|---|---|---|
| `popup/views/Header.tsx` | `entrypoints/popup/views/Header.tsx` | copy wholesale (rewritten in #25, #29, #39) |
| `popup/views/SitesView.tsx` | `entrypoints/popup/views/SitesView.tsx` | copy wholesale (rewritten in #24, #31–#34) |
| `popup/views/EmptyView.tsx` | `entrypoints/popup/views/EmptyView.tsx` | copy wholesale (#38) |
| `popup/views/OpenTabsChips.tsx` | `entrypoints/popup/views/OpenTabsChips.tsx` | copy wholesale (#31, #41) |
| `popup/views/SessionViews.tsx` | `entrypoints/popup/views/SessionViews.tsx` | copy wholesale (#35–#37) |
| `popup/types.ts` | `entrypoints/popup/types.ts` | **don't copy.** The extension's file re-exports `OpenTab` from `@/lib/useOpenTabs`; keep that and just delete the `Tab` type line (#29). |
| `lib/blocklist.ts` | `lib/blocklist.ts` | copy wholesale (new keys, types, helpers, presets, alarm names: #23, #25, #34, #35, #37) |
| `lib/components.tsx` | `lib/components.tsx` | copy wholesale (local favicons, `className` props, `ChevronDownIcon`, `PlusIcon`: #22, #29, #35) |
| `lib/badge.ts` | `lib/badge.ts` (new) | copy wholesale; the background worker calls `badgeFor` (#28) |
| `popup/App.tsx` | `entrypoints/popup/App.tsx` | **adapted**: craft-only props `seed`, `openTabs`, `initialMenu`, `initialConfirmingStop`, `onBadge`. Port everything else (view logic, frame classes, crossfade, menu wiring, Done expiry, duration memory); keep `useBlockerStore()` and `useOpenTabs()` calls instead of the props, and drop the `onBadge` effect (the background sets the badge). |
| `popup/state.ts` | `entrypoints/popup/state.ts` | **replaced** by an in-memory mock. Its `BlockerStore` type is the contract; implement it with chrome.storage (checklist item 5). Never copy the file. |
| `welcome/App.tsx` | `entrypoints/welcome/App.tsx` | **adapted** (craft-only props `openTabs`, `initialAdded`, `onTry`; `// Extension:` comments). No changes this round. |
| `block/App.tsx` | `entrypoints/block/App.tsx` | **adapted** (`seed: BlockSeed` instead of chrome loading; `// Extension:` comments). This round: pill classes and footer copy only (#40). |
| `only-blocker.css` | `assets/tailwind.css` | **adapted**: same token values. Colors are registered in `@theme`; radii, font and light theme are scoped to `.only-blocker` so craft's own pages aren't affected. Port token *values* and keyframes; keep the extension's `:root` / `prefers-color-scheme` structure. |
| `stage.tsx`, `page.tsx`, `browser-frame.tsx` | — | craft-only scaffolding. Never port. |
| `design-sync/` | — | craft-only tool that draws this UI onto the design canvas (#48). Never port. |
| `block/DitherField.tsx`, `block/ditherShader.ts` | — | **experiment** (#49): the block page dither field. Don't port until Amar approves it. |
| — | `entrypoints/*/main.tsx`, `*/index.html`, `lib/useOpenTabs.ts`, `lib/fonts.ts`, `background.ts`, `wxt.config.ts` | not copied. Open tabs are seeded in `stage.tsx`. Fonts come from `next/font`. `background.ts` and `wxt.config.ts` changes are described in entries (#17, #22, #23, #28, #37). |

The welcome and block pages use `min-h-screen`. Inside the frame,
`only-blocker.css` remaps that to the frame's 1280×800 viewport (`.ob-viewport`,
`--ob-vh`) so the page files stay portable. Craft-only; don't port.

### Port checklist for #22–#47 and #50 (popup critique round, v0.2 colours, session field, Done recap, preset centring, page fields)

Entries record what changed at the time. Where a newer entry changes the same value, **the newer entry wins**. In particular, #42 supersedes the colour values quoted in #04, #27, #28, #31, #33 and #34, and #46 supersedes #37's recap data and layout; "Current state" always shows the final values. Copying files wholesale already gives the final classes.

Do these in order. Each item points at the entries that explain it.

1. **Manifest** (`wxt.config.ts`): add `'favicon'` to `permissions`. (#22)
2. **Tokens** (`assets/tailwind.css`). Final values are the v0.2 design's (#42). Apply them in `@theme` (dark) and in **both** light blocks (the media query and `[data-theme='light']`):
   - fg-3: `#8C8C8C` / `#6B6B6B` (replaces #04's `#808080` / `#737373`).
   - paused: `#E8C468` / `#7A5800`.
   - New: `--color-on-paused` `#0A0A0A` / `#FFFFFF`.
   - New: `--color-paused-tint` `rgba(232,196,104,.14)` / `rgba(232,196,104,.22)`.
   - New: `--color-accent-tint` `rgba(163,184,255,.12)` / `rgba(47,79,204,.08)`.
   - New: `--color-field` `#63636B` / `#8E8E96`.
   - New: `--color-logo-edge` `#26262B` / `#0A0A0A`.
   - Delete `--color-strict` from all three places. Nothing uses it any more.
   - Add `@keyframes row-flash` (copy from `only-blocker.css`; it now animates from `var(--color-accent-tint)`).

   (#26, #27, #32, #42, #43)
3. **Copy wholesale:**
   - `lib/blocklist.ts`, `lib/components.tsx`, `lib/badge.ts` (new).
   - `popup/views/Header.tsx`, `SitesView.tsx`, `EmptyView.tsx`, `OpenTabsChips.tsx`, `SessionViews.tsx`.
   - Rewrite imports to `@/lib/...`.
   - In `entrypoints/popup/types.ts` delete `export type Tab = …`.
4. **`entrypoints/popup/App.tsx`:** port from craft `popup/App.tsx`, minus the craft-only props (see file map). Delete `SchedulesPlaceholder` and the `ClockIcon` import. (#29, #30, #34, #37)
5. **`entrypoints/popup/state.ts`:** implement the new `BlockerStore` with chrome.storage.
   - **Read** on mount, and keep in sync via `onChanged`: `blocklist`, `pausedUntil`, `session`, `strictMode`, `justCompleted`, `sessionIntent`, `lastDuration`, `dailyCounts`, `focusToday`, `breakUntil`.
   - **`ready`:** `false` until the first `get` resolves, then `true`.
   - **Derived values:**
     - `isPaused = isPauseActive(pausedUntil)`
     - `lastDuration = stored ?? DURATION_PRESETS[0].minutes`
     - `visitsToday` = `dailyCounts` entries whose `date === todayKey()`, mapped to `{ [domain]: count }`
     - `intent = activeIntentText(sessionIntent, sessionActive)` (unchanged)
     - `focusedTodayMinutes = focusedTodayMinutes(focusToday)` (#46)
     - `breakActive = isBreakActive(breakUntil)`; expose `breakUntil` (#46)
   - **Actions:**
     - `addSite` / `addDomainDirect`: **prepend**, `[domain, ...blocklist]`. (#32)
     - `restoreSite(domain, index)`: splice back in at `index` if absent. (#32)
     - `pauseFor(ms)`: no-op during a session or strict; else set `pausedUntil = Date.now() + ms`. (#23)
     - `resume()`: remove `pausedUntil`. (#23)
     - `startStrict(ms)`: no-op if the blocklist is empty; set `strictMode = { startedAt: now, until: strictUntil(ms) }` and remove `pausedUntil`. (#25)
     - `startSession(min)`: set the session; set `justCompleted: null`, `sessionVisits: {}`, `lastDuration: min`; remove `pausedUntil` and `breakUntil`. (#24, #34, #46)
     - `stopSession()`: add the minutes it ran (`floor((now - session.startedAt) / 60000)`) to today's `focusToday`, starting a new `{ date: todayKey(), minutes }` if the stored date isn't today; then remove `session`, `sessionIntent`, `sessionVisits`. (#46)
     - `setLastDuration(min)`: set `lastDuration`. (#34)
     - `dismissDone()`: remove `justCompleted` **and** `breakUntil`. (#46)
     - `startBreak()`: set `breakUntil = Date.now() + BREAK_MS` (5 min). Blocking is untouched. (#46)
   - Remove every use of `isPaused` / `setPaused` / `STORAGE_KEYS.isPaused`.
6. **`entrypoints/background.ts`:**
   - **Pause** (#23):
     - Use `shouldBlock = sessionActive || strictActive || !isPauseActive(stored.pausedUntil)` in both `syncRules` and `onBeforeNavigate` (read `pausedUntil` instead of `isPaused`).
     - In `syncAlarms`, also clear/create `ALARM_NAMES.pauseEnd` at `pausedUntil`. On that alarm, remove `pausedUntil`; `onChanged` then re-syncs rules.
     - In `onChanged`, also call `syncAlarms()` when `pausedUntil` changes.
   - **Session recap** (#37, data shape from #46):
     - In `onBeforeNavigate`, after the `selfReloads` early return, if a session is active, increment `sessionVisits[matched]`. It's a map, not a number.
     - On `ALARM_NAMES.sessionEnd`:
       - Set `justCompleted = { ...session, intent: activeIntentText(sessionIntent, true), blockedBySite: sessionVisits ?? {} }`.
       - Add `session.durationMinutes` to today's `focusToday` (new `{ date: todayKey(), minutes }` if the stored date isn't today).
       - Then remove `session`, `sessionIntent`, `sessionVisits`.
     - Break: no alarm needed. `breakUntil` is only a countdown, and blocking stays on.
   - **Badge** (#28):
     - Add `updateBadge()`, which reads `blocklist`, `session`, `strictMode`, `pausedUntil` and calls `badgeFor`.
     - It then calls `chrome.action.setBadgeText({ text: badge?.text ?? '' })`, plus `setBadgeBackgroundColor({ color: badge.background })` and `setBadgeTextColor({ color: badge.color })` when there is a badge.
     - Call it from `onInstalled`, `onStartup`, every `onChanged`, and the `ALARM_NAMES.badgeTick` alarm.
     - Create `badgeTick` with `periodInMinutes: 1` whenever a session, strict or pause is active; clear it otherwise (do this in `syncAlarms`).
   - **Legacy:** on install/update, `chrome.storage.local.remove('isPaused')`. Pre-launch, so no migration of old pauses is needed.
7. **`entrypoints/block/App.tsx`:** apply #40 (three pill class strings and two footer strings).
8. **Page fields (#50):**
   - Add the 4 input tokens to the extension's CSS, dark in `@theme` and light in the light block: `--color-input`, `--shadow-input`, `--shadow-input-focus`, `--shadow-input-error`.
   - Swap the field and submit-button class strings in `entrypoints/welcome/App.tsx` (step-1 field + Add) and `entrypoints/block/App.tsx` (intent field + Save).
   - Leave the popup fields alone.
9. **Check:** `npm run compile`. Then load the unpacked build and walk every state from "Stage scenes" below, plus: pause end in real time, badge countdown, adding a site mid-session, the undo toast, and the Done screen disappearing 10 minutes after a session.

---

## Current state (snapshot)

Baseline `f1d4b1e` plus #04–#41.

### Shared

**Tokens** (dark / light):
All colour values match the v0.2 design (#42).
- ground `#0A0A0A` / `#FFFFFF`, surface `#141414` / `#F5F5F5`, raised `#1C1C1C` / `#EDEDED`, line `#232323` / `#E6E6E6`
- field (popup input border at rest; page fields use `shadow-input`, #50) `#63636B` / `#8E8E96`, logo-edge `#26262B` / `#0A0A0A`
- fg `#FAFAFA` / `#0A0A0A`, fg-2 `#A3A3A3` / `#525252`, fg-3 `#8C8C8C` / `#6B6B6B`, fg-disabled `#454545` / `#C7C7C7`
- accent `#A3B8FF` / `#2F4FCC`, on-accent `#0A0A0A` / `#FFFFFF`, accent-tint `rgba(163,184,255,.12)` / `rgba(47,79,204,.08)`
- paused `#E8C468` / `#7A5800`, on-paused `#0A0A0A` / `#FFFFFF`, paused-tint `rgba(232,196,104,.14)` / `rgba(232,196,104,.22)`
- done `#4FBF7F` / `#1F8A50`, error `#F27272` (both)
- page fields (#50):
  - input `#141414` / `#FFFFFF`.
  - `shadow-input`:
    - dark: 7% white 1px ring + 4% white top highlight (inset) + `0 10px 28px -10px` black 70%.
    - light: 6% ink 1px ring + `0 1px 2px` ink 5% + `0 8px 24px -8px` ink 12%.
  - `shadow-input-focus`: accent ring at 55% (dark) / 50% (light), plus a 4px accent glow at 14% / 12%.
  - `shadow-input-error`: error ring at 70% / 80% + a 4px error glow at 14% / 15%.
  - Focus and error keep the drop shadow but drop the top highlight. Exact values are in `only-blocker.css`.
- **No strict token** (#26). Strict uses `bg-fg text-ground` (the inverted "locked in" look).
- radii xs 4 / sm 6 / md 8 / lg 12 / pill 9999; ease `--ease-out-custom: cubic-bezier(0.22, 0.61, 0.36, 1)`
- fonts: Inter 400/500/600 (sans, `cv11` + `ss01`), Geist Mono (timer, duration presets, counts, step numbers)
- keyframes: `fade-in`, `fade-up`, `slide-down`, `row-flash` (#32)

**Contrast (dark, on ground):** fg 19.0:1, fg-2 8.8:1, fg-3 5.9:1, paused 11.8:1, field 3.3:1.
**Contrast (light, on white):** fg-2 8.1:1, fg-3 5.3:1, field 3.25:1; paused 5.8:1 on its banner tint.
**Resume button:**
- Against the banner: 9.2:1 dark, 5.2:1 light.
- Its own label: 11.8:1 dark, 6.5:1 light.

**Status pill** (popup header and block page header share these looks; 24px tall, `px-2.5`, 11px medium, 11px icon):
- Blocking: `border-line` outline, fg text, 5px **accent** dot. In the popup only, it adds a 12px **fg-2** chevron and opens the menu.
- In session: `bg-accent-tint text-accent`, lock. The block page adds " · 17:34".
- Strict: `bg-fg text-ground`, lock, "Strict until 6pm".
- Paused (popup only): `bg-paused-tint text-paused`, pause icon, "Paused · 12:40" (live, `tabular-nums`).

**Full-page shell** (welcome + block, identical):
- `<main>`: `min-h-screen bg-ground text-fg font-sans relative overflow-hidden`, fades in 250ms with `--ease-out-custom`.
- Header: `absolute top-0 left-0 right-0 flex items-center justify-between px-8 py-6`. Brand 22px (logo + 14px medium "Only Blocker") on the left.
- Column: `w-full max-w-[560px]`, centered both ways, `fade-up` 400ms with `--ease-out-custom`.
- State swaps inside the column (step 1↔2, ask↔saved) `fade-up` 300ms. They don't animate on first render.
- Every animation has `motion-reduce:animate-none`.
- Type scale: 12 (eyebrows, hints, footer) / 14 (labels, buttons, body) / 18 (subline, input text) / 64 (h1). The block page adds 40 for the saved intent, and 11 for its pill (shared with the popup).
- Form pattern (same on both pages, #50):
  - Input: 52px, no border, `bg-input`, 18px text, `px-4`, `rounded-lg`, `outline-none transition-shadow`.
    - At rest: `shadow-(--shadow-input)`.
    - Focused: `focus:shadow-(--shadow-input-focus)`.
    - Error (welcome only): `shadow-(--shadow-input-error)`.
  - Primary button beside it: 52px, `px-5`, `rounded-lg`, 14px medium.
    - With text: accent.
    - Empty: `bg-input text-fg-disabled shadow-(--shadow-input) cursor-not-allowed`, the same lift as the field.

### Popup

**Frame** (#30):
- `<main>`: `relative w-[360px] min-h-[440px] max-h-[600px] flex flex-col`.
- Measured heights: Sites 469, Paused 518, Strict 510, Session / Stop / Done / Empty 440, 10 sites 600 (cap). Before this round they ranged from 209 to 611.
- Only the blocked list scrolls; the popup itself never does.
- Nothing renders until storage has loaded (`ready`).
- When the view changes it fades in (180ms); the popup's first paint doesn't animate.

**Type scale** (#38): 11 (eyebrows, pills, meta, chips, hints, errors) / 13 (body, buttons, rows, menu items, inputs) / 24 (headlines) / 56 (timer).
- Eyebrows are 11px uppercase, tracking 0.14em, semibold.
- The 14px wordmark is part of the logo lockup, not the scale.

**Header** (#29):
- A fixed 52px row (53 with its border): Brand 22px with the wordmark on the left, status pill on the right.
- The pill's wrapper is `flex`, so pills never shift the row.
- No tabs.
- No pill when the blocklist is empty and nothing is running.

**Menu** (from the Blocking pill; #25, #39):
- `w-[248px]` card at `top-[46px] right-3`, `bg-raised border-line rounded-md`, slide-down 120ms.
- Group "LOCK IN" (11px label), rows with a lock icon, 32px tall, 13px:
  - "1 hour" — meta "until 2am"
  - "4 hours" — meta "until 5am"
  - "Until midnight" — meta is how long that really is, e.g. "6h 13m" (or "22h 59m" after midnight)
- Clicking a strict row opens the confirm step inside the card:
  - "Lock until 5am?" (13px medium)
  - "No pausing and no removing sites for 4h. You can still add sites." (11px fg-2)
  - Buttons: [Lock it] (`bg-fg text-ground`, 32px) and Cancel (text). Cancel or Esc goes back to the list.
- Divider, then group "TAKE A BREAK", rows with a pause icon:
  - "5 minutes" / "15 minutes" / "30 minutes" — meta "until 1:05am"
  - Clicking pauses immediately.
- Keyboard: focus lands on the first item; ↑/↓ cycle; Esc closes and refocuses the pill. Roles: `menu` / `menuitem`. Clicking outside closes.

**Views** (App picks the first that applies):
1. **Session** (`SessionView`; #35, #36), vertically centered:
   - "FOCUS · 25 MIN" eyebrow.
   - 56px mono timer "17:37".
   - 13px fg-2 "Blocking until 1:18am. No pausing."
   - Optional 13px fg intent line (max-w 300, 2-line clamp).
   - 2px accent progress bar.
   - Card (`bg-surface rounded-md`, 44px, `px-3`): three 18px favicons (overlap 4px, `ring-2 ring-surface`) + 13px fg-2 "4 sites blocked". No button on it (#44).
   - Field below it, always visible (`mt-3`, #44):
     - 36px input "Add a site to this session..." (`bg-surface`, 13px, `px-3`, `rounded-md`, `border-field`, focus fg-2, no autofocus).
     - 36px raised "Add" (`px-3.5`, 13px medium), gap 6px.
     - 11px `text-error` below on error.
     - On success the field clears and the card reads "Added x.com" for 2.5s.
   - Text button "Stop session".
   - **Stop confirm:** no divider. 13px "Stop now? **18 minutes** were still yours." + [Keep going (accent, focused)] [Stop session (raised)]. Esc keeps going.
2. **Done** (`SessionDoneView`; #46, matches the v0.2 "Session done recap" board).
   - **When it shows:** for 10 minutes after the session ends (`isDoneFresh`), or longer while a break is running; then it's cleared and Sites shows.
   - **Layout:** top-aligned (`px-4 pt-6 pb-4`), actions pinned to the bottom.
   - **Heading:**
     - 6px `bg-done` dot + 11px uppercase fg-3 eyebrow "SESSION DONE · 3:10PM".
     - 24/30px semibold "25 minutes back." (`mt-1.5`).
   - **"While you worked" card** (`mt-4 px-3 py-2.5 rounded-[10px] bg-surface`):
     - 11px uppercase eyebrow.
     - Up to 3 rows (`h-8`): 16px favicon, 13px fg domain, 11px fg-3 "held off twice" / "held off once" / "held off 3 times". Sorted by count, most first.
     - With no visits: 13px fg-2 "No visits to blocked sites."
   - **Stats** (`mt-3 flex border-y border-line`), two halves split by `border-l border-line`, each `py-2.5` (right half `pl-3.5`):
     - 24/30px mono total + 11px fg-3 "visits turned away".
     - 24/30px mono "1h 15m" (`formatDurationShort`) + 11px fg-3 "focused today".
   - **Actions** (gap 8, 40px tall, 13px medium):
     - [☕ 5-min break] `bg-accent text-on-accent`, 14px `CoffeeIcon`. While a break runs, it becomes a `role="status"` chip `bg-accent-tint text-accent`, "☕ Break · 4:32" (live).
     - [Another 25] `border border-line text-fg`, hover `bg-surface`.
   - **Footnotes:**
     - 11px fg-3 "Blocking stays on during the break." with a "Done" text button (fg-2) on the right.
     - 11px fg-3 "This recap clears itself in 8 minutes." (live: the larger of the TTL left and the break left).
3. **Empty** (`EmptyView`; #38):
   - 24/30px "Add the site that / steals your time."
   - 13px fg-2 "Start with one. You can add more any time."
   - 38px input (`border-line`, focus accent, autofocused) + accent Add.
   - Errors: 11px.
   - "FROM OPEN TABS" eyebrow + up to 8 chips.
   - Footer, pinned to the bottom with a gap of at least 24px: clock icon + 11px "Focus sessions unlock after your first site."
4. **Sites** (`SitesView`; #24, #31–#34), top to bottom:
   - **Paused banner** (if paused): `bg-paused-tint`; 13px "**Sites are open** until 1:13am." ("Sites are open" in `text-paused`, medium); button "Resume now" (`bg-paused text-on-paused`, 28px; #43).
   - **Focus row:**
     - "FOCUS" eyebrow + 11px "until 1:25am".
     - Presets "25 min / 50 min / 90 min": 38px, `inline-flex items-center justify-center leading-none`. The label is one `inline-flex items-baseline gap-0.5` span holding a mono 13px number + 11px "min" at 80% opacity (inherits the button colour). The label is optically centred (#47).
       - Selected: `border-accent bg-accent-tint text-accent`. Unselected: `border-line text-fg-2`.
       - `aria-pressed`, `role="group"`.
     - "Start focus" (accent, flex-1). It's never disabled; while paused it starts the session and ends the pause.
     - The selected duration is remembered (`lastDuration`).
   - **Blocked section** (fills the rest):
     - "BLOCKED" eyebrow + mono count.
     - 36px add form: input `border-field`, focus fg-2, no autofocus, + raised Add. 11px error below.
     - Open-tab chips inline: "Open tabs" 11px label + up to 3 chips + "+N more" (expands to 8).
     - The list (`flex-1 min-h-0 overflow-y-auto`, edge fade masks when there's more above/below).
   - **Rows:**
     - 40px: 16px favicon, 13px domain.
     - Right side: 11px fg-3 "3 today" (blocked visits today). On hover or focus it swaps for the × button, which is `focus-visible`-reachable.
     - No row hover fill.
     - Strict: count + 13px lock, no ×.
     - A new row appears at the top with a 1.2s `accent-tint` fade (`row-flash`).
   - **Undo toast** after a removal: bottom of the popup, raised, 36px. "Removed youtube.com" + accent "Undo". 5s.
   - **Strict note** (if strict): 11px fg-2 with lock, "Locked in. No pausing or removing sites."

**Toolbar badge** (#28; computed by `lib/badge.ts`):
- Session: minutes left ("18"), `#A3B8FF` on `#0A0A0A`.
- Strict: "4h" / "47m", `#FAFAFA` with `#0A0A0A` text.
- Paused: "OFF", `#E8C468` with `#0A0A0A` text.
- Otherwise: no badge.

### Welcome page (`welcome.html`, opens on install)

Two steps on one page. Header right slot is empty in step 1.

**Step 1: block the first site**
- Eyebrow: "STEP 1 OF 2" (12px, uppercase, tracking 0.18em, fg-3, semibold, mb-5).
- h1 (64/68px semibold, tracking -0.04em): "Block the sites that / steal your time." (explicit `<br/>`).
- Subline (18px fg-2, mb-14): "No shame, just space."
- Label (14px fg medium, mb-3, `htmlFor` the input): "Start with the one that takes the most right now."
- Form: input (placeholder "youtube.com", autofocus) + "Add" (disabled until the input has non-space text).
- Under the input (mt-3, 12px): "Everything stays on this device. No account, no tracking." in fg-3. When there's an error, this line becomes the error in `text-error`: "Try a full domain, like youtube.com".
- Suggestions (mt-10, only if there are open tabs): 12px fg-2 "Or pick one of your open tabs", then up to 6 chips.
  - Chip: 36px tall, `rounded-md bg-surface border-line`, 14px fg-2, 16px favicon, hover → fg + `bg-raised`.
  - Clicking a chip adds that domain and goes to step 2.
- No footer.

**Step 2: confirm + pin**
- Header right: 12px fg-2 "The puzzle icon is up here" + 16px arrow-up-right icon, fading in. It points at Chrome's extensions button.
- Eyebrow: "STEP 2 OF 2".
- h1: "Blocked." (mb-4).
- Domain row (18px, mb-1): 20px favicon, domain in fg, then "Undo" (14px fg-3, hover fg). Undo returns to step 1.
- 14px fg-2, mb-12: "New visits open a quiet page instead. Tabs you already have open aren't touched."
- Label (14px fg medium, mb-3): "Now pin it, so focus sessions are one click away."
- Steps card (`rounded-lg border border-line bg-surface`, 14px fg-2, mb-8): two 48px rows split by `border-line`, each with a 12px mono fg-3 number.
  - "1  Click [puzzle icon, fg] in Chrome's toolbar, top right."
  - "2  Click [pin icon, fg] next to Only Blocker."
- Actions (gap-2, 46px tall, px-5, 14px medium):
  - "Try it: open youtube.com ↗" (accent link to `https://<domain>` in a new tab; it lands on the block page).
  - "Done" (raised, closes the tab).

### Block page (`block.html`, shown on a blocked site)

**Header right: status pill** (display-only, no chevron; looks under "Status pill" above):
- Session: "In session · 17:34" (live, `m:ss` from `formatTimeRemaining`, `tabular-nums`).
- Strict (no session): inverted, "Strict until 6pm".
- Otherwise: outline "Blocking".

**Eyebrow** (12px uppercase fg-3 semibold, tracking 0.18em, mb-5): "BLOCKED · X.COM".
- From the 3rd visit to that domain today: "BLOCKED · YOUTUBE.COM · 3RD VISIT TODAY".
- Visits 1–2 show no count.

**Ask state** (no saved intent, or editing):
- h1 (64/68px): "What did you / sit down to do?" (mb-10).
- Form: input (placeholder "Type it out...", autofocus, `maxLength` 80, aria-label = the question) + "Save" (disabled until there's text).
- Hint (12px fg-3, mt-3):
  - editing: "Enter saves. Esc cancels."
  - in session: "We'll keep it here until your session ends."
  - otherwise: "We'll keep it here for the rest of today."
- Esc cancels an edit.

**Saved state:**
- 18px fg-2 "You sat down to" (mb-2).
- The intent as typed: 40/46px semibold, tracking -0.03em, `text-balance`, `break-words`, mb-10.
- Actions (gap-5): "Close tab" (accent, 46px, px-5, 14px medium), then text buttons "Edit" and "Clear" (14px fg-2, hover fg).
  - Edit puts the text back in the input; nothing changes until Save.
  - Clear removes it and returns to the ask state.
- Note (12px fg-3, mt-4): "Kept until your session ends." or "Kept for the rest of today."

**Footer** (`px-8 py-6`, 12px):
- Left, fg-2, depends on the block type (#40):
  - session: "No pausing until your session ends at 1:05am."
  - strict: "No pausing or removing sites until 6pm."
  - default: "Blocking stays on until you pause it."
- Right: "Edit blocklist" (fg-3, hover fg). It opens the popup.

**Copy voice:** calm, plain, short. No emoji, no productivity clichés.

### Stage scenes (craft-only)

- Popup: Empty, Sites, Long list (10 sites), Paused (12:40 left), Menu, Strict confirm, Strict, Session (with intent), Stop confirm, Done (25 min; x.com ×2, youtube.com ×1; 1h 15m today), Break (same, 4:32 left).
  - A mock Chrome toolbar strip above the popup shows the live badge.
- Welcome: Step 1, Step 2 (youtube.com added).
- Blocked page:
  - First visit: x.com, 1st, always-on.
  - In session: youtube.com, 3rd.
  - Intent saved: reddit.com, 4th, session + intent.
  - Strict: instagram.com, 2nd, strict for 3h.

### Deferred (raised in the popup critique, deliberately not built)

- **v0.2 layout and copy changes** (design artifact "Only Blocker v1", pages "Popup v0.2 — Dark" / "Popup v0.2 — Light & toolbar" / "Block page & Welcome — v0.2"). Only the colours were adopted (#42). Not yet built:
  - "Your list" heading with "10 sites".
  - A "Lock in with strict mode…" link under Focus, with "ends 3:35pm".
  - A collapsed "Add from your open tabs (4) ›" row instead of inline chips.
  - 36px rows with "3 visits today".
  - A "+5 more · scroll" fade label.
  - Strict pill copy "Locked until 6pm".
  - Session pill "Focus · until 3:10pm" with a timer icon.
  - Session card's second line "No pausing until 3:10pm" (craft keeps "No pausing." in the subline under the timer), and the session view's Stop button pinned to the bottom.
  - The paused pill with a chevron (it opens a menu) and a two-line banner with a pause icon.
  - 26px pills.
  - "Starting a session ends the pause." under Focus.
  - A darker `#111113` fill for the 52px full-page inputs.

- **Break-end notification.** The 5-min break (#46) is an in-popup countdown only. Telling the user when it ends needs the `notifications` permission, which is out of scope before the Dec 14 submission.
- **Extra friction for removing a site visited today.** That's a product call. The undo toast (#32) covers accidental removals.
- **Exit animation for the menu.** It closes instantly; it would need presence handling.
- **Known issue, not fixed: error text in light mode.** `--color-error` is `#F27272` in both themes, about 2.9:1 on white. Field errors (11–12px) fail contrast in light mode. A darker light-theme value (e.g. `#C62828`, 5.6:1) would fix it. It surfaced while drawing the v0.3 design system sheet.
- **Letter avatar for never-visited sites.** Chrome's `_favicon` endpoint returns a generic globe for domains it has never cached, and it never errors. So the letter avatar fallback can't kick in for those sites (#22).

---

## Changelog

Newest first. Format:

```
### #NN · YYYY-MM-DD · short title
Port: yes | no (craft-only)
Files: craft paths → extension paths
Before → After: exact values/copy
Why: one line
Extension work: anything beyond copying files (data, chrome APIs, background)
```

### #50 · 2026-12-09 · Welcome + block page fields: no border, soft shadow
Port: yes
Files:
- `only-blocker.css` → the extension's CSS (`assets/` theme file):
  - 4 tokens, dark in `@theme`, light in `.only-blocker[data-theme='light']`.
- `welcome/App.tsx` → `entrypoints/welcome/App.tsx`: step-1 `FirstSiteForm` input + Add button.
- `block/App.tsx` → `entrypoints/block/App.tsx`: intent input + Save button. This is the same input in edit mode.
- Craft-only: `design-sync/scenes.cjs` (welcomeError and blockEditing recipes) and `design-sync/ds.cjs` (Disabled specimen, a new "Page fields" row). Don't port.

Before → After:
- Input:
  - Before: `bg-surface rounded-md border` + `border-field focus:border-accent`, error `border-error`, `transition-colors`.
  - After: `bg-input rounded-lg outline-none transition-shadow` + `shadow-(--shadow-input) focus:shadow-(--shadow-input-focus)`, error `shadow-(--shadow-input-error)`. No border at all.
- Button:
  - Before: `rounded-md`; empty → `bg-surface text-fg-disabled border border-line cursor-not-allowed`.
  - After: `rounded-lg`; empty → `bg-input text-fg-disabled shadow-(--shadow-input) cursor-not-allowed`. With text it's still `bg-accent text-on-accent hover:brightness-110`.
- New tokens (dark / light):
  - `--color-input`: `#141414` / `#FFFFFF`.
  - `--shadow-input`:
    - dark: `0 0 0 1px rgba(255,255,255,.07), inset 0 1px 0 rgba(255,255,255,.04), 0 10px 28px -10px rgba(0,0,0,.7)`
    - light: `0 0 0 1px rgba(10,10,10,.06), 0 1px 2px rgba(10,10,10,.05), 0 8px 24px -8px rgba(10,10,10,.12)`
  - `--shadow-input-focus`:
    - dark: `0 0 0 1px rgba(163,184,255,.55), 0 0 0 4px rgba(163,184,255,.14), 0 10px 28px -10px rgba(0,0,0,.7)`
    - light: `0 0 0 1px rgba(47,79,204,.5), 0 0 0 4px rgba(47,79,204,.12), 0 8px 24px -8px rgba(10,10,10,.12)`
  - `--shadow-input-error`:
    - dark: `0 0 0 1px rgba(242,114,114,.7), 0 0 0 4px rgba(242,114,114,.14), 0 10px 28px -10px rgba(0,0,0,.7)`
    - light: `0 0 0 1px rgba(242,114,114,.8), 0 0 0 4px rgba(242,114,114,.15), 0 8px 24px -8px rgba(10,10,10,.12)`
- Popup fields (Sites add, session add, Empty view) are unchanged: still `border-field`.

Why:
- Amar asked for the two full-page fields to lose the border and sit on a subtle shadow, like a reference.
- A drop shadow alone vanishes on `#0A0A0A`, so dark mode leans on the hairline ring and a faint top highlight.
- The disabled button takes the same lift, so field and button read as one pair; they also share 12px corners now.

Extension work: none beyond the tokens and class strings. Tailwind v4 `shadow-(--var)` needs no config.

Checked live, headless Chrome against the dev server, with focus emulated:
- Welcome step 1 and the block page, dark and light, at rest and focused, plus the welcome error.
- The computed `box-shadow` matched the tokens in all 10 states, with no console errors.

### #49 · 2026-12-09 · Experiment: dither field behind the block page
Port: **no, not yet.** It's an experiment and stays off unless the stage turns it on. Port only after Amar approves it (then: copy both new files and the `dither` wiring, and decide whether it's always on).
Files: new `block/DitherField.tsx`, `block/ditherShader.ts`; `block/App.tsx` (craft-only `dither` prop, `inputRef`, `pulse`, `relative` on the content column); `stage.tsx` ("Dither on/off" toggle on the Blocked page surface, on by default)
What: a WebGL 1 canvas behind the block page (`absolute inset-0`, `pointer-events-none`, `aria-hidden`).
- **The field.** 4px dots (1px gap), ordered-dithered with Bayer 8×8, from domain-warped fbm noise drifting upward.
  - A contrast curve (`smoothstep(0.42, 0.78, n)`) gives defined blobs: solid cores, dithered edges, empty space between.
- **Where it shows.** The text column (centred ellipse, 36% × 32% of the page) stays clear. So do the top and bottom bands (header and footer, about 56–104px). The field gathers at the edges and the bottom.
- **Colour follows the block type:** fg-3 for always-on, accent in a session, fg in strict. It's read from the CSS tokens, so the light theme works (dark dots on white).
- **Energy.** Restless (1) while the question is open. Once an intent is saved it eases to 0.3 over ~1.2s: slower drift, higher threshold, so sparser.
- **Interaction.**
  - Each keystroke in the intent field sends a ripple from the input: a crisp ring at 420px/s that fades over 1.6s, at 20% strength inside the text column.
  - The pointer brightens existing dots within 140px.
- **Motion and cost.**
  - Fades in over 600ms.
  - Reduced motion draws one still frame, with no ripples or pointer.
  - Hidden tab stops the loop. No WebGL means nothing renders.
  - DPR is capped at 2.
- **Tunables.** Every value lives in `FIELD` at the top of `DitherField.tsx`, under a storyboard header.
- **WebGL context lifetime (fixed 2026-12-09).**
  - The first version called `loseContext()` on unmount. React StrictMode (on in Next dev) mounts, unmounts and remounts onto the same canvas, and `getContext` returns that now-dead context. So on first load the shader never started and Chrome painted the lost-context placeholder over the page: a white sheet with a broken-image icon.
  - Now cleanup frees only the program and buffer and keeps the context.
  - Setup is a function that also runs on `webglcontextrestored`; `webglcontextlost` stops the loop.
- **Checked live:** headless Chrome over DevTools against the dev server (StrictMode on), dark and light. 16 states, 0 lost contexts, 0 console errors or exceptions.
  - Steps: first load → typing (ripples) → Enter (saved, calm) → Dither off/on (remount) → live theme switch.
  - Also the session and strict scenes in both themes.
- **Known look issue:** in light mode, strict's fg dots at this opacity read as the same grey as always-on.
- `design-sync` boards are unaffected (no `dither`). The block boards were redrawn for the `relative` class with no visual change, so they weren't republished.
Why: Amar wants the block page to be more than static UI. References: vibrant.design dither and point-field pieces (wafer, particle butterfly, generative shader cards).

### #48 · 2026-12-08 · design-sync: the craft UI drawn onto the design canvas
Port: no (craft-only tooling)
Files: new `design-sync/` (`sync.cjs`, `scenes.cjs`, `ds.cjs`, `inliner.js`, `assets.json`, `README.md`, `.gitignore` for `out/`)
What:
- **The tool.** `node src/app/blocker-ui/design-sync/sync.cjs [--only <prefix>] [--index <canvas.json>]`:
  - transpiles the craft UI and compiles its Tailwind CSS;
  - renders every scene in `scenes.cjs` at a fixed clock (7 Dec 2026, 2:10pm);
  - has headless Chrome resolve each element's declared styles into inline styles;
  - writes `.dc.html` artboards to `out/project/`;
  - with `--index`, merges new boards into the canvas index without moving existing ones.

  Publishing goes through Claude's Artifact tool; see the README. Site icons are uploaded canvas assets (`assets.json`).
- **Recipes.** States that props can't seed are set by small DOM recipes in `scenes.cjs`: field errors, the undo toast, "Added x.com", the new-row highlight, block page edit mode. They throw if craft's markup no longer matches. Transitions are frozen before a recipe runs, so class swaps read back correctly.
- **New boards on the canvas (version 60), Dark + Light each:**
  - Popup: add error (invalid site), add error (already blocked), site just added (row highlight, first frame of `row-flash`), Empty with error, in session with "Added twitch.tv", in session with add error, in session while strict.
  - Pages: welcome step 1 with error, block page editing the intent, block page in session while strict.
- **Design system v0.3 sheets** (Dark, Light), replacing the old "Design system" boards as the current reference (the old ones are kept):
  - Colour: every token from `only-blocker.css`, with contrast.
  - Type: popup 11/13/24/56, pages 12/14/18/40/64.
  - Space, shape, motion: radii, sizes, every animation with timing and easing.
  - Components: drawn with craft's exact classes (pills, buttons, fields, presets, chips, rows, menu, toast, badges, icons, logo).
- **Behaviour shown as craft does it:** in session while strict, the popup header shows "In session" (session wins), and the block page pill and footer show the session.
Why: Amar asked for the remaining states on the canvas, a reusable sync tool kept in this folder, and a design system regenerated from v0.3.

### #47 · 2026-12-07 · Focus presets: label centred vertically
Port: yes
Files: `popup/views/SitesView.tsx` (`FocusRow`) → `entrypoints/popup/views/SitesView.tsx`
Before → After:
- **Before:** the preset button (`h-[38px] px-2.5 rounded-md border`) held two inline spans: a mono 13px number and an 11px "min". The button's own font is 16px with a 24px line height, so the browser built the line around that taller invisible strut. The smaller text sat on its baseline, about 2px below centre (reported by Amar).
- **After:**
  - The button adds `inline-flex items-center justify-center leading-none`.
  - The label is wrapped in one `<span className="inline-flex items-baseline gap-0.5">`: the number (`font-mono text-[13px]`) and "min" (`text-[11px] opacity-80`). `ml-0.5` on "min" is replaced by the wrapper's `gap-0.5`.
  - The pair centres as one unit and keeps a shared baseline.
  - Checked at 3x: glyph centre within 1px of the button centre, level with "Start focus".
Why: The labels looked dropped next to the centred "Start focus".

### #46 · 2026-12-07 · Done: v0.2 recap ("While you worked", stats, 5-min break)
Port: yes
Source: design board `Pop-v02-Done-Dark` ("Popup v0.2 · Session done recap — Dark") in https://claude.ai/artifact/QBcteUZ3HB6LoCV1ygUYiR
Files: `popup/views/SessionViews.tsx` (`SessionDoneView`, `heldOff`), `popup/App.tsx`, `lib/blocklist.ts`, `lib/components.tsx` (`CoffeeIcon`) → extension equivalents; `popup/state.ts` (contract); extension `background.ts`
Before → After:
- **Before (#37):**
  - Vertically centered: dot + "SESSION DONE · time", 24px "N minutes back.".
  - A card with "You sat down to" + intent and "Held off N visits to blocked sites.".
  - [Another N] accent and [Done] raised.
- **After** (matches the design; top-aligned `px-4 pt-6 pb-4`, actions pinned to the bottom with a `flex-1 min-h-4` spacer):
  - Heading: 6px `bg-done` dot + 11px uppercase fg-3 "SESSION DONE · 3:10PM"; 24/30px "25 minutes back." (`mt-1.5`).
  - Card `mt-4 px-3 py-2.5 rounded-[10px] bg-surface`:
    - 11px uppercase "WHILE YOU WORKED".
    - Up to `RECAP_ROWS` = 3 rows (`h-8 gap-2.5`): 16px favicon, 13px fg domain (truncates), 11px fg-3 `heldOff(n)`: "held off once" / "held off twice" / "held off N times". Sorted most first.
    - With no visits: 13px fg-2 "No visits to blocked sites.".
  - Stats row `mt-3 flex border-y border-line`, two halves:
    - 24/30px Geist Mono total of the rows + 11px fg-3 "visits turned away" ("visit" when 1).
    - `border-l border-line pl-3.5`: 24/30px mono `formatDurationShort(focusedTodayMinutes)` ("1h 15m") + 11px fg-3 "focused today".
  - Actions (`gap-2`, 40px, `rounded-md`, 13px medium):
    - "5-min break" with a 14px `CoffeeIcon`, `bg-accent text-on-accent`.
    - "Another 25": `border border-line text-fg`, hover `bg-surface`. It replaces the accent "Another N".
  - Footnotes, 11px fg-3:
    - "Blocking stays on during the break." with "Done" (fg-2 text button) on the right (`mt-2`).
    - "This recap clears itself in N minutes." (`mt-1`). N is live: the larger of the TTL left and the break left, minimum 1.
  - The intent is no longer shown on this screen (the design has none). It's still carried in `justCompleted.intent`.
- **Break:**
  - "5-min break" calls `startBreak()`: `breakUntil = now + BREAK_MS` (5 min). Blocking stays on; it's a countdown, not a pause.
  - While it runs, the button is replaced by a `role="status"` chip (`bg-accent-tint text-accent`, `tabular-nums`): "☕ Break · 4:32".
  - The recap stays visible while the break runs, even past its 10-minute TTL (`doneVisible = doneFresh || (justCompleted && breakActive)` in App), and App ticks every second.
  - When the break ends, the button returns.
  - "Another 25" clears the break (`startSession`). "Done" clears the recap and the break (`dismissDone`).
- **Data** (replaces #37's shape; #37 isn't ported yet, so port this one):
  - `CompletedSession.blockedVisits?: number` → `blockedBySite?: Record<string, number>`.
  - Storage `sessionVisits`: number → `Record<string, number>` (per domain, this session).
  - New key `focusToday: FocusDay` (`{ date, minutes }`). Completed sessions add their full length; stopped sessions add the minutes they ran. Read through `focusedTodayMinutes(day)`, which is 0 if the date isn't today.
  - New key `breakUntil` (epoch ms); `isBreakActive()`; `BREAK_MS`.
  - Store gains `focusedTodayMinutes`, `breakUntil`, `breakActive`, `startBreak()`.
  - `dismissDone` also clears `breakUntil`; `startSession` clears it too.
Why: Amar asked for the Done screen to match the v0.2 recap design.
Extension work: checklist steps 5 and 6 (store reads/actions, `onBeforeNavigate` per-domain count, session-end alarm writes `blockedBySite` and `focusToday`). No new permission: there's no break-end notification (see Deferred).

### #45 · 2026-12-07 · Decision: the strict pill is white everywhere (no code change)
Port: no (already covered by #26 and #40)
What: v0.2 drew the block page's strict pill in red (`rgba(242,85,90,.12)` / `#F2555A`) while the popup's is white. Amar confirmed white, the popup's look. The block page keeps `bg-fg text-ground` (white on dark, black on light), and the red stays out. Removed from "Deferred".
Why: One strict look across surfaces; red reads as an error.

### #44 · 2026-12-07 · Session: the add-a-site field sits under the card, always visible
Port: yes
Source: design board `Pop-v02-Session-Dark` ("Popup v0.2 · In session — Dark")
Files: `popup/views/SessionViews.tsx` (`SessionFooter`), `lib/components.tsx` (`PlusIcon` removed) → extension equivalents
Before → After:
- **Before (#35):** the summary card had a "+ Add" text button on its right. Clicking it swapped the card for a 32px form (`bg-ground`, `rounded-sm`), and Esc cancelled.
- **After:**
  - Card `w-full mt-5 flex items-center gap-2.5 h-11 px-3 rounded-md bg-surface`: icons + 13px fg-2 "4 sites blocked". No button.
  - Below it (`mt-3`), always visible, gap 6px:
    - 36px input "Add a site to this session..." (`bg-surface`, 13px, `px-3`, `rounded-md`, `border-field`, focus `border-fg-2`, error `border-error`).
    - 36px raised "Add" (`px-3.5`, 13px medium).
  - 11px `text-error` under it on error.
  - On success the field clears and the card shows "Added x.com" for 2.5s.
  - No autofocus and no Esc handling (nothing to cancel).
  - `PlusIcon` (added in #35 for the old toggle) is removed from `lib/components.tsx`; nothing uses it.
  - "Stop session" follows (`mt-3`).
- Unchanged: the card's content, the subline "Blocking until … No pausing.", the session pill, and vertical centering. The design's other session differences are listed under "Deferred".
Why: Amar asked for the field and Add button below the card, as in the design.

### #43 · 2026-12-07 · Paused: the Resume button stands out from the banner
Port: yes
Files: `popup/views/SitesView.tsx` (`PausedBanner`) → `entrypoints/popup/views/SitesView.tsx`; tokens in `only-blocker.css` → `assets/tailwind.css` (`--color-on-paused`)
Before → After: "Resume now" was `bg-raised text-fg`. That's `#1C1C1C` on the amber-tinted banner in dark (≈1.04:1 here, 1.10:1 in the v0.2 design) and `#EDEDED` on `#FAF2DE` in light (≈1.07:1), so it barely read as a button. The v0.2 design has the same problem. Now it's `bg-paused text-on-paused`, same size (28px, `px-3`, 13px medium) and `hover:brightness-110`:
- Dark: `#E8C468` with `#0A0A0A` text. 9.2:1 against the banner; label 11.8:1.
- Light: `#7A5800` with `#FFFFFF` text. 5.2:1 against the banner; label 6.5:1.
Why: Reported by Amar while reviewing the paused state. Resuming blocking is the one important action in that state, so it gets the state's colour.

### #42 · 2026-12-07 · Colours match the v0.2 design
Port: yes
Source: design artifact https://claude.ai/artifact/QBcteUZ3HB6LoCV1ygUYiR ("Only Blocker v1"), boards `Pop-v02-*` (Dark and Light) plus `Pop-v02-Toolbar`, `Block-v02-*`, `Welcome-v02-*`. Only colours were taken; v0.2 layout and copy changes are listed under "Deferred".
Files: `only-blocker.css` → `assets/tailwind.css`; `lib/components.tsx` (`Logo` border); `lib/badge.ts`; `popup/views/Header.tsx`, `SitesView.tsx`, `SessionViews.tsx`, `EmptyView.tsx`; `welcome/App.tsx`, `block/App.tsx` → extension equivalents
Before → After:
- **Changed token values** (dark / light):
  - fg-3: `#808080` / `#737373` → **`#8C8C8C` / `#6B6B6B`** (5.9:1 / 5.3:1).
  - paused: `#E8B04A` / `#9A6300` → **`#E8C468` / `#7A5800`**.
- **New tokens:**
  - `--color-accent-tint`: `rgba(163,184,255,.12)` / `rgba(47,79,204,.08)`. Before, accent fills were `/12` in both themes.
  - `--color-paused-tint`: `rgba(232,196,104,.14)` / `rgba(232,196,104,.22)`. Before: paused `/12` for the pill and `/8` for the banner.
  - `--color-on-paused`: `#0A0A0A` / `#FFFFFF` (used by #43).
  - `--color-field`: `#63636B` / `#8E8E96`, the input border at rest. 3.3:1 / 3.25:1, so fields pass the 3:1 non-text minimum without focus. Before they used `line` (`#232323` / `#E6E6E6`, ≈1.26:1).
  - `--color-logo-edge`: `#26262B` / `#0A0A0A`. In light the logo tile no longer shows a grey edge.
- **Unchanged:** ground, surface, raised, line, fg, fg-2, fg-disabled, accent, on-accent, done, error.
- **Where they're used:**
  - Session pill (popup + block page): `bg-[color:var(--color-accent)]/12 text-[color:var(--color-accent)]` → `bg-accent-tint text-accent`.
  - Paused pill: `/12` paused → `bg-paused-tint text-paused`. Paused banner: `/8` → `bg-paused-tint`, emphasis `text-paused`.
  - Blocking pill (popup + block page): dot `bg-fg` → **`bg-accent`**; chevron `text-fg-3` → `text-fg-2`.
  - Selected focus preset: `border-fg-2 bg-raised text-fg` → **`border-accent bg-accent-tint text-accent`**. The "min" label becomes `opacity-80` (inherits the button colour) instead of `text-fg-3`.
  - Inputs at rest: `border-line` → `border-field`. Applies to the Sites add field, the session add field, the Empty view, the welcome step-1 field and the block page field.
    - Popup secondary fields (Sites add, session add) focus `fg-3` → `fg-2`, so focus is still visible against the brighter rest border.
    - Empty / welcome / block keep `focus:border-accent`.
  - `row-flash` keyframe starts from `var(--color-accent-tint)` (was `color-mix(accent 14%)`).
  - `Logo`: `border-line` → `border-logo-edge`.
  - Badge (`lib/badge.ts`): strict `#262626`/`#FAFAFA` → **`#FAFAFA`/`#0A0A0A`**; paused "OFF" `#E8B04A` → **`#E8C468`**. Session unchanged (`#A3B8FF`/`#0A0A0A`).
- Kept on purpose (differs from the design):
  - Input placeholder uses fg-3 in light (`#6B6B6B`) rather than the design's `#8C8C8C` (3.1:1 on `#F5F5F5`).
  - Strict on the block page stays inverted (see Deferred).
Why: Amar asked for the v0.2 Dark and Light colours.
Extension work: token values per checklist step 2. Everything else comes with the wholesale file copies.

### #41 · 2026-12-07 · Open-tab chips always show an icon
Port: yes
Files: `popup/views/OpenTabsChips.tsx` → `entrypoints/popup/views/OpenTabsChips.tsx`
Before → After: `OpenTabChip` rendered the tab's `favIconUrl` `<img>`, and a "+" glyph (13px fg-3) when that failed or was missing. So some chips showed "+" and others didn't, which read as "only these are addable". Now it renders `<SiteFavicon domain={host} size={12} tabIconUrl={favIconUrl} />`: the tab's icon, then the local favicon cache (#22), then the letter avatar. The chip also gets `title="Block {host}"`.
Why: Critique: the inconsistent "+" signalled the wrong thing.

### #40 · 2026-12-07 · Block page: pills and footer match the popup
Port: yes
Files: `block/App.tsx` → `entrypoints/block/App.tsx` (JSX strings only; data loading unchanged)
Before → After:
- Pill text `text-[12px]` → `text-[11px]` on all three pills (the popup pill size, #38).
- Strict pill `bg-[color:var(--color-strict)]/10 text-[color:var(--color-strict)]` → `bg-fg text-ground` (#26).
- Footer, session: "Pause is off until your session ends at 1:05am." → "No pausing until your session ends at 1:05am."
- Footer, strict: "Pause and edits are off until 6pm." → "No pausing or removing sites until 6pm."
- The comment above `StatusPill` now notes there's no chevron because nothing opens.
Why: Keeps one pill language and one way of saying "no pausing" across the popup and the block page.

### #39 · 2026-12-07 · Menu: keyboard support
Port: yes
Files: `popup/views/Header.tsx` → `entrypoints/popup/views/Header.tsx`
Before → After:
- Before: the menu closed only on a mousedown outside. No Esc, no arrow keys, focus never moved into it.
- After:
  - The container is `role="menu"` with `aria-label="Blocking options"`; items and confirm buttons are `role="menuitem"`.
  - On open (and when switching to/from the confirm step) focus moves to the first item.
  - ↑/↓ cycle through items (wrapping).
  - Esc closes the menu and refocuses the pill. On the confirm step, Esc goes back to the list.
  - The pill has `aria-haspopup="menu"` and `aria-expanded`.
  - Items get `focus-visible:bg-surface outline-none`.
Why: Critique: the only route to Pause and Strict wasn't usable from the keyboard.

### #38 · 2026-12-07 · Popup type scale 11 / 13 / 24 / 56, plus empty-view details
Port: yes
Files: all `popup/views/*` → `entrypoints/popup/views/*`
Before → After:
- Before: 8 sizes (10, 11, 12, 13, 14, 20, 30, 56), five of them within 4px.
- After: 4 sizes.
  - **11**: eyebrows (10→11, tracking 0.18em→0.14em), pills (12→11), "until" meta (12→11), chips, errors (12→11), counts, hints.
  - **13**: body and actions, including rows (14→13), inputs (14→13), banner (12→13), menu items (12→13), stop-confirm text (12→13), session card text (12→13).
  - **24**: headlines. Empty h2 20/26 → 24/30; Done h2 30/32 → 24/30.
  - **56**: timer.
- Empty view:
  - Input border at rest `border-accent/60` → `border-line` (focus stays accent; it's autofocused, so the accent still shows on open).
  - Errors use `text-error` / `border-error`.
  - Chip label "From your open tabs" → "From open tabs".
  - The footer note sits at the bottom of the fixed-height popup via a `flex-1 min-h-6` spacer.
- The wordmark (14px, shared `Brand`) is treated as part of the logo lockup.
Why: Critique: the small sizes didn't form levels, the two headlines didn't match, the empty input wore its focus colour at rest, and the same chips had two labels.

### #37 · 2026-12-07 · Done: expires after 10 minutes, shows a recap
Port: yes
Files: `popup/views/SessionViews.tsx`, `popup/App.tsx` → extension equivalents; `lib/blocklist.ts`; `popup/state.ts` (contract); extension `background.ts`
Before → After:
- **Expiry.** Before: `justCompleted` only cleared on Done or starting another session, so "SESSION DONE · 12:45am" greeted you the next morning and hid the Sites view until dismissed. After: `isDoneFresh(justCompleted)` (`DONE_TTL_MS` = 10 min) gates the Done view. App also calls `dismissDone()` once it's stale, and ticks every second while it's fresh, so it disappears on time.
- **Recap.** Before: the screen showed only "30 minutes back." and two buttons. After, a recap card (`mt-4 rounded-md bg-surface px-3 py-2.5`) appears under the 24px headline when there's data:
  - 11px fg-3 "You sat down to" + 13px fg intent (only if an intent was set).
  - 13px fg-2 "Held off 3 visits to blocked sites." / "Held off 1 visit to blocked sites." / "No visits to blocked sites."
- Layout: vertically centered in the 440px frame. Buttons unchanged: [Another N] accent, [Done] raised.
- Types: `CompletedSession = Session & { intent?: string | null; blockedVisits?: number }`. `justCompleted` is now `CompletedSession | null`.
- New storage key `sessionVisits` (number).
Why: Critique: a stale celebration blocked the main view, and the payoff screen showed nothing you didn't already know.
Extension work (`background.ts`):
- In `onBeforeNavigate`, after the `selfReloads` early return, if `isSessionActive(stored.session)`, increment `sessionVisits`.
- On `ALARM_NAMES.sessionEnd`, write `justCompleted: { ...session, intent: activeIntentText(stored.sessionIntent, true), blockedVisits: stored.sessionVisits ?? 0 }`, then remove `session`, `sessionIntent`, `sessionVisits`.
- In `state.ts`, `startSession` sets `sessionVisits: 0` and `stopSession` removes it.

### #36 · 2026-12-07 · Stop confirm: no double line, Esc keeps going
Port: yes
Files: `popup/views/SessionViews.tsx` → extension equivalent
Before → After:
- Before: `mt-5 pt-4 border-t border-line`, so the 2px progress track and the divider were two parallel lines 20px apart. Text was 12px. No keyboard handling.
- After:
  - Container `w-full mt-5` (no divider); text 13px.
  - "Keep going" gets `autoFocus`.
  - A window `keydown` listener makes Esc call `onCancel` (keep going).
- Copy unchanged: "Stop now? **18 minutes** were still yours."
Why: Critique: two stacked rules, and no way out except the buttons.

### #35 · 2026-12-07 · Session: "17:37", clearer subline, ringed icons, add a site mid-session
Port: yes
Files: `popup/views/SessionViews.tsx`, `popup/App.tsx` (passes `onAddSite`), `lib/blocklist.ts` (`formatColonTime`), `lib/components.tsx` (`className`, `PlusIcon`) → extension equivalents
Before → After:
- **Timer:** `formatColonTime` "17 : 37" → "17:37" (no spaces; the fallback is "00:00"). The spaced version made Geist Mono 7 cells wide, so minutes and seconds read as two numbers.
- **Subline:** "Blocking until 1:18am" → "Blocking until 1:18am. No pausing." The card's right-side "Pause is off" is gone; it read as "not paused".
- **Icons:** `AvatarRow` keeps a 4px overlap (`-space-x-1`) and adds `className="ring-2 ring-surface"` to each `SiteFavicon`, which now accepts `className` (as does `LetterAvatar`).
- **Card:** `w-full mt-5 rounded-md bg-surface`, row `h-11 pl-3 pr-1.5`.
  - Left: icons + 13px fg-2 "4 sites blocked".
  - Right: "+ Add" (`PlusIcon` 12 + 13px fg-2, hover fg + `bg-raised`, 32px).
  - "+ Add" swaps the card for a form: `p-1.5`, a 32px input (`bg-ground`, 13px, `rounded-sm`, `border-line`, focus fg-3, autofocus, placeholder "Add a site to block...") + 32px raised "Add". Esc cancels; 11px `text-error` under it.
  - On success the card shows "Added x.com" for 2.5s in place of the count.
- Layout: the whole session view is vertically centered in the 440px frame.
- `SessionView` takes `onAddSite: (input) => Promise<string | null>` (`store.addSite`).
Why: Critique: the timer looked broken apart, the icons blurred together, "Pause is off" was ambiguous, and you couldn't add a new distraction mid-session even though adding only tightens blocking (strict mode already allowed it).

### #34 · 2026-12-07 · Focus presets: unit, visible selection, remembered choice
Port: yes
Files: `popup/views/SitesView.tsx`, `popup/App.tsx` → extension equivalents; `lib/blocklist.ts` (`lastDuration` key); `popup/state.ts` (contract)
Before → After:
- Labels "25" / "50" / "90" → "25 min" etc.: mono 13px number + `ml-0.5` 11px fg-3 "min". Buttons `h-[38px] px-2.5` (were fixed `w-11`).
- Selected `bg-raised border-raised text-fg` (a 1.16:1 fill, the weakest possible "on") → `border-fg-2 bg-raised text-fg`. Unselected `border-line text-fg-2`.
- `aria-pressed` on each preset; the row is `role="group" aria-label="Focus length"`.
- The choice persists:
  - Before: it reset to 25 on every popup open.
  - After: picking a preset calls `setLastDuration(m)`, starting a session stores its length, and App uses `pickedDuration ?? store.lastDuration`.
- "until 1:25am" meta 12 → 11px, `tabular-nums`.
Why: Critique: no unit, weak selected state, and the choice was forgotten every time.
Extension work: `lastDuration` storage key (read in `state.ts`, default `DURATION_PRESETS[0].minutes`).

### #33 · 2026-12-07 · Sites: rows (no false hover, keyboard ×, today's count)
Port: yes
Files: `popup/views/SitesView.tsx` → extension equivalent; `popup/state.ts` (contract: `visitsToday`)
Before → After:
- Row `h-[42px] … hover:bg-raised` → `h-10` with **no hover fill** (the row itself was never clickable).
- Favicon 18 → 16px; domain 14 → 13px.
- × button: still `opacity-0 group-hover:opacity-100`, now also `focus-visible:opacity-100`, so keyboard users can see it.
- Today's count: 11px fg-3 "3 today" from `visitsToday[domain]` when > 0.
  - It sits in the same slot as the × (`ml-auto relative h-6 min-w-6`, × is `absolute right-0`).
  - Hover or focus swaps them (`group-hover:invisible group-focus-within:invisible`).
  - In strict: count + 13px lock, no ×.
Why: Critique: the hover fill promised a click that did nothing, the × was invisible to keyboard users, and the visit counts the extension already collects were never shown.
Extension work: `visitsToday` from `dailyCounts` filtered to `todayKey()` (`state.ts`).

### #32 · 2026-12-07 · Sites: new sites at the top, undo for removals
Port: yes
Files: `popup/views/SitesView.tsx` → extension equivalent; `only-blocker.css` → `assets/tailwind.css` (`row-flash`); `popup/state.ts` (contract: prepend + `restoreSite`)
Before → After:
- **Order:** `addSite` / `addDomainDirect` appended (`[...blocklist, d]`), so with more than 6 sites the new row landed below the fold, and chip clicks looked like nothing happened. Now they prepend (`[d, ...blocklist]`).
- **Feedback:** SitesView scrolls the list to the top and gives that row `animate-[row-flash_1200ms_var(--ease-out-custom)]` (an accent 14% tint fading to transparent).
- **Undo:**
  - Before: removing was one hover-click with no undo.
  - After, a toast (`absolute left-3 right-3 bottom-3 h-9`, `bg-raised border-line rounded-md shadow`, fade-up 200ms, `role="status"`):
    - 13px fg-2 "Removed **youtube.com**" + accent "Undo".
    - Lasts 5s (`UNDO_MS`).
    - Undo calls `restoreSite(domain, index)`, which puts it back at its old position, then flashes it.
Why: Critique: new sites appeared out of view with no confirmation, and the cheapest way to unblock had no undo.
Extension work:
- `state.ts`: prepend in both add functions; add `restoreSite`.
- `tailwind.css`: add `@keyframes row-flash` (copy from `only-blocker.css`).

### #31 · 2026-12-07 · Sites: two zones, one scroll area
Port: yes
Files: `popup/views/SitesView.tsx`, `popup/views/OpenTabsChips.tsx` → extension equivalents
Before → After:
- **Before:** five stacked bands with four full-width dividers and three eyebrows (Focus / Add / From open tabs / Blocked). The list came last, capped by its own `max-h-[260px] overflow-y-auto`. With chips, the popup went past 600px and scrolled around the list's own scroll.
- **After**, root `relative flex-1 min-h-0 flex flex-col`:
  1. Paused banner (if paused).
  2. Focus row (`shrink-0`, `border-b`).
  3. **Blocked section** (`flex-1 min-h-0 flex flex-col pt-4`):
     - Header: "BLOCKED" eyebrow + mono count.
     - 36px add form: `h-9` input, 13px, `border-line`, focus fg-3, **no autofocus** (most opens are to start focus or check state), + raised Add.
     - Error line.
     - Inline chips: "Open tabs" 11px label + up to `INLINE_LIMIT` = 3 chips + "+N more" (expands, up to 8).
     - The list: `flex-1 min-h-0 overflow-y-auto px-2 pt-2 pb-2`, the only scroll area.
  4. Strict note (if strict).
- The list fades whichever edge has hidden rows: a `mask-image` gradient driven by `useScrollEdges` (scroll + ResizeObserver).
Why: Critique: equal-weight bands, the list cut first, nested scrolling past Chrome's cap, and no cue that the list scrolls.

### #30 · 2026-12-07 · Popup frame: stable size, crossfades, no empty-state flash
Port: yes
Files: `popup/App.tsx` → `entrypoints/popup/App.tsx`; `popup/state.ts` (contract: `ready`)
Before → After:
- **Size:** `<main>` was `w-[360px]`, sized to content: 209px (Done) to 611px (past Chrome's 600px cap), so the window jumped on every state change. Now `relative w-[360px] min-h-[440px] max-h-[600px] flex flex-col`; views fill it with `flex-1 min-h-0`. Measured: 440–600px; only the list scrolls.
- **Transitions:** the view wrapper is keyed by view and fades in (`animate-[fade-in_180ms_var(--ease-out-custom)]`) when the view changes. The first paint doesn't animate. A ref keeps the class for the life of that view, so ticks and storage events can't cut it short.
- **Loading:** `BlockerStore.ready`. `<main>` renders empty (same frame) until storage has loaded.
  - In the extension the store started with `blocklist: []`, so the Empty view ("Add the site that steals your time.") flashed on every open before storage resolved.
  - The craft mock is always ready.
- **Ticking:** App ticks every second while a session, strict, pause or a fresh Done screen is on screen (before: only session/strict).
Why: Critique: the window resized under the cursor, there was no motion at all, and the popup overflowed Chrome's cap. The flash was found while porting this.
Extension work: `ready` in `state.ts` (set after the first `chrome.storage.local.get` resolves).

### #29 · 2026-12-07 · Header: Schedules removed, fixed height, one pill rule
Port: yes
Files: `popup/views/Header.tsx`, `popup/App.tsx`, `popup/types.ts` → extension equivalents
Before → After:
- **Tabs:** "Sites | Schedules" removed, along with `SchedulesPlaceholder` in App and the `Tab` type. Half the navigation was a "coming next" dead end, and "Sites" stayed highlighted over timer screens.
- **Brand:** the header now shows `Brand size={22}` **with** the wordmark.
- **Height:** row `flex items-center justify-between h-[52px] px-4`. The pill sits in a `flex` wrapper. Before, the block-level wrapper put the pill on a text baseline: 52.5px with "Blocking" vs 49.5px with other pills, and the Blocking pill sat 1.7px low.
- **Pill rule:** a chevron (12px fg-3 `ChevronDownIcon`) means the pill opens a menu. Only the plain Blocking pill has one (and `pr-2`).
  - Paused: before, clicking it resumed immediately. Now it's a plain label; the banner has "Resume now".
  - In session and Strict stay plain labels.
- **Empty list:** no pill at all. Before it said "Blocking" with nothing blocked and offered Pause/Strict.
- **Menu availability:** the menu closes automatically when it stops being available (`menuAvailable` in App).
Why: Critique: one pill had three behaviours with nothing to signal them, there was a fake status, a placeholder tab, and the header jumped 3px between states.
Extension work: delete `export type Tab` from `entrypoints/popup/types.ts` (keep its `OpenTab` re-export).

### #28 · 2026-12-07 · Toolbar badge shows state without opening the popup
Port: yes
Files: `lib/badge.ts` (new) → `lib/badge.ts`; extension `background.ts`; `lib/blocklist.ts` (`ALARM_NAMES.badgeTick`)
Before → After: the extension never set a badge, icon or title, so paused, in session and strict all looked the same in the toolbar. Now `badgeFor({ blocklistCount, session, strict, pausedUntil })` returns `{ text, background, color } | null`:
- Session: minutes left, `Math.ceil` ("18"), on `#A3B8FF`, text `#0A0A0A`.
- Strict: "4h" (`ceil` hours when ≥ 60 min) or "47m", on `#262626`, text `#FAFAFA`.
- Paused (and the list isn't empty): "OFF" on `#E8B04A`, text `#0A0A0A`.
- Plain blocking, or nothing to block: no badge.

Colours are literal hex because the badge sits on Chrome's toolbar, not on the popup theme. In craft, a mock toolbar strip above the popup renders it (#21).
Why: Critique: the always-visible surface carried no state.
Extension work (`background.ts`):
- `updateBadge()` reads the four keys and calls `chrome.action.setBadgeText({ text: badge?.text ?? '' })`. When there's a badge it also calls `setBadgeBackgroundColor({ color })` and `setBadgeTextColor({ color })` (Chrome 110+).
- Call it from `onInstalled`, `onStartup`, every `storage.onChanged`, and `ALARM_NAMES.badgeTick`.
- In `syncAlarms`, create `badgeTick` with `periodInMinutes: 1` while a session, strict or pause is active; otherwise clear it.

### #27 · 2026-12-07 · Paused gets its own colour (amber)
Port: yes
Files: `only-blocker.css` → `assets/tailwind.css`; `popup/views/SitesView.tsx`, `popup/views/Header.tsx`
Before → After:
- **Token:** `--color-paused` dark `#A3A3A3` (identical to fg-2) → `#E8B04A` (10.1:1 on ground). Light `#6B6B6B` → `#9A6300` (5.05:1 on white). Before, light-mode emphasis was *lighter* than the body text.
- **Banner:** `bg-paused/5` → `/8`.
  - Copy "**Sites are open.** Blocking stays off until you resume." (12px, wrapped with an orphan) → "**Sites are open** until 1:13am." (13px, one line). "Sites are open" is in paused colour, medium.
  - Button "Resume" (12px) → "Resume now" (13px, 28px tall).
  - Layout `items-start` → `items-center`, `py-3` → `py-2.5`.
- **Pill:** paused/10 → paused/12, "Paused" → "Paused · 12:40" (`formatTimeRemaining`, `tabular-nums`).
Why: Critique: the one state where nothing is blocked was the quietest state in the popup.
Extension work: update the token in `@theme` and in **both** light blocks.

### #26 · 2026-12-07 · Strict looks "locked in", not like an error
Port: yes
Files: `only-blocker.css` → `assets/tailwind.css`; `popup/views/Header.tsx`, `popup/views/SitesView.tsx`, `block/App.tsx` (#40)
Before → After:
- **Token:** `--color-strict` (`#F2555A` dark / `#C62828` light) was one step from error red (`#F27272`), so a commitment you chose read as a fault. The token is **removed**.
- **Pill:** strict red → `bg-fg text-ground` + lock, "Strict until 5am" (white pill on dark, black on light).
- **Note at the bottom of Sites:**
  - Before: 12px "Strict until 4:47am. No pause, no edits. Adding sites still works." It repeated the pill's time and wrapped "works." onto its own line.
  - After: 11px fg-2 with a 12px lock: "Locked in. No pausing or removing sites." Adding is visibly still available.
Why: Critique: error colour on a deliberate choice, a repeated end time, and an orphaned line.
Extension work: delete `--color-strict` from `@theme` and both light blocks. Nothing else references it after #40.

### #25 · 2026-12-07 · Strict: end times up front, a confirm step, honest "until midnight"
Port: yes
Files: `popup/views/Header.tsx` → extension equivalent; `lib/blocklist.ts` (`STRICT_PRESETS`, `strictUntil`, `formatDurationShort`)
Before → After:
- **Before:** one 220px menu (12px rows): "Pause blocking", divider, "Strict for 1 hour" / "Strict for 4 hours" / "Strict until midnight". Each strict row committed instantly, with no end time shown and no explanation until after. "Until midnight" after 00:00 meant about 23.5 hours.
- **After:** a 248px menu, `top-[46px]`, in two labelled groups (11px uppercase, tracking 0.14em, fg-3).
  - **LOCK IN**: lock-icon rows (32px, 13px) labelled `STRICT_PRESETS` "1 hour" / "4 hours" / "Until midnight", each with 11px fg-3 meta on the right:
    - "until 2am" for timed presets.
    - For "Until midnight", how long it really is, from `formatDurationShort(strictUntil(null) - now)`: "6h 13m", or "22h 59m" just after midnight.
  - Clicking a strict row swaps the card to a **confirm step** (`p-3`):
    - "Lock until 5am?" (13px medium fg).
    - "No pausing and no removing sites for 4h. You can still add sites." (11px fg-2).
    - [Lock it] (`h-8 px-3 bg-fg text-ground`, 13px medium) and Cancel (13px fg-2 text; returns to the list).
  - **TAKE A BREAK**: see #23.
- New helpers in `lib/blocklist.ts`:
  - `strictUntil(ms)`: `null` → next midnight, else now + ms.
  - `formatDurationShort(ms)`: "45m" / "4h" / "23h 30m".
- `startStrict` now refuses an empty blocklist.
Why: Critique: the one action you can't undo started on a single click, the most consequential option hid its real length, and Pause and Strict sat in one undifferentiated list.
Extension work: `state.ts` `startStrict` uses `strictUntil(ms)` and guards against an empty list.

### #24 · 2026-12-07 · Start focus works while paused
Port: yes
Files: `popup/views/SitesView.tsx` → extension equivalent; `popup/state.ts` (contract)
Before → After:
- Before: `FocusRow` had `disabled={props.isPaused}`; the button was greyed out with no explanation.
- After: the button is never disabled. `startSession` removes `pausedUntil`, so starting a session ends the pause.

The background already blocked during a session regardless of pause (`shouldBlock = sessionActive || …`), so the disable was never needed.
Why: Critique: someone trying to recommit had to find Resume first.
Extension work: `state.ts` `startSession` removes `STORAGE_KEYS.pausedUntil`.

### #23 · 2026-12-07 · Pause is time-boxed and ends on its own
Port: yes
Files: `popup/views/Header.tsx`, `popup/views/SitesView.tsx`, `popup/App.tsx` → extension equivalents; `lib/blocklist.ts`; `popup/state.ts` (contract); extension `background.ts`
Before → After:
- **Before:** "Pause blocking" set `isPaused: true` with no end. Blocking stayed off until someone remembered to resume.
- **After:**
  - Menu group **TAKE A BREAK**: `PAUSE_PRESETS` "5 minutes" / "15 minutes" / "30 minutes", each with meta "until 1:05am". Clicking calls `pauseFor(ms)` immediately.
  - Storage key `isPaused` (boolean) is replaced by `pausedUntil` (epoch ms).
  - `isPauseActive(pausedUntil)` derives the paused state.
  - `resume()` removes `pausedUntil`.
  - The pill shows the time left (#27), the banner shows the end time, and the badge shows "OFF" (#28).
  - When the time runs out, blocking returns by itself.
- `ALARM_NAMES.pauseEnd` = `'pause-end'` is in `lib/blocklist.ts`.
Why: Critique: an open-ended pause is the main leak in any blocker.
Extension work:
- `state.ts`: `pauseFor` / `resume`; drop `setPaused` and `isPaused`.
- `background.ts`:
  - Compute `shouldBlock` with `!isPauseActive(stored.pausedUntil)` in `syncRules` and `onBeforeNavigate`.
  - `syncAlarms` manages a `pauseEnd` alarm at `pausedUntil`; on it, remove `pausedUntil`.
  - React to `pausedUntil` in `onChanged` (rules + alarms).
  - Remove the legacy `isPaused` key on install/update.

### #22 · 2026-12-07 · Favicons come from Chrome's local cache, not Google
Port: yes
Files: `lib/components.tsx` → `lib/components.tsx`; extension `wxt.config.ts`
Before → After:
- **Before:** `SiteFavicon` loaded `https://www.google.com/s2/favicons?domain=…` for every blocked site on every popup open, including the session icons and the welcome/block pages. That sent the whole blocklist to Google, against the welcome page's "Everything stays on this device. No account, no tracking."
- **After:** sources are tab icon → `faviconUrl(domain, size)` → letter avatar.
  - Inside the extension (`chrome.runtime.id` exists), `faviconUrl` returns `chrome.runtime.getURL('/_favicon/?pageUrl=https://<domain>&size=<2×>')`, which reads Chrome's local favicon cache with no network request.
  - Outside the extension (the craft stage) it falls back to s2 so captures show real icons; the extension never takes that branch.
  - `chrome` is reached through `globalThis` with a small local type, so craft (no `@types/chrome`) compiles.
Why: Critique: privacy promise broken; this also matters for the store's privacy disclosure.
Extension work: add `'favicon'` to `permissions` in `wxt.config.ts`. Known limitation: `_favicon` returns a generic globe for never-visited domains (it doesn't error), so the letter avatar won't appear for those.

### #21 · 2026-12-07 · Stage: popup scenes for this round + toolbar badge mock
Port: no (craft-only)
Files: `stage.tsx`
Before → After:
- **Seeds:** the base seed drops `isPaused` and adds `pausedUntil: null`, `lastDuration: 25`, `visitsToday: { "x.com": 3, "reddit.com": 1 }`.
- **Popup scenes:**
  - Empty, Sites.
  - **Long list** (10 sites, including a long subdomain).
  - **Paused** (12:40 left).
  - **Menu** (`initialMenu: "open"`) and **Strict confirm** (`initialMenu: "confirm-strict"`, the 4-hour preset).
  - Strict, Session (with intent), Stop confirm.
  - **Done** (intent + `blockedVisits: 3`).
  - "Schedules" removed.
- **Toolbar badge mock:** `PopupApp` gets `onBadge` through `SceneCtx`. A `ToolbarStrip` (360px, 36px, puzzle icon + the Only Blocker icon with the badge at its bottom-right) sits above the popup and renders the live badge.
Why: Every new state can be reviewed and captured, including the toolbar badge, which has no popup surface of its own.

### #20 · 2026-12-02 · Stage: scenes for the reworked pages
Port: no (craft-only)
Files: `stage.tsx`
Before → After:
- Welcome scenes: "Welcome" → "Step 1" and "Step 2". `WelcomeApp` gets `openTabs={OPEN_TABS}`, `initialAdded`, `onTry`.
- Block scenes: "First try" → "First visit". Added "Strict" (instagram.com, tryCount 2, strict until now+3h). Every block seed now has `strict`.
- Popup "Session" scene seeds `intent: "Reply to the design review thread"`.
- `Scene.render` takes a `SceneCtx` (`tryDomain`, `onTry`). Welcome "Try it" calls `onTry(domain)`, which switches to the "blocked" scene with that domain. Picking any scene from the bar clears `tryDomain`.
Why: Every new state can be pulled up for review and capture, and the welcome → block hand-off can be recorded as one flow.

### #19 · 2026-12-02 · Popup: the intent shows in the session view
Port: yes
Files: `popup/views/SessionViews.tsx` → `entrypoints/popup/views/SessionViews.tsx`; `popup/App.tsx` → `entrypoints/popup/App.tsx` (one prop); mock `popup/state.ts` (reference only)
Before → After:
- `SessionView` takes `intent: string | null`.
- When set, it renders a line right after "Blocking until h:mmam": `mt-3 max-w-[300px] text-center text-[13px] leading-[18px] text-fg line-clamp-2 break-words`. The text is shown as typed.
- App passes `intent={store.intent}`.
- `BlockerStore` gains `intent: string | null`.
- Stopping a session clears the intent (before: only the session-end alarm cleared it).
Why: Critique: the answer on the block page went nowhere. Now what you wrote follows you into the popup for the whole session.
Extension work:
- `state.ts`: read `STORAGE_KEYS.sessionIntent` on mount, expose `intent: activeIntentText(stored, isSessionActive(session))`, and update it in the `onChanged` listener.
- `state.ts`: `stopSession` also removes it: `chrome.storage.local.remove([STORAGE_KEYS.session, STORAGE_KEYS.sessionIntent])`.

### #18 · 2026-12-02 · Block: "Edit blocklist" no longer fails silently
Port: yes (extension-only behavior; craft button is a no-op)
Files: `block/App.tsx` (comment only) → `entrypoints/block/App.tsx`
Before → After: `chrome.action.openPopup().catch(() => {})`, so a missing API or a rejection did nothing. Now, if `chrome.action?.openPopup` is missing or rejects, it falls back to `chrome.tabs.create({ url: chrome.runtime.getURL('/popup.html') })`. Label and style are unchanged apart from the fg-3 token (#04).
Why: Critique: a button that sometimes does nothing reads as broken.
Extension work: as described. `popup.html` in a full tab renders the 360px popup at the top-left. That's acceptable for a fallback; revisit if it shows up often.

### #17 · 2026-12-02 · Block: visit count only counts real visits
Port: yes (extension-only, `background.ts`)
Files: none in craft → `entrypoints/background.ts`
Before → After: `reloadBlockedTabsInFocusedWindow()` reloads open tabs on blocked domains when a session or strict mode starts. Each reload fired `onBeforeNavigate` → `bumpDailyCount`, so starting a session added "visits" the user never made. Now the reloaded tab ids are remembered and their next navigation isn't counted:
```ts
const selfReloads = new Set<number>();
// in reloadBlockedTabsInFocusedWindow, before chrome.tabs.reload(tab.id):
selfReloads.add(tab.id);
// in onBeforeNavigate, after the `matched` check and the blockedFrom_ write:
if (selfReloads.delete(details.tabId)) return; // still redirected, not counted
void bumpDailyCount(matched);
```
Keep the `blockedFrom_<tabId>` write *before* the early return, so the block page still knows the domain.
Why: Critique: the counter overcounted, and with #16 it decides when the count appears at all.

### #16 · 2026-12-02 · Block: visit count moves into the eyebrow, from the 3rd visit
Port: yes
Files: `block/App.tsx` → `entrypoints/block/App.tsx`
Before → After:
- Before: the footer-left showed, whenever tryCount > 0, a 28px Geist Mono ordinal ("1st") + 13px fg-2 "time you've tried x.com today."
- After: the footer no longer shows the count. The eyebrow becomes `Blocked · {domain} · {nth} visit today` when `tryCount >= SHOW_COUNT_FROM` (3), e.g. "BLOCKED · YOUTUBE.COM · 3RD VISIT TODAY". On visits 1–2 it's just "BLOCKED · X.COM".
- Same eyebrow style (12px, uppercase via CSS; the explicit `toUpperCase()` was dropped).
Why: Critique: "tried" framed the visit as getting away with something, and the big ordinal was a tally that grew loudest when the user felt worst, against "No shame, just space". Shown as neutral metadata, and only once it's a pattern.

### #15 · 2026-12-02 · Block: the page says what kind of block this is
Port: yes
Files: `block/App.tsx` → `entrypoints/block/App.tsx`
Before → After:
- Header pill. Before: only during a session, an accent pill with a dot, "Focus ends in 17 : 34" (spaced colon, proportional digits, so its width changed every second). After: always shown, using the popup header pill's exact classes:
  - Session: lock icon + "In session · 17:34" (`formatTimeRemaining`, `tabular-nums`).
  - Strict: strict-red pill + lock + "Strict until 6pm".
  - Default: outline "● Blocking".
- Footer-left (12px fg-2), new, one sentence by type:
  - Session: "Pause is off until your session ends at 1:05am."
  - Strict: "Pause and edits are off until 6pm."
  - Default: "Blocking stays on until you pause it." (mirrors the popup's paused banner, "Blocking stays off until you resume.")
- Priority: session > strict > default, same as the popup header.
Why: Critique: strict mode and always-on blocking (the most common case) gave no information, so a 20-minute wall and a permanent one looked the same. The two "in session" pills (popup vs block page) also didn't match.
Extension work: the block page must also load `STORAGE_KEYS.strictMode` on mount and listen for its changes (same pattern as `session`).

### #14 · 2026-12-02 · Block: boxed input with a Save button replaces the underline input
Port: yes
Files: `block/App.tsx` → `entrypoints/block/App.tsx`
Before → After:
- Before: an underline-only input (`bg-transparent border-b border-line pb-2 text-[18px]`, accent bottom border on focus) with "Press Enter to save" hints. At rest, the underline was `#232323` on `#0A0A0A` = 1.26:1, effectively invisible once focus left.
- After: the shared form pattern: 52px `bg-surface` input with 18px text and a `border-line` border (focus accent), placeholder "Type it out...", `maxLength` 80, aria-label "What did you sit down to do?", plus a 52px "Save" button (accent when there's text, disabled look when empty).
- Hints are rewritten (see #12). In edit mode the hint is "Enter saves. Esc cancels.", and Esc cancels.
Why: Critique: the field disappeared without focus, and full-page surfaces used two input styles. Now the popup, welcome and block page share one input style. The surface fill + placeholder + button identify the field even though the 1px border itself is still below 3:1.

### #13 · 2026-12-02 · Block: the saved intent becomes the hero, with a way out
Port: yes
Files: `block/App.tsx` → `entrypoints/block/App.tsx`
Before → After:
- Before: the saved intent rendered as an 18px button-styled-as-text under the 64px question. Clicking it moved the text into the input *and deleted it from storage* immediately. The only other control on the page was "Edit blocklist".
- After, with a saved intent, the question is replaced by:
  - "You sat down to" (18px fg-2, mb-2).
  - The intent: 40/46px semibold, tracking -0.03em, `text-balance`, `break-words`, mb-10.
  - Actions, gap-5:
    - "Close tab": accent, 46px, px-5, 14px medium.
    - "Edit": 14px fg-2 text button. Prefills the input; nothing changes in storage until Save; Esc or no save leaves the old intent intact.
    - "Clear": same style. Removes the intent and returns to the question.
  - Lifetime note (12px fg-3, mt-4): "Kept until your session ends." or "Kept for the rest of today."
- Swapping between ask and saved states fades up 300ms (not on first render).
Why: Critique: the user's own words are the most persuasive thing the page can show, but they were 28% the size of the question. The page had no exit except the path toward unblocking, and the hint promised a "clear" that didn't exist.
Extension work:
- Close tab: `chrome.tabs.getCurrent().then((t) => t?.id && chrome.tabs.remove(t.id))`. This works however the tab was opened; this tab came from the user's own navigation, not from script.
- Clear: `chrome.storage.local.remove(STORAGE_KEYS.sessionIntent)`.
- Edit: no storage write until Save.

### #12 · 2026-12-02 · Block: one meaning for the intent (question copy + lifetime)
Port: yes
Files: `block/App.tsx` → `entrypoints/block/App.tsx`; `lib/blocklist.ts` → `lib/blocklist.ts`
Before → After:
- h1 "What did you come / here to do?" → **"What did you / sit down to do?"**
- Storage: `sessionIntent: string`, kept "until you clear it" outside sessions (so Monday's answer showed on Thursday) → `sessionIntent: Intent` where `Intent = { text: string; date: string }` (`date` = `todayKey()` at save).
  - It's shown while a session runs, or on the day it was written. After that it's ignored.
  - It's still removed at session end (existing alarm) and now on manual stop (#19).
- New helper in `lib/blocklist.ts`: `activeIntentText(intent, sessionActive)` returns the text or null. It also accepts the old plain-string format and treats it as session-only, so no storage migration is needed.
- Hints (12px fg-3):
  - "Press Enter to save. We'll keep it until you clear it." → "We'll keep it here for the rest of today."
  - "Press Enter. We'll hold onto it until the session ends." → "We'll keep it here until your session ends."
  - The old saved-state hints ("Saved. Click to edit." / "Saved for this session. Click to edit.") are replaced by #13's note.
- The intent is one value across all blocked sites, which now matches the question: it's about what you sat down to do, not why you came to this site.
Why: Critique: "come here" asked about *this site*, while storage kept one global value forever. An answer typed on x.com showed up on youtube.com days later as your reason for being there.
Extension work: the block page loads the intent with `activeIntentText(stored.sessionIntent, isSessionActive(stored.session))` and saves `{ text, date: todayKey() }`. Its `onChanged` listener should re-resolve through the same helper.

### #11 · 2026-12-02 · Welcome: form details and corner cleanup
Port: yes
Files: `welcome/App.tsx` → `entrypoints/welcome/App.tsx`
Before → After:
- Label: 13px mb-2 → 14px mb-3, now linked with `htmlFor="first-site"`.
- Input: 46px, 15px text → 52px, 18px text, `min-w-0`. Placeholder "youtube.com" unchanged.
- Add button: 46px → 52px. Always enabled (empty submit silently returned) → disabled look until there's non-space text.
- Privacy line moves from the footer-left to directly under the input (mt-3, 12px fg-3): "Everything stays on this device. No account, no tracking." An error replaces it in `text-error`, so the error and the reassurance share one slot.
- "Takes ten seconds." (footer-right) removed.
- The footer element removed entirely.
- Pin hint removed from the header in step 1 (now step 2, #09).
Why: Critique: four corners held four messages about 600px from the column. The trust line was the dimmest text and furthest from where hesitation happens. "Takes ten seconds" reassured a form in the opposite corner. The empty submit gave no feedback. The small sizes (11/12/13/14/15) didn't form levels.

### #10 · 2026-12-02 · Welcome: suggestions from open tabs
Port: yes
Files: `welcome/App.tsx` → `entrypoints/welcome/App.tsx`
Before → After: none → under the form (mt-10), only when there are open tabs:
- 12px fg-2 "Or pick one of your open tabs", then up to 6 chips (`flex-wrap gap-2`).
- Chip: `inline-flex items-center gap-2 h-9 pl-2.5 pr-3 rounded-md bg-surface border border-line text-[14px] text-fg-2 hover:text-fg hover:bg-raised`, 16px `SiteFavicon` (uses the tab's favicon, falls back to s2, then the letter avatar).
- Click = add that domain immediately and go to step 2.
- This chip is bigger than the popup's `OpenTabChip` (24px/11px) on purpose: it sits on a 64px-headline page.
Why: Critique: the popup's empty state suggested open tabs, but the welcome page, where the user has the least context, made them type from memory.
Extension work: `const openTabs = useOpenTabs();` in the welcome App instead of the prop. Recommended: move `entrypoints/popup/useOpenTabs.ts` to `lib/useOpenTabs.ts` and import it from both. It already filters out non-http(s) tabs, so the welcome tab itself is excluded. No new permission is needed (`host_permissions: <all_urls>` exposes tab URLs).

### #09 · 2026-12-02 · Welcome: pinning becomes step 2
Port: yes
Files: `welcome/App.tsx` → `entrypoints/welcome/App.tsx`; `lib/components.tsx` (icons, #05)
Before → After:
- Before: a 12px fg-2 note in the header-right, `max-w-[220px]`, right-aligned: "Pin it from the puzzle icon so it's one click away." It wrapped with a "click away." orphan.
- After, in step 2:
  - Label (14px fg medium): "Now pin it, so focus sessions are one click away."
  - A steps card (`rounded-lg border border-line bg-surface`, 14px fg-2) with two 48px rows (`h-12 px-4 gap-3`, second row `border-t border-line`), each led by a 12px mono fg-3 number:
    - "1 Click [PuzzleIcon 16px, fg] in Chrome's toolbar, top right."
    - "2 Click [PinIcon 16px, fg] next to Only Blocker."
  - Header-right callout, step 2 only, fades in 300ms: 12px fg-2 "The puzzle icon is up here" + `ArrowUpRightIcon` 16px. It points at the extensions button, which sits above the page's top-right in Chrome.
Why: Critique: the popup is the whole product, the toolbar is the only way in, and the instruction to pin was the least visible text on the page.

### #08 · 2026-12-02 · Welcome: a success step replaces the auto-close
Port: yes
Files: `welcome/App.tsx` → `entrypoints/welcome/App.tsx`
Before → After:
- Before: after Add, the button showed "Added" at `opacity-60` (looked disabled), then `window.close()` ran after 800ms. No confirmation of what was blocked or what happens next.
- After, the column swaps (fade-up 300ms) to step 2:
  - Eyebrow "STEP 2 OF 2".
  - h1 "Blocked." (64px).
  - Domain row (18px): 20px favicon + domain + "Undo" (14px fg-3). Undo returns to step 1 with the input empty.
  - 14px fg-2: "New visits open a quiet page instead. Tabs you already have open aren't touched."
  - The pin step (#09).
  - Actions:
    - "Try it: open {domain}" + 14px arrow icon: accent, 46px, an `<a href="https://{domain}" target="_blank" rel="noreferrer">`. It lands on the block page, so the user sees the product work once.
    - "Done": raised, 46px. Closes the tab.
- The "Added"/disabled state is gone.
Why: Critique: the tab vanished before the reward. The user never saw a block, the pin note left with the tab, and a disappearing tab reads as a crash. Adding a site doesn't affect tabs already open, so the copy says so instead of leaving the user to think it's broken.
Extension work:
- Add: append to `STORAGE_KEYS.blocklist` (existing code). Remember whether the domain was already there.
- Undo: remove it, only if this page added it.
- Done: `window.close()` (the tab was opened by `chrome.tabs.create` on install).
- Try it: plain link. Drop the craft-only `onTry` prop and its `onClick`.

### #07 · 2026-12-02 · Welcome: step labels replace "WELCOME"
Port: yes
Files: `welcome/App.tsx` → `entrypoints/welcome/App.tsx`
Before → After: 11px fg-3 "WELCOME" → 12px fg-3 "STEP 1 OF 2" / "STEP 2 OF 2" (`StepLabel`, uppercase, tracking 0.18em, semibold, mb-5).
Why: Critique: "WELCOME" said what the context already says. The eyebrow now sets expectations: two short steps.

### #06 · 2026-12-02 · Full pages: shared shell (centering, header, motion)
Port: yes
Files: `welcome/App.tsx`, `block/App.tsx` → `entrypoints/welcome/App.tsx`, `entrypoints/block/App.tsx`
Before → After:
- Content column `max-w-[720px]` → `max-w-[560px]` on both pages. Content was ~560px wide, left-aligned in a 720px box, so it sat ~80px left of center (welcome content x≈596–1156 vs viewport center ≈956 on a 1912px window).
- Welcome header `items-start` → `items-center`. Brand 24px → 22px. Both pages now share the identical header.
- All animations `ease-out` → `var(--ease-out-custom)`: page fade-in 250ms, column fade-up 400ms, new state swaps 300ms.
- `motion-reduce:animate-none` added to every animation.
Why: Critique: the off-center column, two header specs for one shell, and a motion token that existed but went unused.

### #05 · 2026-12-02 · Shared components: wordmark size and three icons
Port: yes
Files: `lib/components.tsx` → `lib/components.tsx`
Before → After:
- `Brand` wordmark "Only Blocker": 15px → 14px. Only visible on the welcome/block pages; the popup renders `Brand` with `showText={false}`.
- New icons, same family as the rest (24-viewBox, stroke 1.5, round caps/joins, `shrink-0`, `aria-hidden`):
  - `PuzzleIcon` (Chrome extensions button)
  - `PinIcon`
  - `ArrowUpRightIcon`
Why: The wordmark joins the 12/14/18/64 scale. The icons are for #08–#09.

### #04 · 2026-12-02 · Token: fg-3 passes AA contrast
Port: yes
Files: `only-blocker.css` → `assets/tailwind.css`
Before → After:
- Dark fg-3 `#737373` (4.17:1 on `#0A0A0A`) → `#808080` (5.0:1).
- Light fg-3 `#8A8A8A` (3.45:1 on white) → `#737373` (4.74:1).
- fg-2 is untouched, so the tiers stay distinct (dark 8.8 vs 5.0).
Why: Critique: fg-3 carried readable text (eyebrows, hints, the privacy line, "Edit blocklist") below the 4.5:1 AA minimum.
Note: this also brightens fg-3 everywhere in the popup: placeholders, "until 1:12am", the Blocked count, "+N more", lock/close icons in rows, menu icons, the empty-view footer, the schedules clock, "FOCUS · N MIN", "Pause is off" and the session-done time. That's intended; the popup critique may adjust it further.
Extension work: update fg-3 in `@theme` and in **both** light blocks (`@media (prefers-color-scheme: light)` and `:root[data-theme='light']`).

### #03 · 2026-12-02 · Welcome + block pages added to the stage
Port: no (craft-only)
Files: `welcome/App.tsx`, `block/App.tsx` (copies, adapted as in the file map), `browser-frame.tsx`, `stage.tsx`, `only-blocker.css` (`.ob-viewport` rule)
What: Copied the welcome and block pages from `f1d4b1e` with no visual changes. The bar gained a Popup / Welcome / Blocked page switch. The pages render in a Chrome-like window: tab strip, omnibox `chrome-extension://<id>/welcome.html|block.html`, and a 1280×800 viewport (store screenshot size) scaled down to fit.
Why: These pages are store screenshots too, and they're being reworked alongside the popup.

### #02 · 2026-12-02 · Stage reset button
Port: no (craft-only)
Files: `stage.tsx`
What: A Reset button in the stage bar (styled like the popup's Resume button) remounts the current scene with a fresh seed.
Why: Lets you get back to a clean state after interacting with a surface.

### #01 · 2026-12-02 · Initial copy into craft
Port: no (craft-only)
Files: everything under `src/app/blocker-ui/`; `src/app/globals.css` (+1 `@import` line)
What: Copied the popup from extension commit `f1d4b1e`. Replaced chrome.storage/chrome.tabs with a seeded mock. Added a scene switcher, a light/dark toggle, `?scene=&theme=` URL params, and H to hide the bar.
Why: Lets the UI be iterated on, captured and animated outside the extension.
