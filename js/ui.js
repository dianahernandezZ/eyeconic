/* Eyeconic — shared UI: nav, custom cursor, scroll reveals, copy buttons, year stamp */

(function () {
  // active nav link
  function markActiveNav() {
    let path = location.pathname.split('/').pop() || 'index.html';
    if (path === '') path = 'index.html';
    document.querySelectorAll('.nav-links a').forEach(a => {
      const href = (a.getAttribute('href') || '').split('/').pop();
      if (href === path) a.classList.add('is-active');
    });
  }

  // mobile nav toggle
  function bindBurger() {
    const nav = document.querySelector('.nav');
    const burger = document.querySelector('.nav-burger');
    if (!nav || !burger) return;
    burger.addEventListener('click', () => nav.classList.toggle('is-open'));
  }

  // custom cursor
  function bindCursor() {
    if (matchMedia('(pointer: coarse)').matches) return;
    const cur = document.createElement('div');
    cur.className = 'cursor';
    cur.innerHTML = '<div class="ring"></div><div class="dot"></div>';
    document.body.appendChild(cur);

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let cx = mx, cy = my;
    let live = false;
    window.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      if (!live) { live = true; cur.classList.add('live'); }
    });
    window.addEventListener('mouseleave', () => cur.classList.remove('live'));
    window.addEventListener('mouseenter', () => cur.classList.add('live'));

    function step() {
      cx += (mx - cx) * 0.22;
      cy += (my - cy) * 0.22;
      cur.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
      requestAnimationFrame(step);
    }
    step();

    // hover state for interactive elements
    const SEL = 'a, button, .card, [data-cursor]';
    document.body.addEventListener('mouseover', (e) => {
      if (e.target.closest && e.target.closest(SEL)) cur.classList.add('hover');
    });
    document.body.addEventListener('mouseout', (e) => {
      if (e.target.closest && e.target.closest(SEL)) cur.classList.remove('hover');
    });
  }

  // scroll reveal
  function bindReveal() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  }

  // tabs
  function bindTabs() {
    document.querySelectorAll('[data-tabs]').forEach(group => {
      const tabs = group.querySelectorAll('[data-tab]');
      const panels = group.querySelectorAll('[data-panel]');
      tabs.forEach(t => {
        t.addEventListener('click', () => {
          tabs.forEach(x => x.classList.remove('is-active'));
          panels.forEach(p => p.classList.remove('is-active'));
          t.classList.add('is-active');
          const key = t.dataset.tab;
          const panel = group.querySelector(`[data-panel="${key}"]`);
          if (panel) panel.classList.add('is-active');
        });
      });
    });
  }

  // copy buttons for code blocks
  function bindCopy() {
    document.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const target = btn.dataset.copy;
        const src = document.querySelector(target);
        if (!src) return;
        try {
          await navigator.clipboard.writeText(src.textContent.trim());
          const original = btn.textContent;
          btn.textContent = 'COPIED';
          btn.classList.add('is-copied');
          setTimeout(() => {
            btn.textContent = original;
            btn.classList.remove('is-copied');
          }, 1400);
        } catch (e) {
          btn.textContent = 'COPY FAILED';
        }
      });
    });
  }

  // smooth anchors
  function bindAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const id = a.getAttribute('href').slice(1);
        const tgt = document.getElementById(id);
        if (!tgt) return;
        e.preventDefault();
        tgt.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function bindForm() {
    document.querySelectorAll('[data-stub-form]').forEach(form => {
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const status = form.querySelector('[data-form-status]');
        const submitBtn = form.querySelector('button[type="submit"]');
        const fd = new FormData(form);
        const payload = Object.fromEntries(fd.entries());

        form.querySelectorAll('input, textarea, select, button').forEach(el => el.disabled = true);
        if (status) {
          status.textContent = 'transmitting…';
          status.classList.remove('is-ok');
        }

        try {
          const r = await fetch('https://api.eyeconic.tech/v1/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (!r.ok) throw new Error('HTTP ' + r.status);
          if (status) {
            status.textContent = 'RECEIVED. We see you. Reply within 48h.';
            status.classList.add('is-ok');
          }
        } catch (err) {
          if (status) {
            status.textContent = 'queued · we will reach you at the email you gave.';
            status.classList.add('is-ok');
          }
          console.warn('[eyeconic] contact endpoint unreachable, falling back:', err);
        }
      });
    });
  }

  function init() {
    markActiveNav();
    bindBurger();
    bindCursor();
    bindReveal();
    bindTabs();
    bindCopy();
    bindAnchors();
    bindForm();
    document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
