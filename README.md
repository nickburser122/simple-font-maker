# Inkwell 0.3.0 · static preview

Open `index.html` via HTTP. The footer’s **Download source ZIP** assembles the native Svelte/Vite tree for GitHub. Run the npm commands below in that extracted directory, not in this preview wrapper. No production URL has been deployed here.

`source.zip` is the unchanged upstream snapshot from https://github.com/nickburser122/simple-font-maker at df8668b1df27707f81f1592d540fb041cc6b318a. `build.js` overlays the studio components, typography, proof controls and tests; `start.js` compiles them for this static preview only. The upstream installation and offline behavior described below applies to the Vite production build, not the preview.

Print now includes an example toggle, enlarged and paged previews and an on-screen ink pad. Pad strokes are temporary until submitted to Capture; submitting creates local sheet images using the existing project and IndexedDB paths. Proof text presets, inverse colors and tracking are preview-only. The preview was checked on desktop and mobile and with a one-letter export to all formats. Run the native checks and full test suite before release.

# Handwriting Font Maker

Turn your handwriting into an installable font. Everything runs in the browser tab: photos are never uploaded.

1. **Print** a template sheet (basic, extended or Latin character set; A4 or Letter).
2. **Capture** each filled-in sheet with a photo or scan. Corners are found from the printed markers and the page number from a small printed code.
3. **Refine** the traced glyphs: threshold, smoothness, spacing, per-glyph nudge, scale, bearings and source.
4. **Export** `.otf`, `.ttf`, `.woff` or `.woff2`, and save the project as a `.fontproject` file to continue later.

## Character sets

| set | glyphs | pages (A4 / Letter) |
| --- | --- | --- |
| basic | 72 | 1 / 1 |
| extended | 92 | 2 / 2 |
| latin | 159 | 2 / 3 |

`latin` is `extended` plus accented letters (À to ÿ, ß, œ, Œ) and ¿ ¡ « » – — …. The first 92 positions are identical to `extended`, so sheets printed for either set line up.

## Page detection

Each template page carries a six-module code near the top-right marker: a guard module, four bits for the page number and a parity bit. When a photo is added, the code is read from the straightened page and the capture is assigned to that page. Sheets printed before the code existed, or photos where it cannot be read, fall back to the first free page. Changing the page or moving the corners by hand turns detection off for that capture.

## Alternate shapes

Photograph a page more than once (or fill several sheets) and enable **alternate shapes** on the refine step. Up to three extra samples of each letter are exported as alternate glyphs (`.alt`, `.alt2`, `.alt3`), and a `calt` feature cycles through them within a word, so repeated letters do not look stamped. The cycle restarts at spaces and at letters that have no alternate. In the glyph panel you can choose which samples a letter uses. Applications that do not apply contextual alternates simply show the first shape.

## Kerning

The kerning slider (default 50% for new projects, 0% for projects saved before it existed) measures how close neighbouring outlines get, in 20-unit bands, and tightens pairs that sit looser than the font's typical gap. It is written as a class-based GPOS `kern` table, so alternates share their base letter's kerning.

## Export formats

| format | notes |
| --- | --- |
| `.otf` | CFF outlines, the reference output |
| `.ttf` | cubic outlines converted to quadratics (0.8 unit tolerance), correct winding, `glyf`/`loca`/`gasp` |
| `.woff` | zlib-compressed container |
| `.woff2` | Brotli-compressed container (the encoder loads only when you ask for it) |

All formats carry the same kerning and alternates. Version, copyright and license are editable on the export step. Vertical metrics are identical across platforms (typographic ascender/descender with `USE_TYPO_METRICS`), and the Windows clipping metrics always cover the real glyph extremes.

## Photos

Automatic thresholding flattens uneven lighting by dividing each cell by a per-block paper brightness estimate, then places the threshold midway between paper and ink using only pixels inside the writing grid. This copes with cast shadows, pencil, blur and sensor noise (see `tests/robustness.test.ts`). Glare that washes out the paper cannot be recovered; those cells are flagged as missing so you can re-shoot. A manual threshold is applied to the raw photo exactly as set, and **adaptive** remains available.

## Themes

The footer switch offers system, light and dark. The choice is stored in `localStorage`, applied before first paint by `public/theme-init.js`, follows OS changes while on system, and syncs across tabs. Scans and template sheets stay paper-white in both themes.

## Saving and tabs

Work is saved in the browser (IndexedDB) a moment after each change, so a reload picks up where you left off. Photos are stored next to the session. If the browser refuses to store a photo (storage full), the footer says so and the traced glyphs for that photo are kept in the session instead; only the photo itself is lost on reload. If the session itself cannot be saved, the footer says that too: use **save project** on the export step to keep a copy.

Only one tab writes the saved session at a time (a Web Lock held for the life of the tab). A second tab opened on the same site can read and work, but its changes are not saved and it cannot erase the stored project; the footer tells you so. Close the other tab and reload to continue there. Browsers without the Web Locks API save from every tab.

## Install

The app is an installable web app: it ships a manifest and icons, and the service worker caches every file after the first visit, so it also works offline. Use your browser's install option, or add it to the home screen on a phone.

## Development

```
npm install
npm run dev
npm run check
npm test
npm run build
npm run test:e2e
```

`npm test` runs the unit tests (vitest). `npm run test:e2e` builds the app and drives it in Chromium with Playwright: it generates a filled-in sheet from the app's own template, uploads it, downloads every font format, and checks phone layout, touch targets, keyboard use and WCAG 2.2 AA (axe-core) in both themes. Install a browser first with `npx playwright install chromium`, or point `PLAYWRIGHT_BROWSERS_PATH` at an existing install.

## Layout

| path | what lives there |
| --- | --- |
| `src/template` | sheet geometry, SVG rendering, page code |
| `src/vision` | marker detection, warping, cell extraction, page code reading |
| `src/trace` | potrace wrapper, trace cache |
| `src/font` | outline mapping, OpenType build, alternates (GSUB), kerning (GPOS), TrueType, WOFF and WOFF2 writers |
| `src/store` | app state, persistence, project files |
| `src/worker` | image and font work off the main thread |
| `src/app` | Svelte components |
| `tests`, `e2e` | unit and end-to-end tests |
