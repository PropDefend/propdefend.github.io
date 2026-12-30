/*
 * Light and dark. The site follows the visitor's device until they press the
 * small button in the footer; that choice is then kept in this browser.
 *
 * The dark colours live in one place, a prefers-color-scheme rule. This script
 * switches those rules on or off, so no colour is written twice. It runs in the
 * head, before the page is drawn, so a stored choice does not flash.
 */
(() => {
  // Styles that need a script (the services bar on phones) count on this from the first paint.
  document.documentElement.classList.add('js');

  const KEY = 'pd-theme';
  const QUERY = /\(prefers-color-scheme:\s*(dark|light)\)/;
  const device = window.matchMedia('(prefers-color-scheme: dark)');
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  let choice = read();
  if (choice !== 'dark' && choice !== 'light') choice = null;
  const current = () => choice || (device.matches ? 'dark' : 'light');

  const rules = new Map();   // each rule, and the mode it was written for
  const setMedia = (item, original, write) => {
    if (!rules.has(item)) {
      const m = QUERY.exec(original || '');
      if (!m) return;
      rules.set(item, { mode: m[1], original, write });
    }
  };
  const collect = (root) => {
    root.querySelectorAll('source[media], meta[media]').forEach((el) =>
      setMedia(el, el.getAttribute('media'), (v) => el.setAttribute('media', v)));
  };
  const apply = () => {
    rules.forEach((r) => r.write(!choice ? r.original : r.mode === choice ? 'all' : 'not all'));
    document.documentElement.style.colorScheme = choice || '';
  };

  for (const sheet of document.styleSheets) {
    for (const rule of sheet.cssRules) {
      if (rule instanceof CSSMediaRule) setMedia(rule, rule.media.mediaText, (v) => { rule.media.mediaText = v; });
    }
  }
  collect(document);
  apply();

  document.addEventListener('DOMContentLoaded', () => {
    collect(document);
    apply();
    const button = document.querySelector('.theme-toggle');
    if (!button) return;
    const label = () => {
      const next = current() === 'dark' ? 'light' : 'dark';
      button.dataset.mode = current();
      button.setAttribute('aria-label', `Switch to ${next} mode`);
      button.title = `Switch to ${next} mode`;
    };
    button.hidden = false;
    label();
    button.addEventListener('click', () => {
      choice = current() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, choice); } catch { /* the choice holds for this page only */ }
      apply();
      label();
    });
    device.addEventListener('change', label);
  });
})();
