/*
 * A cheat code of the old computer (console.js): the page pretends to be
 * hacked, dies, and is put back together by a pretend remote session.
 *
 * All of it is a show. Nothing is read, saved or sent. Every change to the
 * page has its own undo. Escape, the small button or the pretend "Reload"
 * brings the helper in at once for a quick clean-up; a second press runs
 * every undo right away. The page always ends as it was.
 */
(() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/styles/meltdown.css?v=3912ae1f32';
  document.head.append(css);

  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const el = (tag, cls = '', text = '') => { const n = document.createElement(tag); n.className = cls; n.textContent = text; return n; };

  // Hieroglyphs, where this computer has a font for them; runes where not.
  const GLYPHS = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 24;
    const x = c.getContext('2d', { willReadFrequently: true });
    const look = (ch) => { x.clearRect(0, 0, 24, 24); x.font = '18px "Segoe UI Historic", "Noto Sans Egyptian Hieroglyphs", sans-serif'; x.fillText(ch, 1, 18); return x.getImageData(0, 0, 24, 24).data.join(); };
    const real = look('\u{13080}') !== look('\u{3FFFE}') && look('\u{13080}') !== look('\u{13171}');
    return [...(real ? '\u{13080}\u{13171}\u{131CB}\u{13216}\u{13254}\u{1309D}\u{13153}\u{13191}\u{131F3}\u{132F9}\u{133CF}\u{1340D}\u{13000}\u{130BD}' : 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛟ')];
  })();

  const run = async () => {
    let stopped = false;
    let rescue = false; // the helper is here
    let hurry = false;  // somebody asked for the helper: everything goes faster
    let asked = -1000;
    const waiting = new Set();
    const undo = [];
    const wait = (ms) => new Promise((ok, no) => {
      if (stopped) { no(new Error('stopped')); return; }
      const w = { no };
      w.t = setTimeout(() => { waiting.delete(w); ok(); }, hurry ? ms * 0.5 : ms);
      waiting.add(w);
    });
    const end = () => { stopped = true; waiting.forEach((w) => { clearTimeout(w.t); w.no(new Error('stopped')); }); waiting.clear(); };
    const stop = () => {
      if (performance.now() - asked < 400) return; // a double click is one press
      asked = performance.now();
      if (!rescue) hurry = true;
      end();
    };
    // Movement leaves no trace: cancelling the animation is the undo.
    const move = (node, frames, ms, easing = 'ease-in-out') => {
      const a = node.animate(frames, { duration: still ? 1 : ms, easing, fill: 'both' });
      a.finished.catch(() => {});
      undo.push(() => a.cancel());
      return a;
    };

    const stage = el('dialog', 'md');
    stage.setAttribute('aria-label', 'A pretend hack. It is part of the game. Press Escape to have it cleaned up, and once more to leave at once.');
    const quit = el('button', 'md__quit', window.matchMedia('(pointer: coarse)').matches ? 'Tap to stop' : 'Esc to stop');
    quit.type = 'button';
    quit.addEventListener('click', stop);
    stage.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) stop(); } });
    stage.addEventListener('cancel', (e) => { e.preventDefault(); stop(); });
    stage.addEventListener('close', () => { rescue = true; end(); }); // closed by the browser itself: nothing more to show
    stage.append(quit);
    document.body.append(stage);
    const add = (node) => { stage.insertBefore(node, quit); return node; };

    const title = document.title;
    undo.push(() => { document.title = title; });
    document.documentElement.classList.add('md-lock');
    window.scrollTo({ top: 0, behavior: 'instant' });
    stage.showModal();

    const inView = (n) => { const r = n.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight - 20 && r.right > 0 && r.left < innerWidth; };
    const all = (s) => [...document.querySelectorAll(s)].filter((n) => !stage.contains(n) && inView(n));

    // ── Letters ──────────────────────────────────────────────────────
    const texts = (root) => {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const list = [];
      while (walk.nextNode()) {
        const n = walk.currentNode;
        if (n.data.trim() && !n.parentElement.closest('script, style, svg') && inView(n.parentElement)) list.push(n);
      }
      return list;
    };
    const kept = new Map(); // text node -> what it said, and which letters are wrong now
    const keep = (n) => {
      if (!kept.has(n)) { const was = n.data; kept.set(n, { was, wrong: new Map() }); undo.push(() => { n.data = was; }); }
      return kept.get(n);
    };
    const draw = (n) => { const k = kept.get(n); n.data = [...k.was].map((c, i) => k.wrong.get(i) || c).join(''); };
    const spoil = (n, share) => {
      const k = keep(n);
      [...k.was].forEach((c, i) => { if (c.trim() && Math.random() < share) k.wrong.set(i, pick(GLYPHS)); });
      draw(n);
    };
    const mend = async (n) => {
      const k = kept.get(n);
      if (!k) return;
      const left = [...k.wrong.keys()].sort((a, b) => a - b);
      const step = Math.max(1, Math.ceil(left.length / 14));
      while (left.length) { left.splice(0, step).forEach((i) => k.wrong.delete(i)); draw(n); await wait(32); }
      n.data = k.was;
    };

    // ── Things that fall ─────────────────────────────────────────────
    const fallen = [];
    const drop = (n, far, turn) => {
      const home = n.getBoundingClientRect();
      const down = Math.min(far, innerHeight - home.bottom - 14);
      if (getComputedStyle(n).display === 'inline') return;
      const a = move(n, [{ transform: 'none' }, { transform: `rotate(${turn / 2}deg)`, offset: 0.25 }, { transform: `translateY(${Math.max(0, down)}px) rotate(${turn}deg)` }], 900, 'cubic-bezier(0.5, 0, 0.9, 0.6)');
      fallen.push({ n, a, home, down: Math.max(0, down), turn });
    };

    // ── Old error windows ────────────────────────────────────────────
    const popups = [];
    const popup = (head, text, x, y) => {
      const w = el('div', 'md__win');
      const bar = el('div', 'md__winbar', head);
      const xx = el('span', 'md__winx', '×');
      bar.append(xx);
      w.append(bar, el('p', '', text), el('span', 'md__winok', 'OK'));
      w.style.left = `${Math.max(8, Math.min(innerWidth - 268, x * innerWidth))}px`;
      w.style.top = `${y * innerHeight}px`;
      add(w);
      popups.push(w);
    };

    // ── The helper's mouse ───────────────────────────────────────────
    const mouse = el('div', 'md__mouse');
    mouse.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M5 2l14 9-6.2 1.4L9.6 18z"/></svg><b>PropDefend</b><i></i>';
    let at = [0, 0];
    const go = async (x, y, ms) => {
      const to = [Math.max(6, Math.min(innerWidth - 40, x)), Math.max(6, Math.min(innerHeight - 40, y))];
      const far = Math.hypot(to[0] - at[0], to[1] - at[1]);
      const time = still ? 1 : (ms || Math.min(900, 260 + far * 0.8)) * (hurry ? 0.5 : 1);
      // a hand does not move in a straight line
      const bend = [(at[0] + to[0]) / 2 + (to[1] - at[1]) * 0.12, (at[1] + to[1]) / 2 - (to[0] - at[0]) * 0.08];
      const px = ([a, b]) => `translate(${a}px, ${b}px)`;
      mouse.animate([{ transform: px(at) }, { transform: px(bend) }, { transform: px(to) }], { duration: time, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
      at = to;
      await wait(hurry ? time * 2 : time);
    };
    const click = async () => { mouse.classList.add('is-down'); await wait(170); mouse.classList.remove('is-down'); await wait(110); };
    const center = (n) => { const r = n.getBoundingClientRect(); return [Math.min(r.left + r.width / 2, innerWidth - 60), r.top + r.height / 2]; };
    const glow = (n) => { const r = n.getBoundingClientRect(); const g = el('div', 'md__glow'); Object.assign(g.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` }); add(g); setTimeout(() => g.remove(), 900); };

    try {
      const h1 = all('h1, .topic__title')[0] || all('h2')[0];
      const main = document.querySelector('main');
      const header = document.querySelector('.site-header');
      const headline = h1 ? texts(h1) : [];
      const body = main ? texts(main).filter((n) => !headline.includes(n)).slice(0, 60) : [];
      const links = header ? texts(header) : [];
      const loose = all('.site-header .btn, .nav-toggle')[0];
      const covers = []; // what lies over the page until the helper takes it away
      const cover = (node) => { covers.push(node); return add(node); };
      let tilted = false, tinted = false, again = null;

      try {

      // 1. One letter. Then another. Did you see that?
      await wait(1500);
      const one = headline[0];
      if (one) {
        const k = keep(one);
        const spots = [...k.was].map((c, i) => (c.trim() ? i : -1)).filter((i) => i >= 0);
        const blink = pick(spots);
        k.wrong.set(blink, pick(GLYPHS)); draw(one); await wait(650);
        k.wrong.delete(blink); draw(one); await wait(1300);
        for (let i = 0; i < 4; i += 1) { k.wrong.set(pick(spots), pick(GLYPHS)); draw(one); await wait(620 - i * 90); }
      }
      // 2. The menu.
      for (const n of links) { spoil(n, 0.35); await wait(150); }
      if (loose) { tilted = true; move(loose, [{ transform: 'none' }, { transform: 'rotate(14deg)', offset: 0.4 }, { transform: 'rotate(6deg)', offset: 0.6 }, { transform: 'rotate(10deg)' }], 1100); }
      await wait(900);
      // 3. It spreads.
      for (let i = 0; i < 5; i += 1) { headline.forEach((n) => spoil(n, 0.2)); body.forEach((n) => spoil(n, 0.05 + i * 0.03)); await wait(420); }
      if (main) { tinted = true; move(main, [{ filter: 'none' }, { filter: 'hue-rotate(150deg) saturate(1.7)' }], 2600); }
      await wait(1300);

      // 4. The clock nobody reset.
      const clock = cover(el('div', 'md__clock'));
      const tiles = [...'00004'].map((c, i) => { const t = el('span', i > 2 ? 'is-sec' : '', c); clock.append(t); return t; });
      const flip = (t, c) => { t.textContent = c; if (!still) t.animate([{ transform: 'rotateX(90deg)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); };
      for (let s = 3; s >= 0; s -= 1) { await wait(800); flip(tiles[4], String(s)); }
      await wait(700);
      clock.classList.add('is-out');
      for (let i = 0; i < 9; i += 1) { tiles.forEach((t) => { if (i < 3 || Math.random() < 0.5) flip(t, pick(GLYPHS)); }); await wait(230); }
      const fail = cover(el('pre', 'md__fail'));
      for (let i = 0; i < 12; i += 1) { fail.textContent += 'SYSTEM FAILURE\n'; await wait(90); }

      // 5. Things come loose.
      all('main .btn').slice(0, 2).forEach((n) => texts(n).forEach((t, i) => { keep(t); t.data = i ? '' : 'Get hacked'; }));
      if (main && !still) { const a = main.animate([{ transform: 'translate(3px, -2px)' }, { transform: 'translate(-3px, 2px)' }, { transform: 'translate(2px, 1px)' }], { duration: 420, iterations: 5 }); a.finished.catch(() => {}); undo.push(() => a.cancel()); }
      await wait(500);
      const shaky = [...all('main .btn'), ...all('.site-logo'), ...all('main .card, main .fig, main .mini, main .portal, main .perimeter'), ...all('main p')].slice(0, 7);
      for (const [i, n] of shaky.entries()) { drop(n, 180 + Math.random() * 380, (i % 2 ? -1 : 1) * (7 + Math.random() * 14)); await wait(330); }
      await wait(500);

      // 6. Windows. So many windows.
      const say = [['Error', 'Error: no error found.', 0.12, 0.16], ['Keyboard', 'Keyboard not found. Press any key to continue.', 0.5, 0.26], ['Printer', 'Your printer is infected. To be fair, it was always like this.', 0.28, 0.44], ['Update', 'Installing update 1 of 4,815,162,342.', 0.62, 0.56], ['Warning', 'Someone in unit 12 has opened the attachment.', 0.06, 0.62], ['Error', 'The previous error was also an error.', 0.42, 0.1]];
      for (const s of say) { popup(...s); await wait(440); }
      await wait(1300);

      // 7. The ransom screen.
      document.title = 'YOU HAVE BEEN HACKED';
      const ransom = cover(el('div', 'md__ransom'));
      const box = el('div');
      box.append(el('p', 'md__skull', '☠'), el('h2', '', 'YOU HAVE BEEN HACKED'), el('p', '', 'Your files are encrypted.'));
      const files = el('pre', 'md__files');
      box.append(files);
      ransom.append(box);
      await wait(1100);
      for (const f of ['rent_roll.xlsx', 'owner_payouts.xlsx', 'leases_final_FINAL.docx', 'pool_rules.pdf', 'cat_pictures.zip']) { files.textContent += `${f}.locked\n`; await wait(360); }
      await wait(500);
      box.append(el('p', 'md__pay', 'To get them back, send 4,000 laundry quarters.'));
      await wait(2600);

      // 8. It dies.
      const dark = cover(el('div', 'md__dark'));
      const line = el('i');
      dark.append(line);
      line.animate([{ transform: 'scale(1, 260)', opacity: 0.5 }, { transform: 'scale(1, 1)', opacity: 1, offset: 0.5 }, { transform: 'scale(0, 1)', opacity: 1 }], { duration: still ? 1 : 750, easing: 'ease-in', fill: 'forwards' });
      await wait(1900);
      ransom.remove(); clock.remove(); fail.remove();
      popups.splice(0, 4).forEach((w) => w.remove());
      document.title = 'This page can’t be loaded';
      const dead = cover(el('div', 'md__dead'));
      const note = el('div');
      note.innerHTML = '<svg viewBox="0 0 48 48" width="64" height="64" aria-hidden="true"><path d="M11 4h18l9 9v31H11z"/><path d="M29 4v9h9"/><path d="M18 24v2M30 24v2M18 36q6-5 12 0"/></svg><h2>This page can’t be loaded</h2><p>The site stopped responding. It may have been hacked, or somebody forgot to push the button.</p><p><small>ERR_IT_WAS_FINE_A_MINUTE_AGO</small></p>';
      again = el('span', 'md__again', 'Reload');
      again.addEventListener('click', () => { if (!rescue) stop(); });
      note.append(again);
      dead.append(note);
      dark.remove();
      await wait(1100);
      } catch (e) {
        if (!hurry || rescue) throw e;
      }

      // 9. Help arrives.
      rescue = true;
      stopped = false;
      quit.textContent = 'Skip';
      const help = add(el('div', 'md__help'));
      help.setAttribute('role', 'status');
      help.innerHTML = '<img src="/assets/logos/propdefend-symbol-dark-surface.svg" alt="" width="34" height="34"><div><b></b><span></span></div><ul></ul>';
      const [state, detail, list] = [help.querySelector('b'), help.querySelector('span'), help.querySelector('ul')];
      state.textContent = 'PropDefend is connecting...';
      detail.textContent = 'Hang on.';
      await wait(1500);
      state.textContent = 'PropDefend has remotely connected to your session';
      detail.textContent = 'Sit back. We’ve got this.';
      help.classList.add('is-live');
      const done = async (t) => { const li = el('li', '', t); list.append(li); await wait(260); };
      await wait(1400);
      at = [innerWidth * 0.8, innerHeight * 0.96];
      mouse.style.transform = `translate(${at[0]}px, ${at[1]}px)`;
      add(mouse);
      await wait(500);
      await go(innerWidth * 0.62, innerHeight * 0.4);
      await wait(350);
      if (covers.some((n) => n.isConnected)) {
        if (again) { await go(...center(again)); await click(); again.textContent = 'Reloading...'; await wait(900); } else await click();
        covers.forEach((n) => n.remove());
        await done('Page brought back');
        await wait(500);
      }
      document.title = title;
      const windows = popups.length;
      for (const w of popups.splice(0)) { await go(...center(w.querySelector('.md__winx'))); await click(); w.remove(); }
      if (windows) await done('Pop-ups closed');

      // 10. Everything goes back where it belongs.
      if (tinted) {
        await go(innerWidth * 0.3, innerHeight * 0.5); await click();
        move(main, [{ filter: getComputedStyle(main).filter }, { filter: 'hue-rotate(0deg) saturate(1)' }], 1000);
        await wait(700);
        await done('Colors fixed');
      }
      const pieces = fallen.length;
      for (const { n, a, home, down, turn } of fallen.reverse()) {
        const c = [Math.min(home.left + home.width / 2, innerWidth - 60), home.top + home.height / 2];
        await go(c[0], c[1] + down);
        mouse.classList.add('is-down');
        const up = move(n, [{ transform: `translateY(${down}px) rotate(${turn}deg)` }, { transform: 'none' }], 520, 'cubic-bezier(0.4, 0, 0.2, 1)');
        await go(c[0], c[1], 520);
        mouse.classList.remove('is-down');
        a.cancel(); up.cancel();
        glow(n);
        await wait(90);
      }
      if (pieces) await done('Pieces picked up');
      if (h1 && headline.some((n) => kept.has(n))) { await go(...center(h1)); await click(); glow(h1); await Promise.all(headline.map(mend)); }
      const rest = body.filter((n) => kept.has(n));
      if (rest.length) { await go(innerWidth * 0.45, innerHeight * 0.62); await click(); await Promise.all(rest.map(mend)); }
      if (links.some((n) => kept.has(n))) {
        await go(...center(links[Math.floor(links.length / 2)].parentElement)); await click();
        if (tilted) { move(loose, [{ transform: 'rotate(10deg)' }, { transform: 'none' }], 400); glow(loose); }
        await Promise.all(links.map(mend));
      }
      if (kept.size) await done('Every letter back in place');
      await wait(400);
      await go(...center(help));
      await done('Hacker shown the door');
      await wait(900);

      // 11. Goodbye.
      state.textContent = 'All clear. Remote session ended.';
      detail.textContent = 'It was only a game. The real thing is no fun, so we watch for it day and night.';
      help.classList.remove('is-live');
      await go(innerWidth - 50, innerHeight + 40);
      mouse.remove();
      await wait(hurry ? 7000 : 4200);
    } catch (e) {
      if (!stopped) console.error(e);
    } finally {
      undo.reverse().forEach((f) => { try { f(); } catch { /* the next one still runs */ } });
      document.documentElement.classList.remove('md-lock');
      stage.close();
      stage.remove();
    }
  };

  let busy = false;
  window.pdMeltdown = async () => {
    if (busy) return;
    busy = true;
    if (!css.sheet) await new Promise((r) => { css.addEventListener('load', r, { once: true }); css.addEventListener('error', r, { once: true }); });
    try { await run(); } finally { busy = false; }
  };
})();
