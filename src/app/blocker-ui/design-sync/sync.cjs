#!/usr/bin/env node
// design-sync: draws the craft Only Blocker UI as .dc.html artboards for the
// design canvas. See README.md.
//
//   node src/app/blocker-ui/design-sync/sync.cjs [--only <prefix>] [--index <canvas.json>]
//
// Output (gitignored): out/project/<board>.dc.html, out/boards.json and, with
// --index, out/project/canvas.json merged from the canvas's current index.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const HERE = __dirname;
const UI = path.resolve(HERE, '..'); // src/app/blocker-ui
const ROOT = path.resolve(HERE, '../../../..'); // craft repo
const OUT = path.join(HERE, 'out');
const BUILD = path.join(OUT, '.build');
const PAGES = path.join(OUT, '.pages');
const PROJECT = path.join(OUT, 'project');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// Boards show the UI at a fixed moment: 7 Dec 2026, 2:10pm local.
const FIXED = new Date(2026, 11, 7, 14, 10, 0).getTime();

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const only = opt('--only');
const indexIn = opt('--index');

const req = require('module').createRequire(path.join(ROOT, 'package.json'));

// 1. Transpile the craft UI (TSX) to CommonJS with Next's bundled Babel.
function transpile() {
  const babel = req('next/dist/compiled/babel/core');
  const presetTs = req('next/dist/compiled/babel/preset-typescript');
  const presetReact = req('next/dist/compiled/babel/preset-react');
  const cjs = req('next/dist/compiled/babel/plugin-transform-modules-commonjs');
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  fs.rmSync(BUILD, { recursive: true, force: true });
  for (const f of walk(UI)) {
    const rel = path.relative(UI, f);
    if (!/^(popup|lib|welcome|block)\//.test(rel) || !/\.tsx?$/.test(f)) continue;
    const { code } = babel.transformSync(fs.readFileSync(f, 'utf8'), {
      filename: f, babelrc: false, configFile: false,
      presets: [[presetTs, { isTSX: true, allExtensions: true }], [presetReact, { runtime: 'automatic' }]],
      plugins: [cjs],
    });
    const dest = path.join(BUILD, rel.replace(/\.tsx?$/, '.js'));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, code);
  }
}

// 2. Compile craft's CSS (globals.css imports only-blocker.css) with Tailwind.
async function compileCss() {
  const postcss = req('postcss');
  const tw = req('@tailwindcss/postcss');
  const from = path.join(ROOT, 'src/app/globals.css');
  const r = await postcss([tw({ base: ROOT })]).process(fs.readFileSync(from, 'utf8'), { from });
  return r.css;
}

