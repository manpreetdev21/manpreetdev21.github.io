'use strict';

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Theme toggle ---------- */
const themeToggle = document.querySelector('.theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  themeColor.content = theme === 'light' ? '#f7f7fb' : '#0a0a0f';
}

applyTheme(root.dataset.theme === 'light' ? 'light' : 'dark');

themeToggle.addEventListener('click', () => {
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  applyTheme(next);
  try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
});

/* ---------- Mobile navigation ---------- */
const navToggle = document.querySelector('.nav-toggle');
const navMenu = document.getElementById('nav-menu');

function setMenu(open) {
  navToggle.setAttribute('aria-expanded', String(open));
  navMenu.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
}

navToggle.addEventListener('click', () => setMenu(navToggle.getAttribute('aria-expanded') !== 'true'));
navMenu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navMenu.classList.contains('is-open')) {
    setMenu(false);
    navToggle.focus();
  }
});
window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

/* ---------- Header state & back-to-top ---------- */
const header = document.getElementById('site-header');
const backToTop = document.querySelector('.back-to-top');

function onScroll() {
  const y = window.scrollY;
  header.classList.toggle('is-scrolled', y > 10);
  backToTop.classList.toggle('is-visible', y > 600);
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- Active navigation link ---------- */
const navLinks = [...document.querySelectorAll('.nav-links a')];
const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => {
      const active = link.hash === `#${entry.target.id}`;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  });
}, { rootMargin: '-45% 0px -50% 0px' });

navLinks.forEach((link) => {
  const section = document.querySelector(link.hash);
  if (section) spy.observe(section);
});

/* ---------- Scroll reveal ---------- */
const reveals = document.querySelectorAll('.reveal');
if (reduceMotion) {
  reveals.forEach((el) => el.classList.add('is-visible'));
} else {
  const revealer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  reveals.forEach((el) => revealer.observe(el));
}

/* ---------- Typing effect ---------- */
const typed = document.querySelector('[data-typed]');
if (typed && !reduceMotion) {
  const words = JSON.parse(typed.dataset.typed);
  let wordIndex = 0;
  let charIndex = words[0].length;
  let deleting = true;

  const tick = () => {
    const word = words[wordIndex];
    charIndex += deleting ? -1 : 1;
    typed.textContent = word.slice(0, charIndex);

    let delay = deleting ? 35 : 70;
    if (!deleting && charIndex === word.length) {
      deleting = true;
      delay = 1800;
    } else if (deleting && charIndex === 0) {
      deleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      delay = 300;
    }
    setTimeout(tick, delay);
  };
  setTimeout(tick, 2200);
}

/* ---------- 3D tilt: turns `target` towards the mouse while it is over `area` ---------- */
function tilt(area, target, max) {
  if (reduceMotion) return;
  area.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const rect = area.getBoundingClientRect();
    target.style.setProperty('--rx', `${(0.5 - (e.clientY - rect.top) / rect.height) * max}deg`);
    target.style.setProperty('--ry', `${((e.clientX - rect.left) / rect.width - 0.5) * max}deg`);
  });
  area.addEventListener('pointerleave', () => {
    target.style.removeProperty('--rx');
    target.style.removeProperty('--ry');
  });
}
tilt(document.querySelector('.hero'), document.querySelector('.hero-stage'), 16);

/* ---------- Card cursor glow & tilt ---------- */
document.querySelectorAll('.glow-card').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
  });
  tilt(card, card, 8);
});

/* ---------- Contact form ----------
   POSTs JSON to FormSubmit, which emails it. See the comment above the form in index.html. */
const form = document.getElementById('contact-form');
const formStatus = document.getElementById('form-status');

function setStatus(message, type = '') {
  formStatus.textContent = message;
  formStatus.className = `form-status${type ? ` is-${type}` : ''}`;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data._subject = `Portfolio: ${data.subject}`;

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  setStatus('Sending…');
  try {
    const res = await fetch(form.dataset.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
    });
    // FormSubmit answers 200 with success "false" when it did not deliver (e.g. not activated yet)
    const result = await res.json();
    if (!res.ok || String(result.success) !== 'true') throw new Error(result.message);
    form.reset();
    setStatus('Thanks! Your message has been sent.', 'success');
  } catch (err) {
    setStatus('Something went wrong. Please email me directly instead.', 'error');
  } finally {
    button.disabled = false;
  }
});

/* ---------- Footer year ---------- */
document.getElementById('year').textContent = new Date().getFullYear();
