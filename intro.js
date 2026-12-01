// Full-screen intro shown when the invitation opens: a muted paper-pop-up video with the couple's
// names over it, and one button into the site. The button tap is also the "first interaction"
// browsers require before the background music (app-video-v25.js) may play.
const intro = document.querySelector('#intro');
const video = document.querySelector('#introVideo');
const enter = document.querySelector('#enterSite');
const behind = ['main', 'header', 'footer'].map(s => document.querySelector(s)).filter(Boolean);

let seen = false;
try { seen = sessionStorage.getItem('introSeen') === '1'; } catch {}

function close() {
  if (intro.hidden) return;
  try { sessionStorage.setItem('introSeen', '1'); } catch {}
  behind.forEach(el => (el.inert = false));
  document.body.classList.remove('intro-open');
  intro.classList.add('is-leaving');
  const done = () => { intro.hidden = true; video.pause(); video.removeAttribute('src'); video.load(); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) done();
  else setTimeout(done, 650);
}

if (seen) {
  intro.hidden = true;
} else {
  behind.forEach(el => (el.inert = true));
  document.body.classList.add('intro-open');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) video.removeAttribute('autoplay');
  else video.play().catch(() => {});
  enter.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  enter.focus({ preventScroll: true });
}
