// The browser's own interface (tabs, bubbles, menus, tooltips) takes its font family from the language file: the
// entry that says "default", followed by the size in percent. This sets that family in every language file of a folder.
//   node uifont.mjs <locales folder> [family]
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { read, write, text, pack } from './pak.mjs';
const [, , dir, family = 'Consolas'] = process.argv; let changed = 0, files = 0;
for (const f of readdirSync(dir).filter(f => f.endsWith('.pak'))) {
  const pak = read(join(dir, f)); files++;
  for (let i = 0; i + 1 < pak.res.length; i++) {
    let a, b; try { a = text(pak.res[i].data); b = text(pak.res[i + 1].data); } catch { continue; }
    if ((a.s === 'default' || a.s === family) && /^\d{2,3}$/.test(b.s)) { if (a.s !== family) { pak.res[i].data = pack(a.kind, family); write(join(dir, f), pak); } changed++; break; }
  }
}
console.log(`uifont: ${changed} of ${files} language files use ${family}`);
if (!changed || changed !== files) { console.error('uifont: a language file has no interface font entry; this Chromium version moved it'); process.exit(1); }
