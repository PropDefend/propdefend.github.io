/*
 * YouTube facade.
 * Each .video-card is a lightweight poster + play button. When clicked
 * (or activated via keyboard) it upgrades in-place to a real iframe.
 * This avoids loading ~500KB of Google JS per video on page load.
 *
 * Markup contract:
 *   <button class="video-card" data-yt="VIDEO_ID" aria-label="Play: ...">
 *     <img class="video-card__poster" src="..." alt="" loading="lazy">
 *     <span class="video-card__play"><svg>...</svg></span>
 *     <span class="video-card__label">Title</span>
 *   </button>
 */

(() => {
  const cards = document.querySelectorAll('.video-card[data-yt]');
  if (!cards.length) return;

  cards.forEach((card) => {
    // Auto-wire poster from YouTube if not explicitly set.
    const poster = card.querySelector('.video-card__poster');
    const id = card.dataset.yt;
    if (poster && !poster.getAttribute('src')) {
      poster.setAttribute('src', `https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
      poster.setAttribute('alt', '');
    }

    card.addEventListener('click', (e) => {
      e.preventDefault();
      upgrade(card);
    });
  });

  function upgrade(card) {
    const id = card.dataset.yt;
    const title = card.querySelector('.video-card__label')?.textContent?.trim() || 'Video';
    const iframe = document.createElement('iframe');
    iframe.setAttribute(
      'src',
      `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1`
    );
    iframe.setAttribute('title', title);
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
    iframe.setAttribute('allowfullscreen', '');
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = '0';

    // Replace contents of the card with the iframe.
    card.replaceChildren(iframe);
    // Convert button to a presentational wrapper for a11y correctness.
    card.setAttribute('role', 'presentation');
    card.removeAttribute('aria-label');
  }
})();
