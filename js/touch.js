/* Phones: the deck IS the remote. The faceplates are scaled as one picture, so a real key can be ~13 px tall
   on a 390 px screen. On touch screens every tap on a deck is routed to the NEAREST key (within REACH px of
   its edge), which gives each key the whole surrounding area as its hit-zone instead of its drawn outline.
   A tap on the display glass itself (not on a key) flips to the next Spectrum Analyzer pattern
   (normal → SPACE → TYPE A-D → CHROME → DOLPHIN → DUNGEON → PIPES → CANDY → normal), so the visualizers never need a magnifying glass.

   iPhone Safari: a tap only becomes a "click" when the tapped element is clickable. The keys are
   pointer-events:none on phones, so the tap lands on the faceplate <div>; a click listener on `document`
   does NOT make that div clickable, so iOS fired no click at all and no deck key worked (SOURCE, DISP,
   SPACE / TYPE A-D / CHROME-CANDY, MUTE, VOL). The listener now sits on the deck elements themselves and the faceplate
   has cursor:pointer (css), which is what WebKit needs to turn the tap into a click. */
(function () {
  if (!matchMedia('(pointer:coarse)').matches) return;
  const REACH = 26, GLASS_REACH = 6;
  document.documentElement.classList.add('touch-keys');
  const dist = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
  const inside = (r, x, y) => r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  function nearest(deck, x, y, reach) {
    let best = null, bd = reach;
    deck.querySelectorAll('.k').forEach(k => { const r = k.getBoundingClientRect(); if (!r.width) return; const d = dist(r, x, y); if (d <= bd) { bd = d; best = k; } });
    return best;
  }
  window.ETB_nearestKey = (deck, x, y) => nearest(deck, x, y, REACH);
  // the display that shows the Spectrum Analyzer on this deck: Night Rider / Multi-CD main VFD, Stack EQ window, Touch screen
  function glassAt(deck, x, y) {
    if (deck.id !== 'deck') return null;
    for (const el of deck.querySelectorAll('.vwin canvas[data-vfd="main"], .vwin canvas[data-vfd="eq"], [data-ts="vis"]')) {
      const r = (el.closest('.vwin') || el).getBoundingClientRect(); if (inside(r, x, y)) return el;
    }
    return null;
  }
  function onTap(e) {
    if (!e.isTrusted || e.target.closest('.k')) return;
    const deck = e.currentTarget, x = e.clientX, y = e.clientY;
    let k = null;
    if (glassAt(deck, x, y)) { k = nearest(deck, x, y, GLASS_REACH); if (!k) { e.stopPropagation(); window.dispatchEvent(new CustomEvent('etb-viz-next')); return; } }
    k = k || nearest(deck, x, y, REACH);
    if (k) { e.stopPropagation(); k.click(); }
  }
  function bind() { ['deck', 'vdeck'].forEach(id => { const d = document.getElementById(id); if (d && !d._tap) { d._tap = 1; d.addEventListener('click', onTap); } }); }
  bind(); document.addEventListener('DOMContentLoaded', bind);
})();
