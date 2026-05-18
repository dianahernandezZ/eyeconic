/* Eyeconic — ocean caustic background (Canvas2D, soft drifting light beams) */

(function () {
  const cvs = document.querySelector('.ocean-bg');
  if (!cvs) return;

  // mobile + reduced-motion gate
  const isCoarse = matchMedia('(pointer: coarse)').matches;
  const isSmall = window.innerWidth < 760;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = isCoarse || isSmall;

  if (reduced) {
    // static soft gradient fill, no animation
    cvs.style.display = 'none';
    return;
  }

  const ctx = cvs.getContext('2d', { alpha: true });
  let w = 0, h = 0, dpr = 1;
  const beams = [];
  let lastFrame = 0;
  const FRAME_MS = lite ? 50 : 16;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function init() {
    beams.length = 0;
    const target = lite ? 4 : Math.max(8, Math.min(16, Math.round(window.innerWidth / 140)));
    for (let i = 0; i < target; i++) {
      beams.push({
        seed: rand(0, 1000),
        baseX: rand(-0.1, 1.1),
        drift: rand(0.03, 0.12),
        angle: -Math.PI / 2 + rand(-0.32, 0.32),
        length: rand(0.6, 1.4),
        width: rand(40, 180),
        speed: rand(0.00007, 0.00035),
        opacity: rand(0.05, 0.16),
        wob: rand(0.001, 0.005),
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.0 : 1.5);
    w = Math.floor(window.innerWidth);
    h = Math.floor(window.innerHeight);
    cvs.width = Math.floor(w * dpr);
    cvs.height = Math.floor(h * dpr);
    cvs.style.width = w + 'px';
    cvs.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let t = 0;
  function frame(now) {
    if (now - lastFrame < FRAME_MS) {
      requestAnimationFrame(frame);
      return;
    }
    lastFrame = now;
    t += 1;
    ctx.clearRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';
    for (const b of beams) {
      const driftX = Math.sin(t * b.wob + b.seed) * 90;
      const x = b.baseX * w + driftX;
      const y = -h * 0.15;
      const angle = b.angle + Math.sin(t * b.wob * 0.5 + b.seed * 0.3) * 0.08;
      const len = h * b.length;
      const dx = Math.cos(angle) * len;
      const dy = Math.sin(angle) * len;
      const ex = x + dx;
      const ey = y + dy;

      const grad = ctx.createLinearGradient(x, y, ex, ey);
      grad.addColorStop(0.0, 'rgba(0, 224, 255, 0)');
      grad.addColorStop(0.25, `rgba(0, 224, 255, ${b.opacity * 0.6})`);
      grad.addColorStop(0.55, `rgba(0, 183, 224, ${b.opacity * 0.85})`);
      grad.addColorStop(0.85, `rgba(0, 80, 168, ${b.opacity * 0.3})`);
      grad.addColorStop(1.0, 'rgba(3, 19, 43, 0)');

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-b.width * 0.2, 0);
      ctx.lineTo(b.width * 0.2, 0);
      ctx.lineTo(b.width * 0.55, len * 0.55);
      ctx.lineTo(0, len);
      ctx.lineTo(-b.width * 0.55, len * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const wash = ctx.createLinearGradient(0, h * 0.6, 0, h);
    wash.addColorStop(0, 'rgba(0, 50, 96, 0)');
    wash.addColorStop(1, 'rgba(0, 80, 160, 0.08)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = wash;
    ctx.fillRect(0, h * 0.6, w, h * 0.4);

    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(frame);
  }

  resize();
  init();
  window.addEventListener('resize', () => { resize(); init(); }, { passive: true });
  requestAnimationFrame(frame);
})();
