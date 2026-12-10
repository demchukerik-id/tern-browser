// The short browser menu: Extensions, Bookmarks, Downloads, History, Settings, Exit. Each opens its page in a tab;
// Exit closes every window (the browser saves the session and ends).
const IC = {
  ext: '<path d="M3 6h3V4.5a1.5 1.5 0 0 1 3 0V6h3v3h1.5a1.5 1.5 0 0 1 0 3H12v3H3z"/>',
  bm: '<path d="M9 2.5l2 4.2 4.5.6-3.3 3.1.8 4.5L9 12.7l-4 2.2.8-4.5L2.5 7.3 7 6.7z"/>',
  dl: '<path d="M9 3v8M5.5 8L9 11.5 12.5 8M3.5 14.5h11"/>',
  hi: '<circle cx="9" cy="9" r="6"/><path d="M9 5.5V9l2.5 1.5"/>',
  set: '<circle cx="9" cy="9" r="2.2"/><path d="M9 2.5v2M9 13.5v2M2.5 9h2M13.5 9h2M4.4 4.4l1.4 1.4M12.2 12.2l1.4 1.4M4.4 13.6l1.4-1.4M12.2 5.8l1.4-1.4"/>',
  exit: '<path d="M7 3H3.5v12H7M8 9h7M12 6l3 3-3 3"/>',
};
const ITEMS = [
  { id: 'ext', name: 'Extensions', url: 'chrome://extensions/' },
  { id: 'bm', name: 'Bookmarks', key: 'Ctrl+Shift+O', url: 'chrome://bookmarks/' },
  { id: 'dl', name: 'Downloads', key: 'Ctrl+J', url: 'chrome://downloads/' },
  { id: 'hi', name: 'History', key: 'Ctrl+H', url: 'chrome://history/' },
  { id: 'set', name: 'Settings', url: 'chrome://settings/' },
  { id: 'exit', name: 'Exit', sepBefore: true },
];
let at = 0;
const rows = document.getElementById('rows');
function paint() {
  rows.innerHTML = ITEMS.map((it, i) => (it.sepBefore ? '<div class="sep"></div>' : '') +
    `<button class="row${i === at ? ' on' : ''}" data-i="${i}"><svg class="ico" viewBox="0 0 18 18">${IC[it.id]}</svg><span>${it.name}</span>${it.key ? `<small>${it.key}</small>` : ''}</button>`).join('');
}
async function act(i) {
  const it = ITEMS[i];
  if (it.url) await chrome.tabs.create({ url: it.url });
  else for (const w of await chrome.windows.getAll()) await chrome.windows.remove(w.id).catch(() => {});
  window.close();
}
rows.addEventListener('click', (e) => { const r = e.target.closest('[data-i]'); if (r) act(+r.dataset.i); });
rows.addEventListener('mousemove', (e) => { const r = e.target.closest('[data-i]'); if (r && +r.dataset.i !== at) { at = +r.dataset.i; paint(); } });
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') at = (at + 1) % ITEMS.length;
  else if (e.key === 'ArrowUp') at = (at + ITEMS.length - 1) % ITEMS.length;
  else if (e.key === 'Enter') return void act(at);
  else return;
  e.preventDefault(); paint();
});
paint();
