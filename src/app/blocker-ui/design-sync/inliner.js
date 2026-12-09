// Runs in headless Chrome on one rendered craft scene (see sync.cjs). Turns the
// Tailwind-classed DOM into inline-styled markup for a .dc.html artboard: for
// each element, the properties craft's rules declare (utilities layer and
// unlayered rules; not the preflight "base" layer, hover/focus states or
// animations), resolved to final values. Values equal to the browser default
// are dropped, except layout values whose meaning depends on context.
// Output: base64 JSON on <body data-out>, or a message on <body data-error>.
(async function () {
  const fail = (msg) => document.body.setAttribute('data-error', msg);
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 400));
  const root = document.querySelector('[data-export-root]');
  const meta = window.__META;

  // React's SSR hoists <link rel="preload"> for images; not part of the UI.
  root.querySelectorAll('link').forEach((l) => l.remove());

  // Freeze motion first: craft's transition-colors/transition-all would make a
  // recipe's class swap read back as the old colour (first transition frame).
  const still = document.createElement('style');
  still.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
  document.head.appendChild(still);

  // Recipe: puts the scene into internal state the props can't seed (an error
  // message, an undo toast, edit mode). Each helper throws when craft's markup
  // no longer matches, so a stale recipe fails instead of drawing a wrong state.
  if (window.__RECIPE) {
    const one = (sel, scope = root) => {
      const hits = scope.querySelectorAll(sel);
      if (hits.length !== 1) throw new Error(`expected 1 match for "${sel}", got ${hits.length}`);
      return hits[0];
    };
    const swap = (el, from, to) => {
      for (const c of from.split(' ').filter(Boolean)) {
        if (!el.classList.contains(c)) throw new Error(`class "${c}" not found on <${el.tagName.toLowerCase()}>`);
        el.classList.remove(c);
      }
      for (const c of to.split(' ').filter(Boolean)) el.classList.add(c);
    };
    const helpers = {
      root,
      one,
      swap,
      setValue: (el, v) => el.setAttribute('value', v),
      setText: (el, t) => { el.textContent = t; },
      after: (el, html) => el.insertAdjacentHTML('afterend', html),
      append: (el, html) => el.insertAdjacentHTML('beforeend', html),
    };
    try {
      new Function(...Object.keys(helpers), window.__RECIPE)(...Object.values(helpers));
    } catch (e) {
      return fail('recipe: ' + (e && e.message ? e.message : String(e)));
    }
  }

  // The list's edge fade comes from a layout effect that SSR never runs.
  root.querySelectorAll('ul').forEach((ul) => {
    if (ul.scrollHeight > ul.clientHeight + 1) {
      const m = 'linear-gradient(to bottom, black 0, black 16px, black calc(100% - 24px), transparent 100%)';
      ul.style.maskImage = m;
      ul.style.webkitMaskImage = m;
    }
  });

  const SKIP_LAYERS = new Set(['base', 'theme', 'properties']);
  const rules = []; // { sel, style }
  const evalMedia = (r) => { try { return matchMedia(r.media.mediaText).matches; } catch { return false; } };
  function walk(list, layer, parentSel) {
    for (const r of list) {
      if (typeof CSSLayerBlockRule !== 'undefined' && r instanceof CSSLayerBlockRule) { walk(r.cssRules, r.name, parentSel); continue; }
      if (r instanceof CSSMediaRule) { if (evalMedia(r)) walk(r.cssRules, layer, parentSel); continue; }
      if (r instanceof CSSSupportsRule) { if (CSS.supports(r.conditionText)) walk(r.cssRules, layer, parentSel); continue; }
      if (typeof CSSNestedDeclarations !== 'undefined' && r instanceof CSSNestedDeclarations) {
        if (parentSel) rules.push({ sel: parentSel, style: r.style });
        continue;
      }
      if (r instanceof CSSStyleRule) {
        if (SKIP_LAYERS.has(layer)) continue;
        let sel = r.selectorText;
        if (parentSel) sel = sel.includes('&') ? sel.replace(/&/g, `:is(${parentSel})`) : `:is(${parentSel}) ${sel}`;
        // Pseudo-elements and interactive states never apply to a static board.
        const live = !/::|:hover|:focus|:active|:disabled|:checked|:placeholder|:visited/.test(sel);
        if (live && !/^(html|body|:root|\*|::?backdrop)/.test(sel.trim())) rules.push({ sel, style: r.style });
        if (r.cssRules && r.cssRules.length) walk(r.cssRules, layer, sel);
      }
    }
  }
  for (const sheet of document.styleSheets) { try { walk(sheet.cssRules, null, null); } catch (e) {} }

  // element -> Map(prop -> authored value); later rules win.
  const declared = new Map();
  const note = (el, style) => {
    let m = declared.get(el);
    if (!m) declared.set(el, (m = new Map()));
    for (let i = 0; i < style.length; i++) {
      const p = style[i];
      if (p.startsWith('--') || /^(animation|transition)/.test(p)) continue;
      m.set(p, style.getPropertyValue(p));
    }
  };
  for (const { sel, style } of rules) {
    let hits;
    try { hits = root.querySelectorAll(sel); } catch { continue; }
    try { if (root.matches(sel)) note(root, style); } catch {}
    hits.forEach((el) => note(el, style));
  }
  [root, ...root.querySelectorAll('*')].forEach((el) => { if (el.getAttribute('style')) note(el, el.style); });

  // Defaults per tag, from unclassed probes (same preflight as the artboard's reset).
  const probeHost = document.createElement('div');
  probeHost.style.cssText = 'position:absolute;left:-99999px;top:0';
  document.body.appendChild(probeHost);
  const probes = {};
  const probeFor = (tag, ns) => {
    const key = ns + tag;
    if (!probes[key]) {
      const p = ns === 'svg' ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
      probeHost.appendChild(p);
      probes[key] = getComputedStyle(p);
    }
    return probes[key];
  };
  const INHERITED = new Set(['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing',
    'text-align', 'text-transform', 'white-space', 'font-variant-numeric', 'font-feature-settings', 'word-break',
    'overflow-wrap', 'cursor', 'visibility', 'text-wrap', 'text-wrap-mode', 'text-wrap-style', '-webkit-font-smoothing',
    'text-rendering', 'color-scheme', 'list-style-type', 'text-indent']);
  // Context-dependent layout values (min-height: 0 on a flex item also reads as
  // "0px" on a plain probe): kept whenever craft declares them.
  const ALWAYS = new Set(['min-width', 'min-height', 'max-width', 'max-height', 'width', 'height',
    'flex-grow', 'flex-shrink', 'flex-basis', 'display', 'position', 'overflow-x', 'overflow-y',
    'align-items', 'justify-content', 'top', 'right', 'bottom', 'left', 'z-index']);
  // Logical → physical (LTR), so boxes collapse into familiar shorthands.
  const LOGICAL = {
    'padding-inline-start': 'padding-left', 'padding-inline-end': 'padding-right',
    'padding-block-start': 'padding-top', 'padding-block-end': 'padding-bottom',
    'margin-inline-start': 'margin-left', 'margin-inline-end': 'margin-right',
    'margin-block-start': 'margin-top', 'margin-block-end': 'margin-bottom',
    'inset-inline-start': 'left', 'inset-inline-end': 'right', 'inset-block-start': 'top', 'inset-block-end': 'bottom',
  };

  const blobFor = (src) => {
    try {
      const d = new URL(src).searchParams.get('domain');
      if (d && window.__ASSETS[d]) return window.__ASSETS[d];
    } catch {}
    return null;
  };

  function styleFor(el, isRoot) {
    const cs = getComputedStyle(el);
    const parentCs = el.parentElement && el !== root ? getComputedStyle(el.parentElement) : null;
    const ns = el.namespaceURI === 'http://www.w3.org/2000/svg' ? 'svg' : 'html';
    const probe = probeFor(el.tagName.toLowerCase(), ns);
    const out = new Map();
    const decl = declared.get(el) || new Map();
    for (const [p0, authored] of decl) {
      const p = LOGICAL[p0] || p0;
      let v = cs.getPropertyValue(p);
      if (!v) continue;
      // Keep authored values that carry intent (100%, 1, 0.14em, gradients), else the resolved one.
      const a = (authored || '').trim();
      if (a && !a.includes('var(') && !/^(initial|unset|inherit|revert)/.test(a) && !/calc\(/.test(a)) v = a;
      if (p === 'line-height' && /^[\d.]+$/.test(a)) v = a;
      if (INHERITED.has(p)) {
        if (!isRoot && parentCs && parentCs.getPropertyValue(p) === cs.getPropertyValue(p) && p !== 'line-height') continue;
      } else if (!ALWAYS.has(p) && probe.getPropertyValue(p) === cs.getPropertyValue(p)) {
        continue;
      }
      out.set(p, v);
    }
    if (isRoot) {
      out.set('width', meta.w + 'px');
      out.set('height', meta.h + 'px');
      out.set('box-sizing', 'border-box');
      out.set('font-size', '16px');
      out.set('line-height', '1.5');
      out.set('overflow', 'hidden');
      out.set('position', 'relative');
      for (const p of ['font-family', 'color', 'background-color', 'letter-spacing', 'font-feature-settings', '-webkit-font-smoothing']) {
        const v = cs.getPropertyValue(p);
        if (v) out.set(p, v);
      }
    }
    return collapse(out);
  }

  function collapse(m) {
    const quad = (names, short) => {
      const vals = names.map((n) => m.get(n));
      if (vals.every((v) => v !== undefined)) {
        names.forEach((n) => m.delete(n));
        const [t, r, b, l] = vals;
        m.set(short, t === r && r === b && b === l ? t : t === b && r === l ? `${t} ${r}` : `${t} ${r} ${b} ${l}`);
      }
    };
    quad(['padding-top', 'padding-right', 'padding-bottom', 'padding-left'], 'padding');
    quad(['margin-top', 'margin-right', 'margin-bottom', 'margin-left'], 'margin');
    quad(['border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width'], 'border-width');
    quad(['border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style'], 'border-style');
    quad(['border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color'], 'border-color');
    quad(['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'], 'border-radius');
    if (m.get('row-gap') !== undefined && m.get('row-gap') === m.get('column-gap')) { m.set('gap', m.get('row-gap')); m.delete('row-gap'); m.delete('column-gap'); }
    if (m.get('overflow-x') !== undefined && m.get('overflow-x') === m.get('overflow-y')) { m.set('overflow', m.get('overflow-x')); m.delete('overflow-x'); m.delete('overflow-y'); }
    return m;
  }

  const VOID = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'source', 'area', 'col', 'wbr']);
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\{\{/g, '{&#123;');
  const escAttr = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/\{\{/g, '{&#123;');
  const missing = [];

  function ser(node, isRoot) {
    if (node.nodeType === 3) return esc(node.data);
    if (node.nodeType !== 1) return '';
    const el = node;
    const tag = el.tagName.toLowerCase();
    const inSvgChild = el.namespaceURI === 'http://www.w3.org/2000/svg' && tag !== 'svg';
    let attrs = '';
    for (const name of el.getAttributeNames()) {
      if (name === 'class' || name === 'style' || name === 'autofocus' || name.startsWith('data-')) continue;
      let v = el.getAttribute(name);
      if (tag === 'img' && name === 'src') {
        const b = blobFor(v);
        if (!b) missing.push(v);
        v = b || '';
      }
      attrs += ` ${name}="${escAttr(v)}"`;
    }
    if (!inSvgChild) {
      const s = [...styleFor(el, isRoot)].map(([p, v]) => `${p}: ${v.replace(/"/g, "'")}`).join('; ');
      if (s) attrs += ` style="${escAttr(s)}"`;
    }
    if (VOID.has(tag)) return `<${tag}${attrs}>`;
    let inner = '';
    for (const c of el.childNodes) inner += ser(c, false);
    return `<${tag}${attrs}>${inner}</${tag}>`;
  }

  const content = root.querySelector('main') || root.firstElementChild;
  const h = meta.h || Math.round(content.getBoundingClientRect().height);
  meta.h = h;
  root.style.height = h + 'px';
  const markup = ser(root, true);
  const payload = JSON.stringify({ markup, w: meta.w, h, missing });
  document.body.setAttribute('data-out', btoa(unescape(encodeURIComponent(payload))));
})();
