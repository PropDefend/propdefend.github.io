/*
 * A video card grows into a player in the middle of the screen. Closing it, by
 * the button, Escape or a click outside, shrinks it back into its card.
 * Without this script a card is a plain link to the video.
 */
(() => {
  const cards = document.querySelectorAll('.video-card');
  if (!cards.length || !window.HTMLDialogElement) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  const dialog = document.createElement('dialog');
  dialog.className = 'player';
  dialog.innerHTML = '<button class="player__close" type="button" aria-label="Close video">'
    + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
    + '<video class="player__video" controls playsinline controlslist="nodownload" disablepictureinpicture></video>';
  document.body.append(dialog);
  const video = dialog.querySelector('video');
  let card = null;
  let closing = false;

  // The move from the card's place on the page to the player's.
  const fromCard = () => {
    const a = card.getBoundingClientRect();
    const b = dialog.getBoundingClientRect();
    return `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})`;
  };
  const move = (frames, duration) => dialog.animate(frames, { duration: still.matches ? 0 : duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).finished;

  const open = (el) => {
    card = el;
    video.poster = el.querySelector('img').src;
    video.src = el.href;
    dialog.setAttribute('aria-label', el.querySelector('.video-card__label').textContent);
    dialog.showModal();
    document.documentElement.classList.add('has-player');
    card.classList.add('is-open');
    move([{ transform: fromCard() }, { transform: 'none' }], 420);
    video.focus();
    video.play().catch(() => { /* the browser wants a second press; the controls are there */ });
  };

  const close = async () => {
    if (closing || !dialog.open) return;
    closing = true;
    video.pause();
    dialog.classList.add('is-closing');
    await move([{ transform: 'none' }, { transform: fromCard() }], 320).catch(() => {});
    dialog.close();
    dialog.classList.remove('is-closing');
    document.documentElement.classList.remove('has-player');
    card.classList.remove('is-open');
    video.removeAttribute('src');
    video.load();
    card.focus({ preventScroll: true });
    closing = false;
  };

  cards.forEach((el) => el.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    open(el);
  }));
  dialog.querySelector('.player__close').addEventListener('click', close);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  video.addEventListener('ended', close);
})();
