/*
 * Mobile nav toggle.
 * Toggles [data-open] on the site nav and updates aria-expanded on the button.
 */

(() => {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.site-nav');
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    nav.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
  };

  toggle.setAttribute('aria-controls', 'primary-nav');
  nav.id = nav.id || 'primary-nav';
  setOpen(false);

  toggle.addEventListener('click', () => {
    setOpen(nav.dataset.open !== 'true');
  });

  // Close on nav link activation (mobile UX).
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });

  // Close when transitioning past the mobile breakpoint.
  const mq = window.matchMedia('(min-width: 1001px)');
  mq.addEventListener('change', (e) => {
    if (e.matches) setOpen(false);
  });

  // Close on Escape.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.dataset.open === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
})();

/* The tiny icon in the footer. What it opens is loaded only when it is pressed. */
(() => {
  const button = document.querySelector('.console-toggle');
  if (!button || !window.HTMLDialogElement) return;
  button.hidden = false;
  let loading = null;
  button.addEventListener('click', () => {
    loading = loading || new Promise((done, fail) => {
      const s = document.createElement('script');
      s.src = '/scripts/console.js?v=a346ee1592';
      s.onload = done;
      s.onerror = fail;
      document.head.append(s);
    });
    loading.then(() => window.pdConsole.open(button)).catch(() => { loading = null; });
  });
})();