// 3. Token values per theme, straight from only-blocker.css.
function parseTokens() {
  const css = fs.readFileSync(path.join(UI, 'only-blocker.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const vars = (block) => Object.fromEntries([...block.matchAll(/--color-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const theme = css.match(/@theme\s*{([\s\S]*?)\n}/);
  const light = css.match(/\.only-blocker\[data-theme='light'\]\s*{([\s\S]*?)\n}/);
  if (!theme || !light) throw new Error('could not find the token blocks in only-blocker.css');
  return { dark: vars(theme[1]), light: vars(light[1]) };
}

// Same reset as the Tailwind preflight craft runs on, so defaults match.
const RESET = (placeholder) => `body{margin:0}
*,::before,::after{box-sizing:border-box;margin:0;padding:0;border:0 solid}
h1,h2,h3,h4,h5,h6{font-size:inherit;font-weight:inherit}
a{color:inherit;text-decoration:inherit}
ol,ul,menu{list-style:none}
img,svg{display:block;vertical-align:middle}
img{max-width:100%;height:auto}
button,input{font:inherit;font-feature-settings:inherit;letter-spacing:inherit;color:inherit;border-radius:0;background-color:transparent;opacity:1}
button{cursor:pointer}
input::placeholder{opacity:1;color:${placeholder}}`;
const FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=Geist+Mono:wght@400;500&amp;display=swap">';
const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function scenePage(board, css, inliner, assets) {
  const vh = board.rootClass.includes('ob-viewport') ? `--ob-vh:${board.h}px;` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escHtml(board.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&family=Inter:wght@400;500;600&display=block" rel="stylesheet">
<style>${css}</style>
<style>:root{--font-inter:'Inter';--font-geist-mono:'Geist Mono'}html,body{margin:0;background:#000}</style>
</head><body>
<div data-export-root class="${board.rootClass}" data-theme="${board.theme}" style="width:${board.w}px;${board.h ? `height:${board.h}px;` : ''}${vh}">${board.html}</div>
<script>window.__ASSETS=${JSON.stringify(assets)};window.__RECIPE=${JSON.stringify(board.recipe || '')};window.__META=${JSON.stringify({ title: board.title, w: board.w, h: board.h })};</script>
<script>${inliner}</script>
</body></html>`;
}

function artboard(board, data) {
  const placeholder = board.theme === 'light' ? '#6B6B6B' : '#8C8C8C';
  const props = JSON.stringify({ $preview: { width: data.w, height: data.h } });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escHtml(board.title)}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
${FONTS}
<style>
${RESET(placeholder)}
</style>
</helmet>
${data.markup}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='${props}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
}

// 4. Merge boards into the canvas index without moving anything that's there.
function mergeIndex(idx, rows, boards, results) {
  const isV03 = (p) => /-v03-|^Toolbar-v03|^DS-v03/.test(p);
  const onScreens = (b) => !b.page || b.page === 'screens';
  // Row membership comes from every defined board, so --only runs place correctly.
  const rowOf = Object.fromEntries(boards.map((b) => [b.file + '.dc.html', b.row]));
  const added = [];
  const updated = [];
  const overlaps = (x, y, w, h, self) => Object.entries(idx.boards).some(([k, b]) => k !== self && onScreens(b) &&
    x < b.x + b.w && b.x < x + w && y < b.y + b.h && b.y < y + h);

  for (const r of results) {
    const p = r.file + '.dc.html';
    const existing = idx.boards[p];
    if (existing) {
      if (existing.w !== r.w || existing.h !== r.h || existing.title !== r.title) updated.push(p);
      Object.assign(existing, { w: r.w, h: r.h, title: r.title });
      continue;
    }
    const row = rows.find((x) => x.id === r.row);
    const mates = Object.entries(idx.boards).filter(([k]) => rowOf[k] === r.row);
    let x, y;
    if (mates.length) {
      y = Math.min(...mates.map(([, b]) => b.y));
      x = Math.max(...mates.map(([, b]) => b.x)) + row.gap;
    } else {
      // New row: below every v0.3 board, under a title note.
      const v03 = Object.entries(idx.boards).filter(([k]) => isV03(k)).map(([, b]) => b);
      y = (v03.length ? Math.max(...v03.map((b) => b.y + b.h)) : 6200) + 120 + 300;
      x = v03.length ? Math.min(...v03.map((b) => b.x)) : 11635;
    }
    while (overlaps(x, y, r.w, r.h, p)) x += 80;
    idx.boards[p] = { x, y, w: r.w, h: r.h, title: r.title };
    idx.order.push(p);
    added.push(p);
    if (!idx.notes[row.id]) {
      idx.notes[row.id] = { kind: 'title1', maxW: 1440, text: row.title, w: 240, x, y: y - 300 };
      idx.noteOrder = [...(idx.noteOrder || []), row.id];
    }
  }
  // The source sticky (if present) stays just right of the first popup row.
  const first = Object.entries(idx.boards).filter(([k]) => rowOf[k] === rows[0].id).map(([, b]) => b);
  if (idx.notes.v03src && first.length) {
    idx.notes.v03src.x = Math.max(...first.map((b) => b.x + b.w)) + 120;
    idx.notes.v03src.y = Math.min(...first.map((b) => b.y));
  }
  // Keep each row title as wide as its row.
  for (const row of rows) {
    const note = idx.notes[row.id];
    const mates = Object.entries(idx.boards).filter(([k]) => rowOf[k] === row.id).map(([, b]) => b);
    if (note && mates.length) note.maxW = Math.max(900, Math.max(...mates.map((b) => b.x + b.w)) - note.x);
  }
  return { added, updated };
}

async function main() {
  console.log('transpiling craft UI…');
  transpile();
  console.log('compiling CSS…');
  const css = await compileCss();
  const tokens = parseTokens();

  // Fixed clock for everything that renders (Date.now() and new Date()).
  const RealDate = Date;
  global.Date = class extends RealDate {
    constructor(...a) { if (a.length === 0) super(FIXED); else super(...a); }
    static now() { return FIXED; }
  };
  const React = req('react');
  const { renderToStaticMarkup } = req('react-dom/server');
  const { rows, boards } = require('./scenes.cjs')({ build: BUILD, React, render: renderToStaticMarkup, now: FIXED, tokens });
  global.Date = RealDate;

  const inliner = fs.readFileSync(path.join(HERE, 'inliner.js'), 'utf8');
  const assets = JSON.parse(fs.readFileSync(path.join(HERE, 'assets.json'), 'utf8'));
  fs.rmSync(PAGES, { recursive: true, force: true });
  fs.mkdirSync(PAGES, { recursive: true });
  fs.mkdirSync(PROJECT, { recursive: true });

  const prevFile = path.join(OUT, 'boards.json');
  const prev = fs.existsSync(prevFile) ? Object.fromEntries(JSON.parse(fs.readFileSync(prevFile, 'utf8')).map((b) => [b.file, b.hash])) : {};
  const selected = boards.filter((b) => !only || b.file.startsWith(only));
  const results = [];
  let failed = 0;

  for (const b of selected) {
    global.Date = class extends RealDate {
      constructor(...a) { if (a.length === 0) super(FIXED); else super(...a); }
      static now() { return FIXED; }
    };
    const html = b.markup().replace(/<link rel="preload"[^>]*\/>/g, '');
    global.Date = RealDate;
    const pageFile = path.join(PAGES, b.file + '.html');
    fs.writeFileSync(pageFile, scenePage({ ...b, html }, css, inliner, assets));
    const dom = spawnSync(CHROME, ['--headless=new', '--disable-gpu', '--window-size=1600,1200',
      '--virtual-time-budget=10000', '--dump-dom', 'file://' + pageFile], { encoding: 'utf8', timeout: 120000 }).stdout || '';
    const err = dom.match(/data-error="([^"]*)"/);
    const out = dom.match(/data-out="([^"]+)"/);
    if (err || !out) {
      failed++;
      console.log(`FAILED  ${b.file}: ${err ? err[1].replace(/&quot;/g, '"') : 'no output (is Chrome at CHROME_PATH?)'}`);
      continue;
    }
    const data = JSON.parse(Buffer.from(out[1].replace(/&amp;/g, '&'), 'base64').toString('utf8'));
    const doc = artboard(b, data);
    fs.writeFileSync(path.join(PROJECT, b.file + '.dc.html'), doc);
    const hash = crypto.createHash('sha1').update(doc).digest('hex').slice(0, 12);
    const status = !prev[b.file] ? 'new' : prev[b.file] === hash ? 'same' : 'changed';
    if (data.missing.length) console.log(`  ${b.file}: no asset for ${data.missing.join(', ')} (add to assets.json)`);
    results.push({ file: b.file, title: b.title, row: b.row, theme: b.theme, w: data.w, h: data.h, hash, status });
    console.log(`${status.padEnd(7)} ${b.file.padEnd(36)} ${data.w}×${data.h}`);
  }

  // Keep hashes of boards not drawn this run (--only) for the next comparison.
  const merged = Object.values({ ...Object.fromEntries(Object.entries(prev).map(([file, hash]) => [file, { file, hash }])), ...Object.fromEntries(results.map((r) => [r.file, r])) });
  fs.writeFileSync(prevFile, JSON.stringify(merged, null, 2));

  // To publish: boards that changed since the last run, plus (with --index)
  // boards the canvas doesn't have yet.
  let notOnCanvas = new Set();
  if (indexIn) {
    const idx = JSON.parse(fs.readFileSync(indexIn, 'utf8'));
    notOnCanvas = new Set(results.filter((r) => !idx.boards[r.file + '.dc.html']).map((r) => r.file));
    const { added, updated } = mergeIndex(idx, rows, boards, results);
    fs.writeFileSync(path.join(PROJECT, 'canvas.json'), JSON.stringify(idx, null, 2));
    console.log(`\nindex: ${added.length} board(s) added, ${updated.length} resized/renamed → out/project/canvas.json`);
  }
  const send = results.filter((r) => r.status !== 'same' || notOnCanvas.has(r.file)).map((r) => `project/${r.file}.dc.html`);
  console.log(`\n${results.length} drawn, ${send.length} to publish (new or changed), ${failed} failed.`);
  fs.writeFileSync(path.join(OUT, 'to-publish.json'), JSON.stringify(send, null, 2));
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
