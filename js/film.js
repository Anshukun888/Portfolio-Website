// The recording of a landing page in Services. It loads when it comes near and plays only while it can be seen.
export function startFilm(reduced) {
  const film = document.querySelector('.film'), video = film.querySelector('video'), button = film.querySelector('button');
  let inView = false, paused = reduced.matches || !!navigator.connection?.saveData;
  const mark = () => {
    button.classList.toggle('is-paused', paused);
    button.setAttribute('aria-label', paused ? 'Play the recording of LeakGuard' : 'Pause the recording of LeakGuard');
  };
  function play() {
    if (inView && !paused && !document.hidden && !document.querySelector('dialog[open]')) video.play().catch(e => { if (e.name === 'NotAllowedError') { paused = true; mark(); } });
    else video.pause();
  }
  button.addEventListener('click', () => { paused = !paused; mark(); play(); });
  new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); if (!paused) video.preload = 'auto'; } }, { rootMargin: '500px 0px' }).observe(film);
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; play(); }, { threshold: 0.25 }).observe(film);
  document.addEventListener('visibilitychange', play);
  document.addEventListener('click', () => setTimeout(play)); // a dialog may have opened
  document.addEventListener('close', play, true);
  reduced.addEventListener('change', () => { paused = reduced.matches; mark(); play(); });
  mark();
}
