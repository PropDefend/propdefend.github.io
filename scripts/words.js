/*
 * "We protect property management companies from hackers." The last word keeps changing: quicker in the big
 * headline, slowly in the footer.
 *
 * The page itself always says "hackers.", so search engines, screen readers and visitors without scripts read a
 * whole sentence. For a visitor who asked their device for less motion the words only fade in place
 * (components.css). They rest while they are out of view, or in a tab nobody is looking at.
 *
 * To change the words, edit WORDS. Keep each one short: the longest sets the room that is kept free.
 */

(() => {
  const FIRST = 'hackers.';
  const WORDS = [FIRST, 'AI attacks.', 'cybercrime.', 'phishing.', 'cryptojacking.', 'ransomware.', 'payment fraud.', 'stolen logins.', 'scams.', 'malware.'];
  // Milliseconds for each word: when it flies in, and when it only fades.
  const PLACES = [
    { selector: '.hero__title em', every: 2700, fade: 2000 },
    { selector: '.site-footer__tagline', every: 4200, fade: 3000 },
  ];
  const SOON = 1100;

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const make = (cls, text) => {
    const el = document.createElement('span');
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  };

  PLACES.forEach(({ selector, every, fade }) => {
    const place = document.querySelector(selector);
    const text = place && place.textContent;
    if (!text || !text.endsWith('from ' + FIRST)) return;

    // The words lie on top of each other, so the line never changes its width and nothing below it jumps.
    const slot = make('words__slot');
    slot.setAttribute('aria-hidden', 'true');
    const words = WORDS.map((w) => slot.appendChild(make('words__word', w)));
    const line = make('words', 'from ');
    line.append(make('words__read', FIRST), slot);
    place.replaceChildren(text.slice(0, -('from ' + FIRST).length), line);

    let now = 0, inView = false, timer = 0;
    words[0].dataset.state = 'in';
    const next = () => {
      words.forEach((w) => { if (w.dataset.state === 'out') delete w.dataset.state; });
      words[now].dataset.state = 'out';
      now = (now + 1) % words.length;
      words[now].dataset.state = 'in';
      timer = setTimeout(next, calm ? fade : every);
    };
    // Each time the line comes into view the first change is soon, so a quick visitor sees that the words change.
    const run = () => {
      clearTimeout(timer);
      if (inView && !document.hidden) timer = setTimeout(next, SOON);
    };
    new IntersectionObserver((seen) => { inView = seen[seen.length - 1].isIntersecting; run(); }).observe(line);
    document.addEventListener('visibilitychange', run);
  });
})();
