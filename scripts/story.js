/*
 * Moves the "How it works" scene to the step the reader is on, and counts
 * the facts up once when they come into view. The page is complete without
 * this script: the scene shows its last step and the facts their numbers.
 */
window.pdAnimate = (root) => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window)) return;

  // "Can you spot the fake?": the reader taps what looks wrong. Without this script the four answers are simply there.
  root.querySelectorAll('.spot').forEach((spot) => {
    const hits = [...spot.querySelectorAll('.spot__hit')];
    const clues = [...spot.querySelectorAll('.spot__clues li')];
    const count = spot.querySelector('.spot__count');
    const all = spot.querySelector('.spot__all');
    let own = 0;
    const tell = () => {
      const left = hits.filter((h) => !h.classList.contains('is-found')).length;
      if (left) count.textContent = own ? `${own} of ${hits.length} found. Keep going.` : `${hits.length} to find. Go on, tap one.`;
      else count.textContent = own === hits.length ? 'You found them all. Nice work.' : `You found ${own} of ${hits.length}. Now you know the rest.`;
      all.hidden = !left;
    };
    const find = (i) => {
      hits[i].classList.add('is-found');
      hits[i].setAttribute('aria-pressed', 'true');
      clues[i].hidden = false;
    };
    const tap = (i) => { if (hits[i].classList.contains('is-found')) return; own += 1; find(i); tell(); };
    spot.classList.add('is-on');
    clues.forEach((c) => { c.hidden = true; });
    hits.forEach((h, i) => {
      h.tabIndex = 0;
      h.setAttribute('role', 'button');
      h.setAttribute('aria-pressed', 'false');
      h.addEventListener('click', () => tap(i));
      h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); } });
    });
    all.addEventListener('click', () => { hits.forEach((h, i) => find(i)); tell(); count.tabIndex = -1; count.focus({ preventScroll: true }); });
    count.hidden = false;
    tell();
  });

  // The fake email, text and voicemail share one place. They take turns until the reader picks one.
  root.querySelectorAll('.fakes').forEach((box) => {
    const list = [...box.querySelectorAll('.fake')];
    const bar = document.createElement('div');
    bar.className = 'fakes__tabs';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Examples');
    let now = 0, picked = still, inView = false, busy = false;
    const show = (n) => {
      now = n;
      list.forEach((f, i) => { f.classList.toggle('is-on', i === n); f.classList.toggle('is-waiting', i !== n || !inView); });
      tabs.forEach((t, i) => t.setAttribute('aria-pressed', String(i === n)));
    };
    const tabs = list.map((f, i) => {
      const t = document.createElement('button');
      t.type = 'button';
      t.textContent = f.dataset.tab;
      t.addEventListener('click', () => { picked = true; show(i); });
      bar.append(t);
      return t;
    });
    box.prepend(bar);
    box.classList.add('is-ready');
    box.addEventListener('pointerenter', () => { busy = true; });
    box.addEventListener('pointerleave', () => { busy = false; });
    box.addEventListener('focusin', () => { busy = true; });
    box.addEventListener('focusout', () => { busy = false; });
    new IntersectionObserver((seen) => { inView = seen[seen.length - 1].isIntersecting; show(now); }, { threshold: 0.2 }).observe(box);
    setInterval(() => { if (inView && !picked && !busy && !document.hidden) show((now + 1) % list.length); }, 9000);
  });

  // One list, sharp for the team and a blur for a thief. The line moves by itself until the reader takes it.
  root.querySelectorAll('.veil').forEach((veil) => {
    const drag = veil.querySelector('.veil__drag');
    let taken = still, last = 0, turn = 0, frame = 0;
    const set = (v) => veil.style.setProperty('--x', `${v}%`);
    const move = (now) => {
      turn += Math.min(50, now - (last || now)) / 1600;
      last = now;
      const v = 52 + 34 * Math.sin(turn);
      drag.value = String(v);
      set(v);
      frame = requestAnimationFrame(move);
    };
    const take = () => { taken = true; cancelAnimationFrame(frame); frame = 0; };
    drag.hidden = false;
    drag.addEventListener('pointerdown', take);
    drag.addEventListener('input', () => { take(); set(drag.value); });
    new IntersectionObserver((seen) => {
      const inView = seen[seen.length - 1].isIntersecting;
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      if (inView && !taken) frame = requestAnimationFrame(move);
    }, { threshold: 0.2 }).observe(veil);
  });

  root.querySelectorAll('.story').forEach((story) => {
    const steps = [...story.querySelectorAll('.story__step')];
    const screens = [...story.querySelectorAll('.gv')]; // service pages: one example screen for each step
    const show = (n) => {
      story.dataset.step = String(n);
      steps.forEach((s, i) => s.classList.toggle('is-current', i === n - 1));
      screens.forEach((s, i) => s.classList.toggle('is-on', i === n - 1));
    };
    story.dataset.step = '0';
    // A thin band across the screen decides which step is current. It sits
    // lower on phones, where the scene covers the top of the screen.
    const phone = window.matchMedia('(max-width: 899px)').matches;
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) show(steps.indexOf(e.target) + 1); });
    }, { rootMargin: phone ? '-68% 0px -31% 0px' : '-50% 0px -49% 0px' });
    steps.forEach((s) => seen.observe(s));
  });

  if (still) return;
  const facts = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      facts.unobserve(e.target);
      const el = e.target;
      const final = el.textContent;
      const end = Number(el.dataset.count);
      const places = (el.dataset.count.split('.')[1] || '').length;
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / 1200);
        const v = end * (1 - Math.pow(1 - t, 3));
        el.textContent = t < 1 ? v.toFixed(places) : final;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  root.querySelectorAll('[data-count]').forEach((el) => facts.observe(el));

  // The losses chart and the portal example fill in when they come into view.
  const portals = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      portals.unobserve(e.target);
      e.target.classList.remove('is-waiting');
    });
  }, { threshold: 0.2 });
  root.querySelectorAll('.portal, .growth, .fake:not([data-tab]), .rise, .rise-self, .people, .grades').forEach((el) => { el.classList.add('is-waiting'); portals.observe(el); });
};
window.pdAnimate(document);
