// Restyle the browser's built-in pages (settings, extensions, history, ...) in a built resources.pak: the editor's look
// (mono font, square corners). Only style text changes; no page logic is touched. Runs after a build (minutes, no compile).
//   node restyle.mjs <resources.pak in> <resources.pak out>
import { read, write, text, pack } from './pak.mjs';
const FONT = `Consolas, "Cascadia Mono", "Cascadia Code", monospace`;
const SQUARE = 2;   // px: every corner that was rounder than this
const [, , src, out] = process.argv;
if (!src || !out) { console.error('usage: node restyle.mjs <in.pak> <out.pak>'); process.exit(2); }
// The editor's dark palette, as the variables the pages already read (dark mode only: a light-mode browser keeps
// Chromium's light pages). Appended to the text style sheet that the pages link.
const PALETTE = `
/* agents-editor-browser look */
@media (prefers-color-scheme: dark) {
  html {
    --color-sys-surface: #12161f !important; --color-sys-base: #12161f !important; --color-sys-base-container: #151a24 !important;
    --color-sys-surface1: #151a24 !important; --color-sys-surface2: #171d28 !important; --color-sys-surface3: #1b222d !important;
    --color-sys-surface4: #1e2632 !important; --color-sys-surface5: #202835 !important; --color-sys-surface-variant: #1b222d !important;
    --color-sys-surface-container: #151a24 !important; --color-sys-surface-container-low: #131822 !important;
    --color-sys-surface-container-lowest: #0e121a !important; --color-sys-surface-container-high: #1b222d !important;
    --color-sys-surface-container-highest: #202835 !important; --color-sys-neutral-container: #151a24 !important;
    --color-sys-on-surface: #d6dde3 !important; --color-sys-on-surface-subtle: #8f9aa5 !important;
    --color-sys-on-surface-variant: #aab4bd !important; --color-sys-on-surface-secondary: #8f9aa5 !important;
    --color-sys-primary: #7cc8ea !important; --color-sys-on-primary: #0e121a !important;
    --color-sys-primary-container: #17303d !important; --color-sys-on-primary-container: #cfeaf7 !important;
    --color-sys-tonal-container: #1a2632 !important; --color-sys-on-tonal-container: #eef2f5 !important;
    --color-sys-tonal-outline: #56697a !important; --color-sys-divider: #2a3440 !important; --color-sys-outline: #56697a !important;
    --color-sys-neutral-outline: #3b4651 !important; --color-sys-outline-variant: #2a3440 !important;
    --color-sys-state-hover-on-subtle: rgba(124, 200, 234, .06) !important; --color-sys-state-focus-ring: #7cc8ea !important;
    --color-webui-card-background: #151a24 !important; --cr-card-background-color: #151a24 !important;
    --cr-separator-color: #2a3440 !important; --cr-card-shadow: 0 0 0 1px #2a3440 !important;
    --cr-primary-text-color: #d6dde3 !important; --cr-secondary-text-color: #8f9aa5 !important; --cr-link-color: #7cc8ea !important;
    --google-blue-300: #7cc8ea !important; --google-blue-300-rgb: 124, 200, 234 !important;
    --google-grey-900: #12161f !important; --google-grey-900-rgb: 18, 22, 31 !important;
    --google-grey-900-white-4-percent: #151a24 !important; --google-grey-800: #1b222d !important; --google-grey-700: #2a3440 !important;
    --google-grey-500: #8f9aa5 !important; --google-grey-200: #d6dde3 !important;
  }
}
`;
// Rules added inside shared component styles. Each names the exact text it follows; the count is reported so a
// Chromium release that moved the code shows up as 0.
const NAV_AFTER = '.cr-nav-menu-item:focus:not([selected]):not(:hover){background:transparent}';
const NAV = '.cr-nav-menu-item{border-radius:0!important;font-size:13px!important;font-weight:400!important;min-height:30px!important;padding-block:7px!important;margin-inline:0!important}' +
  '.cr-nav-menu-item:hover{background:rgba(124,200,234,.04)!important}' +
  '.cr-nav-menu-item[selected]{background:rgba(124,200,234,.07)!important;color:#fff!important;--iron-icon-fill-color:#7cc8ea!important}' +
  ".cr-nav-menu-item[selected]::before{content:'❯';position:absolute;inset-inline-start:7px;color:#e2a23c;font-size:12px}";
