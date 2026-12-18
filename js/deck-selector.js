/* Compact deck selector: amber LCD + knob + prev/next. No preset keys, no page jumps.
   Mirrors the current deck into the LCD index and knob angle, and plays a quiet tactile click
   that never touches the stream graph. */
(function () {
  let ac, unlocked = false;
  const unlock = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      unlocked = true;
    } catch (_) {}
  };
  function beep() {
    if (window.ETB_MUTED || document.documentElement.classList.contains('stream-muted')) return;
    unlock(); if (!ac) return;
    try {
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = 'square'; o.frequency.setValueAtTime(2100, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.036);
      f.type = 'lowpass'; f.frequency.value = 3400;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.028, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      o.connect(f); f.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + 0.05);
    } catch (_) {}
  }
  window.ETB_BEEP = {unlock, hit: beep};
  document.addEventListener('pointerdown', e => {
    unlock();
    if (e.target.closest('.switcher.hu button, #deck .k, #deck button, .bar button, .pgrid button, .mini-k')) beep();
  }, {passive: true});

  const root = document.querySelector('.switcher.hu'); if (!root) return;
  const dots = root.querySelector('.dots'), name = document.getElementById('deckName'), idx = document.getElementById('huIdx');
  const knob = document.getElementById('huKnob') || root.querySelector('.hu-knob');

  function label() {
    const n = (window.ETB_DECKS || []).length;
    const count = document.getElementById('huDeckCount');
    if (count) count.textContent = n + '-DECK SELECTOR';
  }
  function sync() {
    label();
    const all = dots ? [...dots.querySelectorAll('button')] : [];
    const vis = all.filter(b => !b.hidden);
    const cur = all.findIndex(b => b.getAttribute('aria-current') === 'true');
    const n = Math.max(0, vis.indexOf(all[cur]));
    const total = vis.length || all.length || 1;
    if (idx) idx.textContent = `${n + 1}/${total}`;
    const ghost = root.querySelector('.hu-seg .ghost');
    if (ghost) ghost.textContent = total + '/' + total;
    root.style.setProperty('--hu-rot', (-120 + (total > 1 ? n * 240 / (total - 1) : 0)) + 'deg');
    const t = (name && name.textContent || '').replace(/\s*·\s*/, '  ');
    if (name) name.dataset.t = t;
    requestAnimationFrame(marq);
  }
  function marq() {
    if (!name) return;
    name.style.setProperty('--hu-dur', '0s'); const over = name.scrollWidth - name.clientWidth;
    if (over > 2) { name.style.setProperty('--hu-over', over + 8 + 'px'); name.style.setProperty('--hu-dur', Math.max(4, over / 14) + 's'); }
  }
  function go(dir) {
    const b = document.getElementById(dir > 0 ? 'nextDeck' : 'prevDeck');
    if (b) b.click();
  }
  addEventListener('resize', () => requestAnimationFrame(marq));
  if (name) new MutationObserver(sync).observe(name, {childList: true, characterData: true, subtree: true});
  if (dots) new MutationObserver(sync).observe(dots, {attributes: true, subtree: true, childList: true, attributeFilter: ['aria-current', 'hidden']});

  if (knob) {
    let dragging = false, moved = 0, lastX = 0, acc = 0;
    const step = () => { beep(); };
    knob.addEventListener('pointerdown', e => {
      dragging = true; moved = 0; acc = 0; lastX = e.clientX;
      try { knob.setPointerCapture(e.pointerId); } catch (_) {}
      unlock();
    });
    knob.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - lastX; lastX = e.clientX; acc += dx; moved += Math.abs(dx);
      while (acc > 22) { acc -= 22; go(1); step(); }
      while (acc < -22) { acc += 22; go(-1); step(); }
    });
    const endDrag = () => { dragging = false; };
    knob.addEventListener('pointerup', endDrag);
    knob.addEventListener('pointercancel', endDrag);
    knob.addEventListener('click', e => {
      if (moved > 6) { e.preventDefault(); e.stopPropagation(); return; }
      go(1);
    });
    knob.addEventListener('wheel', e => {
      e.preventDefault();
      go((e.deltaY + e.deltaX) > 0 ? 1 : -1);
      beep();
    }, {passive: false});
  }
  sync();
})();
