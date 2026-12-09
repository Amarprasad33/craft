// Design system sheet (v0.3) for one theme. Token values come from
// only-blocker.css (parsed by sync.cjs), so swatches never drift. Specimens use
// the exact class strings of craft's components (keep them in step when a
// component changes); icons, favicons and the logo are rendered from
// lib/components. Sheet layout itself is inline styles: Tailwind only builds
// classes that appear in craft's source.
module.exports = function designSystem({ theme, tokens, React, render, components, badgeFor, now, running, strictFor }) {
  const h = React.createElement;
  const t = { ...tokens.dark, ...(theme === 'light' ? tokens.light : {}) };
  const icon = (name, size = 16) => render(h(components[name], { size }));
  const fav = (domain, size = 16) => render(h(components.SiteFavicon, { domain, size, tabIconUrl: `https://www.google.com/s2/favicons?domain=${domain}&sz=32` }));
  const letter = (domain, size = 16) => render(h(components.LetterAvatar, { domain, size }));

  // ---- WCAG contrast for hex colours ----
  const lum = (hex) => {
    const n = hex.replace('#', '');
    const c = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => {
    if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return null;
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return ((x + 0.05) / (y + 0.05)).toFixed(1);
  };

  // ---- Sheet primitives (inline styles, theme colours via tokens) ----
  const V = (name) => `var(--color-${name})`;
  const eyebrow = (text) => `<div style="font-size:11px;line-height:16px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:${V('fg-3')}">${text}</div>`;
  const section = (num, title, lede, body) => `<section style="display:flex;flex-direction:column;gap:28px;padding:56px 0;border-top:1px solid ${V('line')}"><div style="display:flex;gap:24px;align-items:baseline"><div style="font-family:'Geist Mono',ui-monospace,monospace;font-size:13px;color:${V('fg-3')};width:40px">${num}</div><div><h2 style="font-size:24px;line-height:30px;font-weight:600;letter-spacing:-0.02em">${title}</h2><p style="margin-top:6px;max-width:720px;font-size:14px;line-height:20px;color:${V('fg-2')}">${lede}</p></div></div><div style="padding-left:64px;display:flex;flex-direction:column;gap:32px">${body}</div></section>`;
  const group = (label, inner) => `<div style="display:flex;flex-direction:column;gap:12px">${eyebrow(label)}${inner}</div>`;
  const row = (inner, gap = 12, align = 'center') => `<div style="display:flex;flex-wrap:wrap;align-items:${align};gap:${gap}px">${inner}</div>`;
  const swatches = (inner) => row(inner, 20, 'flex-start');
  const caption = (text) => `<div style="font-size:11px;line-height:16px;color:${V('fg-3')}">${text}</div>`;
  const specimen = (label, inner) => `<div style="display:flex;flex-direction:column;gap:8px;align-items:flex-start">${inner}${caption(label)}</div>`;

  // ---- 01 Colour ----
  const swatch = (name, note) => `<div style="width:180px;display:flex;flex-direction:column;gap:8px"><div style="height:72px;border-radius:8px;background:${V(name)};box-shadow:inset 0 0 0 1px ${V('line')}"></div><div style="font-size:13px;font-weight:500;color:${V('fg')}">${name}</div><div style="font-family:'Geist Mono',ui-monospace,monospace;font-size:11px;line-height:16px;color:${V('fg-2')}">${t[name] || ''}</div>${note ? caption(note) : ''}</div>`;
  // Text-on-fill tokens shown on the fill they're made for, with the pair's contrast.
  const pair = (name, fill, label) => {
    const c = ratio(t[name], t[fill]);
    return `<div style="width:180px;display:flex;flex-direction:column;gap:8px"><div style="height:72px;border-radius:8px;background:${V(fill)};display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:500;color:${V(name)}">${label}</div><div style="font-size:13px;font-weight:500;color:${V('fg')}">${name}</div><div style="font-family:'Geist Mono',ui-monospace,monospace;font-size:11px;line-height:16px;color:${V('fg-2')}">${t[name]}</div>${caption(`Text on ${fill}${c ? ` · ${c}:1` : ''}`)}</div>`;
  };
  const text = (name) => {
    const c = ratio(t[name], t.ground);
    return `<div style="width:180px;display:flex;flex-direction:column;gap:8px"><div style="height:72px;border-radius:8px;background:${V('surface')};display:flex;align-items:center;padding:0 16px;font-size:28px;font-weight:600;color:${V(name)}">Aa</div><div style="font-size:13px;font-weight:500;color:${V('fg')}">${name}</div><div style="font-family:'Geist Mono',ui-monospace,monospace;font-size:11px;line-height:16px;color:${V('fg-2')}">${t[name]}</div>${c ? caption(`${c}:1 on ground`) : ''}</div>`;
  };
  const colour = section('01', 'Colour',
    'Neutrals carry the interface. The accent marks the one action in a view; amber means sites are open; an inverted pill means locked in. States show as text, an icon and a faint tint, never as a slab.',
    group('Canvas', swatches(['ground', 'surface', 'raised', 'line'].map((n) => swatch(n)).join('') +
      swatch('field', `Input border at rest · ${ratio(t.field, t.ground)}:1`) + swatch('logo-edge', 'Edge of the logo tile'))) +
    group('Text', swatches(['fg', 'fg-2', 'fg-3', 'fg-disabled'].map(text).join(''))) +
    group('State', swatches(
      swatch('accent', 'Primary action, session') + swatch('accent-tint', 'Selected preset, session pill, new row') + pair('on-accent', 'accent', 'Start focus') +
      swatch('paused', 'Sites are open') + swatch('paused-tint', 'Paused banner and pill') + pair('on-paused', 'paused', 'Resume now') +
      swatch('done', 'Session done dot') + swatch('error', 'Field errors') +
      `<div style="width:180px;display:flex;flex-direction:column;gap:8px"><div style="height:72px;border-radius:8px;background:${V('fg')};display:flex;align-items:center;justify-content:center;color:${V('ground')};font-size:13px;font-weight:500">Locked in</div><div style="font-size:13px;font-weight:500;color:${V('fg')}">strict</div><div style="font-family:'Geist Mono',ui-monospace,monospace;font-size:11px;line-height:16px;color:${V('fg-2')}">fg on ground</div>${caption('No token: inverted, never red')}</div>`)));

  // ---- 02 Type ----
  const typeRow = (spec, sample, style) => `<div style="display:flex;align-items:baseline;gap:24px;padding:12px 0;border-bottom:1px solid ${V('line')}"><div style="width:180px;flex-shrink:0;font-family:'Geist Mono',ui-monospace,monospace;font-size:11px;color:${V('fg-3')}">${spec}</div><div style="${style};color:${V('fg')}">${sample}</div></div>`;
  const type = section('02', 'Type',
    'Inter for words, Geist Mono for anything that counts. The popup uses four sizes, the full pages five. One heavy line per view.',
    `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:48px">` +
    group('Popup · 11 / 13 / 24 / 56', typeRow('eyebrow 11 · 600 · 0.14em', 'FOCUS · 25 MIN', 'font-size:11px;line-height:16px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase') +
      typeRow('body 13 · 400–500', 'youtube.com · Blocking until 2:35pm', 'font-size:13px;line-height:18px') +
      typeRow('meta 11', '3 today · until 3:10pm', 'font-size:11px;line-height:16px;color:' + V('fg-3')) +
      typeRow('headline 24/30 · 600', '25 minutes back.', 'font-size:24px;line-height:30px;font-weight:600;letter-spacing:-0.02em') +
      typeRow('timer 56 · Geist Mono', '17:37', "font-family:'Geist Mono',ui-monospace,monospace;font-size:56px;line-height:64px;letter-spacing:-0.02em")) +
    group('Full pages · 12 / 14 / 18 / 40 / 64', typeRow('eyebrow 12 · 600 · 0.18em', 'BLOCKED · X.COM', 'font-size:12px;line-height:16px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase') +
      typeRow('body 14', 'Now pin it, so focus sessions are one click away.', 'font-size:14px;line-height:20px') +
      typeRow('subline · input 18', 'No shame, just space.', 'font-size:18px;line-height:26px;color:' + V('fg-2')) +
      typeRow('intent 40/46 · 600', 'Reply to the design review thread', 'font-size:40px;line-height:46px;font-weight:600;letter-spacing:-0.03em') +
      typeRow('h1 64/68 · 600', 'Blocked.', 'font-size:64px;line-height:68px;font-weight:600;letter-spacing:-0.04em')) +
    `</div>`);

  // ---- 03 Space, shape, motion ----
  const radius = (name, px) => `<div style="display:flex;flex-direction:column;gap:8px;align-items:center"><div style="width:72px;height:72px;background:${V('raised')};border:1px solid ${V('line')};border-radius:${px}"></div>${caption(`${name} · ${px}`)}</div>`;
  const motionRow = (what, value) => `<div style="display:flex;gap:24px;padding:10px 0;border-bottom:1px solid ${V('line')};font-size:13px"><div style="width:280px;color:${V('fg')}">${what}</div><div style="font-family:'Geist Mono',ui-monospace,monospace;font-size:12px;color:${V('fg-2')}">${value}</div></div>`;
  const shape = section('03', 'Space, shape, motion',
    'A 4px base. Flat: hairlines instead of shadows, except floating layers. Motion is short, eased out, and off with reduced motion.',
    `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:48px">` +
    group('Radii', row(radius('xs', '4px') + radius('sm', '6px') + radius('md', '8px') + radius('lg', '12px') + radius('recap card', '10px') + radius('pill', '9999px'), 20)) +
    group('Sizes', motionRow('Popup', '360 × 440–600 (Chrome caps at 600)') + motionRow('Header row', '52 + 1px line') +
      motionRow('Pill · menu row · list row', '24 · 32 · 40') + motionRow('Popup buttons and fields', '28 · 32 · 36 · 38 · 40') +
      motionRow('Full-page fields and buttons', '46 · 52') + motionRow('Page column', 'max 560, centred')) +
    `</div>` +
    group('Motion · ease cubic-bezier(0.22, 0.61, 0.36, 1)',
      motionRow('Popup view change', 'fade-in 180ms') + motionRow('Menu open', 'slide-down 120ms') +
      motionRow('Full page in', 'fade-in 250ms + content fade-up 400ms') + motionRow('State swap on a page', 'fade-up 300ms') +
      motionRow('Site just added', 'row-flash 1200ms, accent-tint → none') + motionRow('Undo toast', 'fade-up 200ms, 5s') +
      motionRow('prefers-reduced-motion', 'all of the above off')));

  // ---- 04 Components (craft's exact class strings) ----
  const pill = 'inline-flex items-center gap-1.5 h-6 px-2.5 rounded-pill text-[11px] font-medium whitespace-nowrap';
  const pills = row(
    specimen('Blocking · opens the menu', `<button class="${pill} pr-2 border border-line text-fg"><span class="inline-block h-[5px] w-[5px] rounded-pill bg-accent"></span>Blocking<span class="text-fg-2">${icon('ChevronDownIcon', 12)}</span></button>`) +
    specimen('Paused · live', `<span class="${pill} tabular-nums bg-paused-tint text-paused">${icon('PauseIcon', 11)}Paused · 12:40</span>`) +
    specimen('In session', `<span class="${pill} bg-accent-tint text-accent">${icon('LockIcon', 11)}In session</span>`) +
    specimen('Block page, session', `<span class="${pill} tabular-nums bg-accent-tint text-accent">${icon('LockIcon', 11)}In session · 17:37</span>`) +
    specimen('Strict', `<span class="${pill} bg-fg text-ground">${icon('LockIcon', 11)}Strict until 6pm</span>`), 24);
  const buttons = row(
    specimen('Primary', `<button class="h-[38px] px-4 rounded-md text-[13px] font-medium bg-accent text-on-accent">Start focus</button>`) +
    specimen('Raised', `<button class="h-9 px-3.5 rounded-md text-[13px] font-medium bg-raised text-fg">Add</button>`) +
    specimen('Outline', `<button class="h-10 px-4 rounded-md text-[13px] font-medium border border-line text-fg">Another 25</button>`) +
    specimen('Break', `<button class="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-md text-[13px] font-medium bg-accent text-on-accent">${icon('CoffeeIcon', 14)}5-min break</button>`) +
    specimen('Paused action', `<button class="text-[13px] h-7 px-3 rounded-md bg-paused text-on-paused font-medium">Resume now</button>`) +
    specimen('Lock in', `<button class="h-8 px-3 rounded-md bg-fg text-ground text-[13px] font-medium">Lock it</button>`) +
    specimen('Text', `<button class="h-9 px-2 text-[13px] text-fg-2">Stop session</button>`) +
    specimen('Page primary', `<button class="h-[46px] px-5 rounded-md text-[14px] font-medium bg-accent text-on-accent">Close tab</button>`) +
    specimen('Page, disabled', `<button disabled class="h-[52px] px-5 rounded-lg text-[14px] font-medium bg-input text-fg-disabled shadow-(--shadow-input)">Save</button>`), 24);
  const field = (cls, value, extra = '') => `<div style="width:280px">${`<input class="w-full h-9 bg-surface text-[13px] px-3 rounded-md border outline-none ${cls}" ${value ? `value="${value}"` : 'placeholder="Add a site..."'} aria-label="Add a site">`}${extra}</div>`;
  const fields = row(
    specimen('Rest · border field', field('border-field', '')) +
    specimen('Focus · border fg-2', field('border-fg-2', 'youtube')) +
    specimen('Error', field('border-error', 'youtube', `<div class="mt-1.5 text-[11px] text-error">Try a full domain, like youtube.com</div>`)), 24);
  // Welcome and block page fields: no border, a hairline ring + soft shadow.
  const pageField = (shadow, value, extra = '') => `<div style="width:340px"><input class="w-full h-[52px] bg-input text-[18px] px-4 rounded-lg outline-none ${shadow}" ${value ? `value="${value}"` : 'placeholder="Type it out..."'} aria-label="What did you sit down to do?">${extra}</div>`;
  const pageFields = row(
    specimen('Page rest · ring + shadow', pageField('shadow-(--shadow-input)', '')) +
    specimen('Page focus · accent ring + glow', pageField('shadow-(--shadow-input-focus)', 'Reply to the review')) +
    specimen('Page error', pageField('shadow-(--shadow-input-error)', 'youtube', `<div class="mt-3 text-[11px] text-error">Try a full domain, like youtube.com</div>`)), 32);
  const preset = (on, n) => `<button aria-pressed="${on}" class="inline-flex items-center justify-center h-[38px] px-2.5 rounded-md border leading-none ${on ? 'border-accent bg-accent-tint text-accent' : 'border-line text-fg-2'}"><span class="inline-flex items-baseline gap-0.5"><span class="font-mono text-[13px]">${n}</span><span class="text-[11px] opacity-80">min</span></span></button>`;
  const chip = (d) => `<button class="inline-flex items-center gap-1.5 text-[11px] pl-1.5 pr-2 h-6 rounded-sm bg-surface border border-line text-fg-2">${fav(d, 12)}${d}</button>`;
  const controls = row(
    specimen('Duration presets', `<div class="flex items-center gap-1.5">${preset(true, 25)}${preset(false, 50)}${preset(false, 90)}</div>`) +
    specimen('Open-tab chips', `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[11px] text-fg-3 mr-0.5">Open tabs</span>${chip('news.ycombinator.com')}${chip('github.com')}</div>`), 32);
  const li = (domain, right, extra = '') => `<li class="group flex items-center gap-2.5 h-10 pl-2.5 pr-2 rounded-md ${extra}">${fav(domain, 16)}<span class="text-[13px] text-fg truncate">${domain}</span><span class="ml-auto flex items-center gap-2 shrink-0 text-fg-3">${right}</span></li>`;
  const count = (n) => `<span class="text-[11px] text-fg-3 tabular-nums whitespace-nowrap">${n} today</span>`;
  const rows = `<ul style="width:328px">` +
    li('netflix.com', '', 'bg-accent-tint') +
    li('x.com', count(3)) +
    li('youtube.com', `<button class="inline-flex items-center justify-center w-6 h-6 rounded-xs text-fg-3" aria-label="Remove youtube.com">${icon('CloseIcon', 14)}</button>`) +
    li('reddit.com', `${count(1)}<span aria-label="Locked">${icon('LockIcon', 13)}</span>`) + `</ul>`;
  const menuItem = (ic, label, meta) => `<button class="w-full flex items-center gap-2.5 h-8 px-3 text-[13px] text-fg text-left"><span class="text-fg-3">${icon(ic, 12)}</span>${label}<span class="ml-auto text-[11px] text-fg-3 tabular-nums">${meta}</span></button>`;
  const menu = `<div class="w-[248px] rounded-md bg-raised border border-line shadow-lg shadow-black/40 overflow-hidden"><div class="py-1"><div class="px-3 pt-1.5 pb-1 text-[11px] uppercase tracking-[0.14em] text-fg-3 font-semibold">Lock in</div>${menuItem('LockIcon', '4 hours', 'until 6:10pm')}<div class="h-px bg-line my-1"></div><div class="px-3 pt-1.5 pb-1 text-[11px] uppercase tracking-[0.14em] text-fg-3 font-semibold">Take a break</div>${menuItem('PauseIcon', '15 minutes', 'until 2:25pm')}</div></div>`;
  const toast = `<div style="width:328px" class="flex items-center justify-between h-9 pl-3 pr-1 rounded-md bg-raised border border-line shadow-lg shadow-black/30 text-[13px]"><span class="text-fg-2 truncate">Removed <span class="text-fg">instagram.com</span></span><button class="h-7 px-2.5 rounded-sm text-accent font-medium">Undo</button></div>`;
  const badge = (b) => `<span style="position:relative;display:inline-flex;height:28px;width:28px;align-items:center;justify-content:center;border-radius:9999px;background:${theme === 'dark' ? '#333333' : '#EDEDED'}">${render(h(components.Logo, { size: 18 }))}${b ? `<span style="position:absolute;bottom:-2px;right:-6px;min-width:16px;border-radius:3px;padding:0 3px;text-align:center;font-size:9px;font-weight:600;line-height:13px;background:${b.background};color:${b.color}">${b.text}</span>` : ''}</span>`;
  const badges = row(
    specimen('Session', badge(badgeFor({ blocklistCount: 4, session: running(), strict: null, pausedUntil: null }))) +
    specimen('Strict', badge(badgeFor({ blocklistCount: 4, session: null, strict: strictFor(4), pausedUntil: null }))) +
    specimen('Paused', badge(badgeFor({ blocklistCount: 4, session: null, strict: null, pausedUntil: now + 12 * 60000 }))) +
    specimen('Blocking', badge(null)), 32);
  const ICONS = ['LockIcon', 'PauseIcon', 'ClockIcon', 'CloseIcon', 'ChevronDownIcon', 'PuzzleIcon', 'PinIcon', 'ArrowUpRightIcon', 'CoffeeIcon'];
  const icons = row(ICONS.map((n) => specimen(n.replace('Icon', ''), `<span style="color:${V('fg')}">${icon(n, 16)}</span>`)).join(''), 28);
  const marks = row(
    specimen('Logo 22 · 28', `<div style="display:flex;gap:12px;align-items:center">${render(h(components.Logo, { size: 22 }))}${render(h(components.Logo, { size: 28 }))}</div>`) +
    specimen('Brand', render(h(components.Brand, { size: 22 }))) +
    specimen('Site icon · letter fallback', `<div style="display:flex;gap:10px;align-items:center">${fav('youtube.com', 16)}${fav('reddit.com', 16)}${letter('example.com', 16)}</div>`), 32);
  const comps = section('04', 'Components',
    'Specimens drawn with the same classes as the craft build. Icons are 24-grid strokes at 1.5; site icons come from Chrome’s local favicon cache, with a letter tile as fallback.',
    group('Status pill', pills) + group('Buttons', buttons) + group('Fields', fields) + group('Page fields', pageFields) + group('Focus controls', controls) +
    `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px">` +
    group('Blocklist rows · new · count · hover × · strict', rows) + group('Menu', menu) + group('Undo toast', toast) + `</div>` +
    group('Toolbar badge', badges) + group('Icons', icons) + group('Logo and site icons', marks));

  const header = `<header style="display:flex;justify-content:space-between;align-items:center">${render(h(components.Brand, { size: 22 }))}${eyebrow(`Design system · v0.3 · ${theme === 'dark' ? 'Dark' : 'Light'}`)}</header>
<div style="padding:72px 0 56px"><h1 style="font-size:64px;line-height:68px;font-weight:600;letter-spacing:-0.04em">Quiet by default.</h1><p style="margin-top:16px;max-width:760px;font-size:18px;line-height:26px;color:${V('fg-2')}">Neutral ground, one accent action per view. Amber means sites are open; an inverted pill means locked in. Nothing else gets a colour.</p><div style="margin-top:12px">${caption('Generated from the craft build (src/app/blocker-ui) by design-sync. Values are the live tokens in only-blocker.css.')}</div></div>`;

  return `<div style="padding:64px 80px 80px;background:${V('ground')};color:${V('fg')}">${header}${colour}${type}${shape}${comps}</div>`;
};