const TITLE_OLD = 'h1{flex:1;font-size:170%;font-weight:var(--cr-toolbar-header-font-weight,500);letter-spacing:.25px;';
const TITLE_NEW = 'h1{flex:1;font-size:12px;font-weight:500;letter-spacing:.2em;text-transform:uppercase;';
// More shared parts, each as [name, exact text it attaches to, 'after' (add rules behind it) or 'swap', new text].
const BR = (sel, a, b) => `${sel}{content:'';position:absolute;width:7px;height:7px;border:1px solid #7cc8ea;pointer-events:none;${a}:-1px;${b}:-1px;border-${a === 'left' ? 'right' : 'left'}:0;border-${b === 'top' ? 'bottom' : 'top'}:0}`;
const PARTS = [
  // switch: a thin square outline with a small square knob, cyan when on
  ['switch', ':host([checked]) #ink{color:var(--cr-toggle-checked-ripple-color)}', 'after',
    ':host{--cr-toggle-bar-width:30px!important}:host,:host(:active),:host([checked]),:host([checked]:active){--cr-toggle-knob-diameter:8px!important}' +
    '#bar{background-color:transparent!important;border:1px solid #55616d!important;height:14px!important}:host([checked]) #bar{border-color:#7cc8ea!important}' +
    ':host([disabled]) #bar{border-color:#3d4954!important}' +
    '#knob{border-radius:0!important;background-color:#6b7783!important;--cr-toggle-knob-center-edge-distance_:7px!important}' +
    ':host([checked]) #knob,:host([checked]:hover) #knob,:host([checked]:active) #knob{background-color:#7cc8ea!important}' +
    ':host([disabled]) #knob{background-color:#3d4954!important}:host(:hover) #knob::before{display:none!important}'],
  // search field: a dark field with one steel line; corner brackets instead of a glow while it has focus
  ['search field', ':host([narrow][showing-search]) .spinner{margin-inline-start:var(--cr-toolbar-search-icon-margin-inline-start,18px)}', 'after',
    ':host(:not([narrow])){background:#0c1017!important;border:1px solid #2a3440;box-sizing:border-box;height:30px!important;overflow:visible!important}' +
    ':host(:not([narrow])) #background,:host(:not([narrow])) #stateBackground{display:none!important}' +
    ':host([search-focused_]:not([narrow])){outline:none!important;border-color:transparent}' +
    BR(':host([search-focused_]:not([narrow]))::before', 'left', 'top') + BR(':host([search-focused_]:not([narrow]))::after', 'right', 'bottom') +
    '#searchTerm,input{font-weight:400!important}'],
  // no product logo beside the page title
  ['title logo', ':host([always-show-logo]) picture,:host(:not([narrow])) picture{display:initial;margin-inline-end:16px}', 'swap',
    ':host([always-show-logo]) picture,:host(:not([narrow])) picture{display:none;margin-inline-end:16px}'],
  // section headings inside pages: small, uppercase, dim
  ['section heading', '.section-header{color:var(--cr-primary-text-color);font-size:123%;font-weight:400;letter-spacing:.25px;', 'swap',
    '.section-header{color:#aab4bd;font-size:10.5px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;'],
  ['section title', '.cr-title-text{color:var(--cr-title-text-color);font-size:107.6923%;font-weight:500}', 'swap',
    '.cr-title-text{color:#aab4bd;font-size:10.5px;font-weight:500;letter-spacing:.16em;text-transform:uppercase}'],
];
const pak = read(src); const n = { resources: 0, font: 0, corners: 0, palette: 0, nav: 0, title: 0 };
// a corner declaration (border-radius, border-*-radius, or a custom property named ...radius / --sys-shape-corner-*) whose
// value is made of plain lengths only: every px length above SQUARE becomes SQUARE. Percent (circles) and var() stay.
const CORNER = /((?:^|[;{\s"'`])(?:border(?:-[a-z]+){0,2}-radius|--[a-z0-9-]*radius[a-z0-9-]*|--sys-shape-corner-[a-z0-9-]+)\s*:\s*)((?:\d*\.?\d+px|0)(?:\s+(?:\d*\.?\d+px|0)){0,3})(?=\s*(?:!important)?\s*[;}"'`]|\s*$)/gm;
for (const r of pak.res) {
  let t; try { t = text(r.data); } catch { continue; }
  if (t.s.length > 6e6 || /[\x00-\x08]/.test(t.s.slice(0, 400))) continue;   // pictures, fonts, binary data
  let s = t.s;
  const sheet = /\$i18nRaw\{fontfamily(Md)?\}/.test(s) && /^\s*\/\*/.test(s) && !/<html|<!doctype/i.test(s);   // text_defaults(.md).css
  s = s.replace(/\$i18nRaw\{fontfamily(Md)?\}/g, () => { n.font++; return FONT; });
  if (sheet) { s += PALETTE; n.palette++; }
  if (s.includes(NAV_AFTER)) { s = s.split(NAV_AFTER).join(NAV_AFTER + NAV); n.nav++; }
  if (s.includes(TITLE_OLD)) { s = s.split(TITLE_OLD).join(TITLE_NEW); n.title++; }
  for (const [name, at, how, add] of PARTS) if (s.includes(at)) { s = s.split(at).join(how === 'after' ? at + add : add); n[name] = (n[name] || 0) + 1; }
  s = s.replace(CORNER, (all, head, value) => {
    const next = value.replace(/(\d*\.?\d+)px/g, (m, v) => (+v > SQUARE ? SQUARE + 'px' : m));
    if (next === value) return all; n.corners++; return head + next; });
  if (s !== t.s) { r.data = pack(t.kind, s); n.resources++; }
}
write(out, pak);
console.log(`restyle: ${n.resources} of ${pak.res.length} resources changed (font ${n.font}, corners ${n.corners}, palette sheets ${n.palette}, side lists ${n.nav}, titles ${n.title})`);
console.log('restyle parts: ' + PARTS.map(([name]) => `${name} ${n[name] || 0}`).join(', '));
if (!n.font || !n.corners || !n.palette || !n.nav || !n.title || PARTS.some(([name]) => !n[name])) { console.error('restyle: a step matched nothing; this Chromium version moved that code'); process.exit(1); }
