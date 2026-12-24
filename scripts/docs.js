/*
 * Services: adds the next topic when the reader nears the end of this one,
 * and keeps the list, the address and the tab title on the topic being read.
 * Every topic is a real page, so without this script "Next" is a link.
 */
(() => {
  const main = document.querySelector('.docs__main');
  const tree = document.querySelector('.tree');
  if (!main || !tree) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = tree.querySelector('.tree__toggle');
  const path = (href) => new URL(href, location.href).pathname;

  // The bar on phones.
  const show = (open) => {
    tree.classList.toggle('is-shown', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  tree.classList.add('is-ready');
  toggle.hidden = false;
  toggle.addEventListener('click', () => show(!tree.classList.contains('is-shown')));
  document.addEventListener('click', (e) => { if (!tree.contains(e.target)) show(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && tree.classList.contains('is-shown')) { show(false); toggle.focus(); }
  });

  // Where the reader is.
  let topic = null;
  let head = null;
  const mark = () => {
    const line = window.innerHeight * 0.4;
    const topics = [...main.querySelectorAll('.topic')];
    const now = topics.filter((t) => t.getBoundingClientRect().top <= line).pop() || topics[0];
    if (now !== topic) {
      const start = !topic;
      topic = now;
      if (!start) {
        history.replaceState(history.state, '', now.dataset.url);
        document.title = now.dataset.title;
      }
      tree.querySelectorAll('.tree__item').forEach((li) => {
        const link = li.firstElementChild;
        const on = path(link.href) === now.dataset.url;
        li.classList.toggle('is-open', on);
        if (on) { link.setAttribute('aria-current', 'page'); tree.querySelector('.tree__now').textContent = link.textContent; } else link.removeAttribute('aria-current');
      });
    }
    const h = [...now.querySelectorAll('h2[id]')].filter((x) => x.getBoundingClientRect().top <= line).pop() || null;
    if (h !== head) {
      head = h;
      tree.querySelectorAll('.is-here').forEach((a) => a.classList.remove('is-here'));
      const link = h && [...tree.querySelectorAll('.is-open > ol a')].find((a) => a.hash === `#${h.id}`);
      if (link) {
        link.classList.add('is-here');
        // keep it in sight when the list itself scrolls
        if (tree.scrollHeight > tree.clientHeight + 4) tree.scrollTop = link.offsetTop - tree.clientHeight / 2;
      }
    }
  };
  let due = false;
  const later = () => {
    if (due) return;
    due = true;
    requestAnimationFrame(() => { due = false; mark(); });
  };
  window.addEventListener('scroll', later, { passive: true });
  window.addEventListener('resize', later);
  mark();

  // A place that is already on the page is scrolled to; any other is opened.
  tree.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(link.href);
    const there = [...main.querySelectorAll('.topic')].find((t) => t.dataset.url === url.pathname);
    if (!there) return;
    e.preventDefault();
    show(false);
    const spot = (url.hash && document.getElementById(url.hash.slice(1))) || there;
    spot.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    const title = spot === there ? there.querySelector('.topic__title') : spot;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  });

  // The next topic.
  if (!('IntersectionObserver' in window)) return;
  const near = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { near.unobserve(e.target); add(e.target); } });
  }, { rootMargin: '0px 0px 1400px 0px' });
  const add = async (link) => {
    try {
      const answer = await fetch(link.href);
      if (!answer.ok) return; // the link stays
      const page = new DOMParser().parseFromString(await answer.text(), 'text/html');
      const next = page.querySelector('.topic');
      if (!next) return;
      const h1 = next.querySelector('h1'); // one main title for each page
      const h2 = document.createElement('h2');
      h2.className = h1.className;
      h2.append(...h1.childNodes);
      h1.replaceWith(h2);
      link.before(next);
      window.pdAnimate(next);
      history.scrollRestoration = 'manual'; // the page is longer now than after a reload
      const after = page.querySelector('.next');
      if (after) { link.replaceWith(after); near.observe(after); } else link.remove();
      later();
    } catch { /* no connection: the link stays */ }
  };
  const link = main.querySelector('.next');
  if (link) near.observe(link);
})();
