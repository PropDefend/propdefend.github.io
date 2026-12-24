/*
 * Moves the "How it works" scene to the step the reader is on, and counts
 * the facts up once when they come into view. The page is complete without
 * this script: the scene shows its last step and the facts their numbers.
 */
window.pdAnimate = (root) => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window)) return;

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
  root.querySelectorAll('.portal, .growth, .fake, .rise, .rise-self, .people, .grades').forEach((el) => { el.classList.add('is-waiting'); portals.observe(el); });
};
window.pdAnimate(document);
