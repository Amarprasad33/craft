// Every board design-sync draws. Seeds mirror stage.tsx; `recipe` puts a scene
// into internal component state that props can't seed (run by inliner.js with
// the helpers one/swap/setValue/setText/after/append). Recipes name craft's
// exact classes, so when the markup changes they fail loudly: update them here.
const path = require('path');

// Canvas rows, top to bottom. `gap` = distance between board origins.
const ROWS = [
  { id: 'v03popd', title: 'v0.3 · Current build — Popup, Dark', gap: 440 },
  { id: 'v03popl', title: 'v0.3 · Current build — Popup, Light', gap: 440 },
  { id: 'v03pagd', title: 'v0.3 · Current build — Welcome & Block page, Dark', gap: 1360 },
  { id: 'v03pagl', title: 'v0.3 · Current build — Welcome & Block page, Light', gap: 1360 },
  { id: 'v03tool', title: 'v0.3 · Current build — Toolbar badge', gap: 440 },
  { id: 'v03ds', title: 'v0.3 · Design system (generated from craft)', gap: 1520 },
];

module.exports = function scenes({ build, React, render, now, tokens }) {
  const load = (p) => require(path.join(build, p));
  const PopupApp = load('popup/App.js').default;
  const WelcomeApp = load('welcome/App.js').default;
  const BlockApp = load('block/App.js').default;
  const components = load('lib/components.js');
  const { badgeFor } = load('lib/badge.js');
  const h = React.createElement;

  const MIN = 60 * 1000;
  const s2 = (d) => `https://www.google.com/s2/favicons?domain=${d}&sz=32`;
  const OPEN_TABS = ['news.ycombinator.com', 'linkedin.com', 'netflix.com', 'github.com']
    .map((host) => ({ host, favIconUrl: s2(host) }));
  const SITES = ['youtube.com', 'x.com', 'reddit.com', 'instagram.com'];
  const LONG_LIST = ['youtube.com', 'x.com', 'reddit.com', 'instagram.com', 'news.ycombinator.com',
    'linkedin.com', 'twitch.tv', 'primevideo.com', 'espn.com', 'a-very-long-subdomain.example-news-site.co.uk'];
  const base = {
    blocklist: SITES, pausedUntil: null, session: null, strict: null, justCompleted: null,
    lastDuration: 25, visitsToday: { 'x.com': 3, 'reddit.com': 1 },
  };
  const running = () => {
    const startedAt = now - 7 * MIN - 23 * 1000;
    return { startedAt, durationMinutes: 25, endsAt: startedAt + 25 * MIN };
  };
  const strictFor = (hours) => ({ startedAt: now, until: now + hours * 60 * MIN });
  const doneSeed = () => {
    const endsAt = now - 2 * MIN;
    return {
      ...base,
      justCompleted: {
        startedAt: endsAt - 25 * MIN, durationMinutes: 25, endsAt,
        intent: 'Reply to the design review thread',
        blockedBySite: { 'x.com': 2, 'youtube.com': 1 },
      },
      focusedTodayMinutes: 75,
    };
  };

  // ---- Recipes (internal state) ----
  const sitesError = (value, message) => `
    const input = one('main input[aria-label="Add a site"]');
    setValue(input, ${JSON.stringify(value)});
    swap(input, 'border-field focus:border-fg-2', 'border-error');
    after(input.closest('form'), '<div class="px-4 mt-1.5 text-[11px] text-error">${message}</div>');`;
  const emptyError = `
    const input = one('main input[aria-label="Site to block"]');
    setValue(input, 'youtube');
    swap(input, 'border-field focus:border-accent', 'border-error');
    after(input.closest('form'), '<div class="mt-2 text-[11px] text-error">Try a full domain, like youtube.com</div>');`;
  const sessionError = `
    const input = one('main input[aria-label="Add a site to this session"]');
    setValue(input, 'x.com');
    swap(input, 'border-field focus:border-fg-2', 'border-error');
    append(input.closest('form'), '<div class="pt-1.5 text-[11px] text-error">x.com is already blocked</div>');`;
  const sessionAdded = `setText(one('main .h-11 .truncate'), 'Added twitch.tv');`;
  // First frame of the row-flash animation: the row starts on accent-tint.
  const newRow = `swap(one('main ul > li:first-child'), '', 'bg-accent-tint');`;
  const undoToast = `
    append(one('main .relative.flex-1'), '<div role="status" class="absolute left-3 right-3 bottom-3 z-10 flex items-center justify-between h-9 pl-3 pr-1 rounded-md bg-raised border border-line shadow-lg shadow-black/30 text-[13px]"><span class="text-fg-2 truncate">Removed <span class="text-fg">instagram.com</span></span><button class="h-7 px-2.5 rounded-sm text-accent font-medium">Undo</button></div>');`;
  const welcomeError = `
    const input = one('#first-site');
    setValue(input, 'youtube');
    swap(input, 'shadow-(--shadow-input) focus:shadow-(--shadow-input-focus)', 'shadow-(--shadow-input-error)');
    const help = one('form > div.mt-3');
    swap(help, 'text-fg-3', 'text-error');
    setText(help, 'Try a full domain, like youtube.com');
    const add = one('form button[type="submit"]');
    add.removeAttribute('disabled');
    swap(add, 'bg-input text-fg-disabled shadow-(--shadow-input) cursor-not-allowed', 'bg-accent text-on-accent');`;
  const blockEditing = `
    setValue(one('input[aria-label="What did you sit down to do?"]'), 'Reply to the design review thread');
    setText(one('form > div.mt-3'), 'Enter saves. Esc cancels.');
    const save = one('form button[type="submit"]');
    save.removeAttribute('disabled');
    swap(save, 'bg-input text-fg-disabled shadow-(--shadow-input) cursor-not-allowed', 'bg-accent text-on-accent');`;

  // ---- Popup ----
  const POPUP = [
    ['Empty', 'Empty', { seed: { ...base, blocklist: [], visitsToday: {} } }],
    ['Sites', 'Sites', { seed: base }],
    ['LongList', 'Long list', { seed: { ...base, blocklist: LONG_LIST, visitsToday: { 'x.com': 3, 'reddit.com': 1, 'twitch.tv': 2 } } }],
    ['Undo', 'Removed, undo', { seed: { ...base, blocklist: ['youtube.com', 'x.com', 'reddit.com'] } }, undoToast],
    ['Paused', 'Paused, timed', { seed: { ...base, pausedUntil: now + 12 * MIN + 40 * 1000 } }],
    ['Menu', 'Menu', { seed: base, initialMenu: 'open' }],
    ['StrictConfirm', 'Strict confirm', { seed: base, initialMenu: 'confirm-strict' }],
    ['Strict', 'Strict active', { seed: { ...base, strict: strictFor(4) } }],
    ['Session', 'In session', { seed: { ...base, session: running(), intent: 'Reply to the design review thread' } }],
    ['StopConfirm', 'Stop confirm', { seed: { ...base, session: running() }, initialConfirmingStop: true }],
    ['Done', 'Session done recap', { seed: doneSeed() }],
    ['Break', 'Break running', { seed: { ...doneSeed(), breakUntil: now + 4 * MIN + 32 * 1000 } }],
    // Added 2026-12-08: states that need a recipe or a combined seed.
    ['ErrorInvalid', 'Add error, invalid site', { seed: base }, sitesError('youtube', 'Try a full domain, like youtube.com')],
    ['ErrorDuplicate', 'Add error, already blocked', { seed: base }, sitesError('x.com', 'x.com is already blocked')],
    ['NewRow', 'Site just added (row highlight)', { seed: { ...base, blocklist: ['netflix.com', ...SITES] } }, newRow],
    ['EmptyError', 'Empty, add error', { seed: { ...base, blocklist: [], visitsToday: {} } }, emptyError],
    ['SessionAdded', 'In session, site added', { seed: { ...base, blocklist: ['twitch.tv', ...SITES], session: running(), intent: 'Reply to the design review thread' } }, sessionAdded],
    ['SessionError', 'In session, add error', { seed: { ...base, session: running(), intent: 'Reply to the design review thread' } }, sessionError],
    ['SessionStrict', 'In session while strict', { seed: { ...base, session: running(), strict: strictFor(4) } }],
  ];

  // ---- Welcome + block page ----
  const blockSeed = (o) => ({ session: null, strict: null, domain: 'x.com', tryCount: 1, savedIntent: null, ...o });
  const PAGES = [
    ['Welcome', 'Step1', 'Welcome · Step 1, add a site', () => h(WelcomeApp, { openTabs: OPEN_TABS })],
    ['Welcome', 'Step2', 'Welcome · Step 2, blocked, pin and try', () => h(WelcomeApp, { openTabs: OPEN_TABS, initialAdded: 'youtube.com' })],
    ['Block', 'FirstVisit', 'Block page · First visit, always-on', () => h(BlockApp, { seed: blockSeed({}) })],
    ['Block', 'Session', 'Block page · In session, 3rd visit', () => h(BlockApp, { seed: blockSeed({ session: running(), domain: 'youtube.com', tryCount: 3 }) })],
    ['Block', 'Saved', 'Block page · Intent saved', () => h(BlockApp, { seed: blockSeed({ session: running(), domain: 'reddit.com', tryCount: 4, savedIntent: 'Reply to the design review thread' }) })],
    ['Block', 'Strict', 'Block page · Strict', () => h(BlockApp, { seed: blockSeed({ strict: strictFor(3), domain: 'instagram.com', tryCount: 2 }) })],
    // Added 2026-12-08.
    ['Welcome', 'Error', 'Welcome · Step 1, add error', () => h(WelcomeApp, { openTabs: OPEN_TABS }), welcomeError],
    ['Block', 'Editing', 'Block page · Editing the intent', () => h(BlockApp, { seed: blockSeed({ session: running(), domain: 'reddit.com', tryCount: 4 }) }), blockEditing],
    ['Block', 'SessionStrict', 'Block page · In session while strict', () => h(BlockApp, { seed: blockSeed({ session: running(), strict: strictFor(3), domain: 'youtube.com', tryCount: 3 }) })],
  ];

  const themeName = (t) => (t === 'light' ? 'Light' : 'Dark');
  const boards = [];
  for (const theme of ['dark', 'light']) {
    for (const [id, label, props, recipe] of POPUP) {
      boards.push({
        file: `Pop-v03-${id}-${themeName(theme)}`,
        title: `Popup v0.3 · ${label} — ${themeName(theme)}`,
        row: theme === 'dark' ? 'v03popd' : 'v03popl',
        theme, w: 360, h: 0, rootClass: 'only-blocker', recipe,
        markup: () => render(h(PopupApp, { openTabs: OPEN_TABS, ...props })),
      });
    }
    for (const [surface, id, label, el, recipe] of PAGES) {
      boards.push({
        file: `${surface}-v03-${id}-${themeName(theme)}`,
        title: `${label} v0.3 — ${themeName(theme)}`,
        row: theme === 'dark' ? 'v03pagd' : 'v03pagl',
        theme, w: 1280, h: 800, rootClass: 'only-blocker ob-viewport', recipe,
        markup: () => render(el()),
      });
    }
  }

  // ---- Toolbar badges (the stage's ToolbarStrip, one per badge state) ----
  const badgeStates = [
    ['Blocking, no badge', badgeFor({ blocklistCount: 4, session: null, strict: null, pausedUntil: null })],
    ['In session, minutes left', badgeFor({ blocklistCount: 4, session: running(), strict: null, pausedUntil: null })],
    ['Strict, time left', badgeFor({ blocklistCount: 4, session: null, strict: strictFor(4), pausedUntil: null })],
    ['Paused', badgeFor({ blocklistCount: 4, session: null, strict: null, pausedUntil: now + 12 * MIN })],
  ];
  const logo = render(h(components.Logo, { size: 18 }));
  const puzzle = render(h(components.PuzzleIcon, { size: 16 }));
  const strip = (dark, badge) => `<div style="display:flex;height:36px;width:360px;align-items:center;justify-content:flex-end;gap:12px;border-radius:10px;padding:0 12px;background:${dark ? '#262626' : '#FFFFFF'};color:${dark ? '#9A9A9A' : '#6B6B6B'};box-shadow:${dark ? '0 0 0 1px rgba(255,255,255,0.06)' : '0 0 0 1px rgba(0,0,0,0.08)'}">${puzzle}<span style="position:relative;display:inline-flex;height:28px;width:28px;align-items:center;justify-content:center;border-radius:9999px;background:${dark ? '#333333' : '#EDEDED'}">${logo}${badge ? `<span style="position:absolute;bottom:-2px;right:-6px;min-width:16px;border-radius:3px;padding:0 3px;text-align:center;font-size:9px;font-weight:600;line-height:13px;background:${badge.background};color:${badge.color}">${badge.text}</span>` : ''}</span></div>`;
  const col = (dark) => `<div style="display:flex;flex-direction:column;gap:20px"><div style="font-size:11px;line-height:16px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#8C8C8C">${dark ? 'Chrome dark' : 'Chrome light'}</div>${badgeStates.map(([label, b]) => `<div style="display:flex;flex-direction:column;gap:8px"><div style="font-size:13px;color:#A3A3A3">${label}</div>${strip(dark, b)}</div>`).join('')}</div>`;
  boards.push({
    file: 'Toolbar-v03', title: 'Toolbar badges v0.3', row: 'v03tool', theme: 'dark',
    w: 880, h: 0, rootClass: 'only-blocker',
    markup: () => `<div style="display:flex;flex-direction:column;gap:28px;padding:40px;background:#0A0A0A;color:#FAFAFA"><div><div style="font-size:24px;line-height:30px;font-weight:600;letter-spacing:-0.02em">Toolbar badge</div><div style="margin-top:6px;font-size:13px;color:#A3A3A3">From lib/badge.ts (badgeFor). Shown on the Only Blocker icon, set by the background worker.</div></div><div style="display:flex;gap:40px">${col(true)}${col(false)}</div></div>`,
  });

  // ---- Design system sheets ----
  const designSystem = require('./ds.cjs');
  for (const theme of ['dark', 'light']) {
    boards.push({
      file: `DS-v03-${themeName(theme)}`,
      title: `Design system v0.3 — ${themeName(theme)}`,
      row: 'v03ds', theme, w: 1440, h: 0, rootClass: 'only-blocker',
      markup: () => designSystem({ theme, tokens, React, render, components, badgeFor, now, running, strictFor }),
    });
  }

  return { rows: ROWS, boards };
};
