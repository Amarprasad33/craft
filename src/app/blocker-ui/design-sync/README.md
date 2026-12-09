# design-sync

Draws the craft Only Blocker UI (`src/app/blocker-ui`) as artboards for the
design canvas, so the design matches the code exactly.

- Canvas: https://claude.ai/artifact/QBcteUZ3HB6LoCV1ygUYiR ("Only Blocker v1"), Screens page, "v0.3 · …" rows.
- One-way: code → design. Edits made on the canvas don't come back here, and the next sync overwrites boards that changed in code.

## How it works

1. **Transpile.** The craft TSX (`popup/`, `lib/`, `welcome/`, `block/`) is transpiled with Next's bundled Babel into `out/.build`.
2. **Compile CSS.** `globals.css`, which imports `only-blocker.css`, goes through Tailwind exactly as the app does.
3. **Render scenes.** Every scene in `scenes.cjs` is rendered with React's server renderer.
   - Seeds mirror `stage.tsx`.
   - The clock is fixed at 7 Dec 2026, 2:10pm.
4. **Inline styles.** Headless Chrome opens each scene and runs `inliner.js`, which:
   - applies the scene's recipe, if any;
   - for every element, writes the properties craft's classes declare, resolved to final values, as inline styles;
   - points site icons at uploaded canvas assets (`assets.json`).
5. **Write artboards.** Each result becomes `out/project/<Board>.dc.html` (support.js line, fonts, a preflight-equivalent reset, the logic script, `$preview` size).
6. **Merge the index (optional).** With `--index`, the canvas's index is merged into `out/project/canvas.json`:
   - New boards go at the end of their row.
   - A new row goes below every v0.3 board.
   - Existing boards are never moved; only their size and title update.

## Run it

```sh
node src/app/blocker-ui/design-sync/sync.cjs                 # every board
node src/app/blocker-ui/design-sync/sync.cjs --only Pop-v03-Session   # boards whose name starts with this
node src/app/blocker-ui/design-sync/sync.cjs --index /path/to/canvas.json   # also merge the canvas index
```

Requirements:
- Google Chrome. Set `CHROME_PATH` if it's not at the default macOS location.
- Network access for Google Fonts while rendering.

Each board prints as `new`, `changed` or `same` compared with the previous run (`out/boards.json`). The ones to send are listed in `out/to-publish.json`.

## Publish (ask Claude)

The canvas is a claude.ai artifact, so publishing goes through Claude's Artifact tool:

1. Read the canvas's current `project/canvas.json` (Artifact `read`, `path: "project/canvas.json"`) and run `sync.cjs --index <that file>`.
2. Publish:
   - `url`: the canvas
   - `root`: `src/app/blocker-ui/design-sync/out`
   - `file_path`: `…/out/project/canvas.json`
   - `files`: each path in `out/to-publish.json`

   Send only new or changed boards. A board someone edited by hand on the canvas is refused rather than overwritten; re-read it and decide.

## When craft changes

- **New domain in a scene:** download its favicon, upload it to the canvas as an asset (Artifact publish with `asset: true`), and add the returned `/_blob/…` url to `assets.json`. The run reports domains with no asset.
- **Recipes** in `scenes.cjs` (errors, undo toast, edit mode, "Added …") name craft's exact selectors and classes. If the markup changes, the run stops with `FAILED <board>: recipe: …`. Update the recipe to match.
- **Design system sheet** (`ds.cjs`):
  - Token values are read from `only-blocker.css` on every run.
  - Component specimens use copies of craft's class strings. Update them when a component's classes change.
- **New states:** add a line to `POPUP` or `PAGES` in `scenes.cjs`. If the state can't be seeded through props, give it a recipe.

## Limits

- Boards are static. Hover, focus rings, motion, live countdowns and the menu's slide-in aren't shown; `transition`/`animation` are switched off before export.
- Site icons are fixed images. The extension reads Chrome's local favicon cache, which shows a generic globe for sites never visited.
- Welcome and block page boards are the 1280×800 page area, without the stage's browser frame.
- Boards are self-contained. Changing a token or the header on the canvas means editing every board, which is why the code is the source of truth and the canvas is regenerated from it.
