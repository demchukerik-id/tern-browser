// Restyle the browser's built-in pages (settings, extensions, history, ...) in a built resources.pak: the editor's look
// (mono font, square corners). Only style text changes; no page logic is touched. Runs after a build (minutes, no compile).
//   node restyle.mjs <resources.pak in> <resources.pak out>
import { read, write, text, pack } from './pak.mjs';
const FONT = `Consolas, "Cascadia Mono", "Cascadia Code", monospace`;
const SQUARE = 2;   // px: every corner that was rounder than this
const [, , src, out] = process.argv;
if (!src || !out) { console.error('usage: node restyle.mjs <in.pak> <out.pak>'); process.exit(2); }
const pak = read(src); const n = { resources: 0, font: 0, corners: 0 };
// a corner declaration (border-radius, border-*-radius, or a custom property named ...radius / --sys-shape-corner-*) whose
// value is made of plain lengths only: every px length above SQUARE becomes SQUARE. Percent (circles) and var() stay.
const CORNER = /((?:^|[;{\s"'`])(?:border(?:-[a-z]+){0,2}-radius|--[a-z0-9-]*radius[a-z0-9-]*|--sys-shape-corner-[a-z0-9-]+)\s*:\s*)((?:\d*\.?\d+px|0)(?:\s+(?:\d*\.?\d+px|0)){0,3})(?=\s*(?:!important)?\s*[;}"'`]|\s*$)/gm;
for (const r of pak.res) {
  let t; try { t = text(r.data); } catch { continue; }
  if (t.s.length > 6e6 || /[\x00-\x08]/.test(t.s.slice(0, 400))) continue;   // pictures, fonts, binary data
  let s = t.s;
  s = s.replace(/\$i18nRaw\{fontfamily(Md)?\}/g, () => { n.font++; return FONT; });
  s = s.replace(CORNER, (all, head, value) => {
    const next = value.replace(/(\d*\.?\d+)px/g, (m, v) => (+v > SQUARE ? SQUARE + 'px' : m));
    if (next === value) return all; n.corners++; return head + next; });
  if (s !== t.s) { r.data = pack(t.kind, s); n.resources++; }
}
write(out, pak);
console.log(`restyle: ${n.resources} of ${pak.res.length} resources changed (font ${n.font}, corners ${n.corners})`);
