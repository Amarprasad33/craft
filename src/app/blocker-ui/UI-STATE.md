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
- Last ported entry: **none**.
- Pending `Port: yes` entries: **#04 to #19**.

---

## File map (craft → extension)

"Copy wholesale" means the craft file can replace the extension file as-is.
The only edit is turning relative `../lib/...` / `../../lib/...` imports back
into `@/lib/...`.

| craft (`src/app/blocker-ui/`) | extension | How to port |
|---|---|---|
| `popup/views/Header.tsx` | `entrypoints/popup/views/Header.tsx` | copy wholesale |
| `popup/views/SitesView.tsx` | `entrypoints/popup/views/SitesView.tsx` | copy wholesale |
| `popup/views/EmptyView.tsx` | `entrypoints/popup/views/EmptyView.tsx` | copy wholesale |
| `popup/views/OpenTabsChips.tsx` | `entrypoints/popup/views/OpenTabsChips.tsx` | copy wholesale |
| `popup/views/SessionViews.tsx` | `entrypoints/popup/views/SessionViews.tsx` | copy wholesale (has `intent` prop since #19) |
| `popup/types.ts` | `entrypoints/popup/types.ts` | copy wholesale |
| `lib/blocklist.ts` | `lib/blocklist.ts` | copy wholesale (has `Intent` + `activeIntentText` since #12) |
| `lib/components.tsx` | `lib/components.tsx` | copy wholesale (wordmark size + 3 icons since #05) |
| `popup/App.tsx` | `entrypoints/popup/App.tsx` | **adapted**: takes `seed`, `openTabs`, `initialTab`, `initialPillMenuOpen`, `initialConfirmingStop` as props instead of calling `useBlockerStore()` / `useOpenTabs()`. Port JSX/logic changes only, never the props. |
| `popup/state.ts` | `entrypoints/popup/state.ts` | **replaced** by an in-memory mock with the same `BlockerStore` shape. Never copy it. Port rule changes by hand (see each entry's "Extension work"). |
| `welcome/App.tsx` | `entrypoints/welcome/App.tsx` | **adapted**: craft-only props `openTabs`, `initialAdded`, `onTry`, plus no-op storage writes and buttons, each marked with an `// Extension:` comment. Port the JSX wholesale, then apply the comments (see #07–#11). |
| `block/App.tsx` | `entrypoints/block/App.tsx` | **adapted**: takes `seed: BlockSeed` (`session`, `strict`, `domain`, `tryCount`, `savedIntent`) instead of loading from chrome. Storage writes and buttons are no-ops marked with `// Extension:` comments. Port the JSX wholesale, keep/extend the extension's data loading (see #12–#18). |
| `only-blocker.css` | `assets/tailwind.css` | **adapted**: same token values. Colors are registered in `@theme`; radii, font and light theme are scoped to `.only-blocker` so craft's own pages aren't affected. Port token *values* only; keep the extension's `:root` / `prefers-color-scheme` structure. |
| `stage.tsx`, `page.tsx`, `browser-frame.tsx` | — | craft-only scaffolding. Never port. |
| — | `entrypoints/*/main.tsx`, `*/index.html`, `popup/useOpenTabs.ts`, `lib/fonts.ts`, `background.ts` | not copied. Open tabs are seeded in `stage.tsx`. Tab titles/paths come from `index.html` (`PAGES` in `stage.tsx`). Fonts come from `next/font` (Inter as `--font-inter`; Geist Mono from the root layout). `background.ts` changes are described in entries (#17). |

The welcome and block pages use `min-h-screen`. Inside the frame,
`only-blocker.css` remaps that to the frame's 1280×800 viewport (`.ob-viewport`,
`--ob-vh`) so the page files stay portable. Craft-only; don't port.

### Port checklist for #04–#19 (extension work that isn't a file copy)

Every item below is explained in its entry. Listed here so nothing is missed.

1. `assets/tailwind.css`: fg-3 dark `#737373` → `#808080`; fg-3 light `#8A8A8A` → `#737373`, in **both** light blocks (the media query and `[data-theme='light']`). (#04)
2. Copy `lib/components.tsx`, `lib/blocklist.ts`, `popup/views/SessionViews.tsx` wholesale. (#05, #12, #19)
3. `background.ts`: don't count the reloads it triggers itself as visits. (#17)
4. `background.ts`: nothing new for intents. The session-end alarm already removes `sessionIntent`.
5. `entrypoints/popup/state.ts`: read `sessionIntent` through `activeIntentText`, expose `intent`, subscribe to changes, and have `stopSession` also remove `sessionIntent`. Pass `intent={store.intent}` to `SessionView` in `App.tsx`. (#19)
6. `entrypoints/block/App.tsx`: load `strictMode` and listen for its changes. Load the intent through `activeIntentText`. Save as `{ text, date: todayKey() }`, clear = remove key, edit = no write until Save. Close tab via `chrome.tabs`. Edit blocklist fallback. (#12–#18)
7. `entrypoints/welcome/App.tsx`: open tabs via `useOpenTabs()`, add/undo writes, `window.close()` on Done, plain link for "Try it". (#07–#11)

---

## Current state (snapshot)

Baseline `f1d4b1e` plus #04–#19.

### Shared

**Tokens** (dark / light):
- ground `#0A0A0A` / `#FFFFFF`, surface `#141414` / `#F5F5F5`, raised `#1C1C1C` / `#EDEDED`, line `#232323` / `#E6E6E6`
- fg `#FAFAFA` / `#0A0A0A`, fg-2 `#A3A3A3` / `#525252`, **fg-3 `#808080` / `#737373`** (#04), fg-disabled `#454545` / `#C7C7C7`
- accent `#A3B8FF` / `#2F4FCC`, on-accent `#0A0A0A` / `#FFFFFF`, paused `#A3A3A3` / `#6B6B6B`, strict `#F2555A` / `#C62828`, done `#4FBF7F` / `#1F8A50`, error `#F27272` (both)
- radii xs 4 / sm 6 / md 8 / lg 12 / pill 9999; ease `--ease-out-custom: cubic-bezier(0.22, 0.61, 0.36, 1)`
- fonts: Inter 400/500/600 (sans, `cv11` + `ss01`), Geist Mono (timer, duration presets, counts, step numbers)

**Contrast on ground (dark):** fg 19.0:1, fg-2 8.8:1, fg-3 5.0:1. Light: fg-2 8.1:1, fg-3 4.74:1 on white.

**Full-page shell** (welcome + block, identical):
- `<main>`: `min-h-screen bg-ground text-fg font-sans relative overflow-hidden`, fades in 250ms with `--ease-out-custom`.
- Header: `absolute top-0 left-0 right-0 flex items-center justify-between px-8 py-6`. Brand 22px (logo + 14px medium "Only Blocker") on the left.
- Column: `w-full max-w-[560px]`, centered both ways, `fade-up` 400ms with `--ease-out-custom`.
- State swaps inside the column (step 1↔2, ask↔saved) `fade-up` 300ms. They don't animate on first render.
- Every animation has `motion-reduce:animate-none`.
- Type scale: 12 (eyebrows, hints, footer) / 14 (labels, buttons, body) / 18 (subline, input text) / 64 (h1). The block page adds 40 for the saved intent.
- Form pattern (same on both pages): 52px input (`bg-surface`, 18px text, `px-4`, `rounded-md`, `border-line`, `focus:border-accent`, error → `border-error`), plus a 52px primary button beside it (`px-5`, 14px medium). The button is accent when there's text, and disabled-looking when empty (`bg-surface text-fg-disabled border border-line cursor-not-allowed`, the same look as the popup's disabled Start focus).

### Popup

**Frame:** `<main>` is 360px wide, `bg-ground text-fg font-sans`. Dark by
default; the light theme comes from `data-theme="light"` on the `.only-blocker` wrapper.

**Views** (App picks the first that applies):
1. Schedules tab: "coming next" placeholder (clock icon, two lines of copy).
2. Session running (`SessionView`): "FOCUS · N MIN" label, 56px mono `MM : SS` countdown, "Blocking until h:mmam".
   - If an intent is saved: a 13px fg line under that (max-w 300, centered, clamped to 2 lines) (#19).
   - Then a 2px accent progress bar, and a footer: avatar row + "N sites blocked" + "Pause is off", then a text "Stop session" button.
   - Stop confirm: "Stop now? **N minutes** were still yours." plus [Keep going (accent)] [Stop session (raised)].
3. Session done (`SessionDoneView`): green dot + "SESSION DONE · time", 30px "N minutes back.", [Another N (accent)] [Done (raised)].
4. Empty (`EmptyView`): 20px "Add the site that / steals your time.", an input with an accent border and an Add button, "From your open tabs" chips, and the footer "Focus sessions unlock after your first site."
5. Sites (`SitesView`), top to bottom: Paused banner (if paused) → Focus row (25/50/90 mono presets + "Start focus", "until h:mm") → Add site form → "From open tabs" chips → Blocked list (favicon + domain; × on hover, lock when strict) → strict footer note (if strict).

**Header:** Logo (22px) · Sites / Schedules tabs · status pill on the right.
- Pill variants: Blocking (outline + dot), Paused, In session (accent), Strict until X (strict red).
- Pill menu: Pause blocking / Strict for 1 hour / 4 hours / until midnight.

(The popup hasn't had its own critique pass yet. Only #04 and #19 touch it.)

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

**Header right: status pill** (same looks as the popup header's pill, display-only):
- Session: accent/12 bg, accent text, 11px lock, "In session · 17:34" (live, `m:ss` from `formatTimeRemaining`, `tabular-nums`).
- Strict (no session): strict/10 bg, strict text, 11px lock, "Strict until 6pm".
- Otherwise: `border-line` outline, fg text, 5px fg dot, "Blocking".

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
- Left, fg-2, depends on the block type:
  - session: "Pause is off until your session ends at 1:05am."
  - strict: "Pause and edits are off until 6pm."
  - default: "Blocking stays on until you pause it."
- Right: "Edit blocklist" (fg-3, hover fg). It opens the popup.

**Copy voice:** calm, plain, short. No emoji, no productivity clichés.

### Stage scenes (craft-only)

- Popup: Empty, Sites, Paused, Pill menu, Strict, Session (with intent "Reply to the design review thread"), Stop confirm, Done, Schedules.
- Welcome: Step 1, Step 2 (youtube.com added).
- Blocked page:
  - First visit: x.com, 1st, always-on.
  - In session: youtube.com, 3rd.
  - Intent saved: reddit.com, 4th, session + intent.
  - Strict: instagram.com, 2nd, strict for 3h.
- Welcome "Try it" jumps to Blocked page → First visit with the added domain.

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
