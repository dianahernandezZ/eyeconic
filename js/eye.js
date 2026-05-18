/* Eyeconic — animated eye component
   Cursor-tracking iris + ambient saccades + periodic blink + pupil dilation. */

(function () {
  const eyes = [];
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let lastMove = performance.now() - 5000;

  // perf gate: phones + reduced-motion get the slim eye (no feTurbulence, no animated caustic)
  const SLIM = matchMedia('(pointer: coarse)').matches ||
               matchMedia('(prefers-reduced-motion: reduce)').matches ||
               window.innerWidth < 760;

  function eyeSVG(opts) {
    const o = opts || {};
    const nSpokes = SLIM ? 18 : (o.spokes || 30);
    let spokes = '';
    for (let i = 0; i < nSpokes; i++) {
      const ang = (i / nSpokes) * Math.PI * 2;
      const inner = 56 + (Math.sin(i * 1.7) * 4);
      const outer = 115 + (Math.cos(i * 1.3) * 4);
      const x1 = 300 + Math.cos(ang) * inner;
      const y1 = 200 + Math.sin(ang) * inner;
      const x2 = 300 + Math.cos(ang) * outer;
      const y2 = 200 + Math.sin(ang) * outer;
      spokes += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
    }

    // unique id per instance so gradients/clipPaths don't collide
    const u = 'e' + Math.random().toString(36).slice(2, 8);

    // heavy filters (feTurbulence + animated feDisplacementMap) drop on mobile —
    // they're the single biggest paint cost in the SVG eye.
    const filtersDefs = SLIM ? '' : `
    <filter id="iris-texture-${u}" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${Math.floor(Math.random()*99)}"/>
      <feColorMatrix values="0 0 0 0 0   0 0 0 0 0.85   0 0 0 0 1   0 0 0 0.22 0"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>
    <filter id="caustic-${u}" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves="2" seed="${Math.floor(Math.random()*99)}">
        <animate attributeName="baseFrequency" dur="22s" values="0.012 0.05;0.018 0.045;0.012 0.05" repeatCount="indefinite"/>
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" scale="6"/>
    </filter>`;
    const irisTextureLayer = SLIM ? '' : `
      <g filter="url(#iris-texture-${u})" clip-path="url(#iris-clip-${u})">
        <circle cx="300" cy="200" r="120" fill="#00B7E0"/>
      </g>`;
    const causticLayer = SLIM ? '' : `
    <g class="caustic-overlay" clip-path="url(#iris-clip-${u})">
      <ellipse cx="300" cy="200" rx="110" ry="40" fill="rgba(0, 224, 255, 0.0)" filter="url(#caustic-${u})"/>
    </g>`;

    return `
<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <defs>
    <radialGradient id="iris-grad-${u}" cx="50%" cy="50%" r="50%">
      <stop offset="0%"  stop-color="#9FF1FF"/>
      <stop offset="14%" stop-color="#33E5FF"/>
      <stop offset="38%" stop-color="#00B7E0"/>
      <stop offset="68%" stop-color="#075290"/>
      <stop offset="92%" stop-color="#031F47"/>
      <stop offset="100%" stop-color="#020E22"/>
    </radialGradient>
    <radialGradient id="sclera-shade-${u}" cx="50%" cy="62%" r="68%">
      <stop offset="0%" stop-color="rgba(255,255,255,0)"/>
      <stop offset="68%" stop-color="rgba(11, 46, 79, 0.07)"/>
      <stop offset="100%" stop-color="rgba(3, 19, 43, 0.55)"/>
    </radialGradient>
    <radialGradient id="pupil-glint-${u}" cx="50%" cy="50%" r="50%">
      <stop offset="0%"  stop-color="rgba(0, 224, 255, 0)"/>
      <stop offset="60%" stop-color="rgba(0, 224, 255, 0)"/>
      <stop offset="85%" stop-color="rgba(0, 224, 255, 0.35)"/>
      <stop offset="100%" stop-color="rgba(0, 224, 255, 0)"/>
    </radialGradient>${filtersDefs}
    <clipPath id="eye-clip-${u}"><path d="M 30 200 C 140 60 460 60 570 200 C 460 340 140 340 30 200 Z"/></clipPath>
    <clipPath id="iris-clip-${u}"><circle cx="300" cy="200" r="120"/></clipPath>
  </defs>

  <path class="sclera" d="M 30 200 C 140 60 460 60 570 200 C 460 340 140 340 30 200 Z"/>

  <g clip-path="url(#eye-clip-${u})">
    <rect class="sclera-shade" x="0" y="0" width="600" height="400" fill="url(#sclera-shade-${u})"/>

    <g class="iris-group">
      <circle class="iris-base" cx="300" cy="200" r="120" fill="url(#iris-grad-${u})"/>${irisTextureLayer}
      <g class="iris-spokes" clip-path="url(#iris-clip-${u})">${spokes}</g>
      <circle class="iris-inner-ring" cx="300" cy="200" r="55"/>
      <circle class="iris-limbal" cx="300" cy="200" r="120"/>

      <circle class="pupil-glint" cx="300" cy="200" r="48" fill="url(#pupil-glint-${u})"/>
      <circle class="pupil" cx="300" cy="200" r="22"/>

      <ellipse class="catch-main" cx="262" cy="172" rx="22" ry="14" transform="rotate(-22 262 172)"/>
      <circle class="catch-sub" cx="332" cy="178" r="5"/>
      <circle class="catch-edge" cx="350" cy="232" r="7"/>
    </g>${causticLayer}

    <rect class="lid-shutter lid-shutter-top" x="-30" y="-220" width="660" height="220"/>
    <rect class="lid-shutter lid-shutter-bot" x="-30" y="400" width="660" height="220"/>
  </g>

  <path class="lid-line" d="M 30 200 C 140 60 460 60 570 200" stroke-width="3"/>
  <path class="lid-line" d="M 30 200 C 140 340 460 340 570 200" stroke-width="2"/>
</svg>`;
  }

  function bind(el) {
    if (el.dataset.eyeBound) return;
    el.dataset.eyeBound = '1';
    el.innerHTML = eyeSVG({ spokes: parseInt(el.dataset.spokes || '30', 10) });

    const irisGroup = el.querySelector('.iris-group');
    const pupil = el.querySelector('.pupil');
    const lidTop = el.querySelector('.lid-shutter-top');
    const lidBot = el.querySelector('.lid-shutter-bot');

    const range = parseFloat(el.dataset.range || '18');     // px iris travel in SVG units
    const baseR = parseFloat(el.dataset.pupil || '22');     // base pupil radius
    const dilate = parseFloat(el.dataset.dilate || '8');    // ± dilation range
    const trackCursor = el.dataset.track !== 'off';

    const eye = {
      el, irisGroup, pupil, lidTop, lidBot,
      tx: 0, ty: 0, cx: 0, cy: 0,
      pupilTarget: baseR, pupilCurrent: baseR, baseR, dilate,
      range, trackCursor,
      saccadeTarget: { x: 0, y: 0 },
      nextSaccade: performance.now() + 1500,
      blinkPhase: 0,
      nextBlink: performance.now() + 2500 + Math.random() * 5000,
      blinkStart: 0,
      bbox: el.getBoundingClientRect(),
    };

    function refreshBBox() { eye.bbox = el.getBoundingClientRect(); }
    refreshBBox();
    window.addEventListener('resize', refreshBBox, { passive: true });
    window.addEventListener('scroll', refreshBBox, { passive: true });

    // hover affects pupil dilation
    el.addEventListener('mouseenter', () => { eye.hovered = true; });
    el.addEventListener('mouseleave', () => { eye.hovered = false; });

    eyes.push(eye);
  }

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    lastMove = performance.now();
  });

  function step() {
    const now = performance.now();
    const idle = now - lastMove > 1600;

    for (const eye of eyes) {
      // refresh bbox periodically (cheap)
      if (Math.random() < 0.04) eye.bbox = eye.el.getBoundingClientRect();
      const r = eye.bbox;
      if (!r || r.width === 0) continue;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;

      let targetX = 0, targetY = 0, pupilT = eye.baseR;

      if (!eye.trackCursor || idle) {
        // saccades
        if (now > eye.nextSaccade) {
          eye.saccadeTarget.x = (Math.random() - 0.5) * 1.4;
          eye.saccadeTarget.y = (Math.random() - 0.5) * 0.9;
          // bias toward gentle movements
          if (Math.random() < 0.3) { eye.saccadeTarget.x *= 0.3; eye.saccadeTarget.y *= 0.3; }
          eye.nextSaccade = now + 700 + Math.random() * 2400;
        }
        targetX = eye.saccadeTarget.x * eye.range;
        targetY = eye.saccadeTarget.y * eye.range;
        pupilT = eye.baseR + Math.sin(now * 0.0009) * eye.dilate * 0.2;
      } else {
        const dx = mouseX - cx;
        const dy = mouseY - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const norm = Math.min(1, dist / 700);
        const angle = Math.atan2(dy, dx);
        targetX = Math.cos(angle) * eye.range * norm;
        targetY = Math.sin(angle) * eye.range * norm * 0.72;
        pupilT = eye.baseR + eye.dilate * 0.6 - norm * eye.dilate;
        if (eye.hovered) pupilT += eye.dilate * 0.4;
      }

      const k = idle ? 0.08 : 0.14;
      eye.cx += (targetX - eye.cx) * k;
      eye.cy += (targetY - eye.cy) * k;
      eye.irisGroup.setAttribute('transform', `translate(${eye.cx.toFixed(2)} ${eye.cy.toFixed(2)})`);

      eye.pupilCurrent += (pupilT - eye.pupilCurrent) * 0.06;
      if (eye.pupil) eye.pupil.setAttribute('r', eye.pupilCurrent.toFixed(2));

      // blink
      if (eye.lidTop && eye.lidBot) {
        if (eye.blinkPhase === 0 && now > eye.nextBlink) {
          eye.blinkPhase = 1;
          eye.blinkStart = now;
        }
        if (eye.blinkPhase === 1) {
          const T = now - eye.blinkStart;
          const closeT = 110, holdT = 60, openT = 170;
          const total = closeT + holdT + openT;
          let v;
          if (T < closeT) v = T / closeT;
          else if (T < closeT + holdT) v = 1;
          else if (T < total) v = 1 - (T - closeT - holdT) / openT;
          else {
            v = 0;
            eye.blinkPhase = 0;
            eye.nextBlink = now + 3000 + Math.random() * 5500;
          }
          v = Math.max(0, Math.min(1, v));
          eye.lidTop.setAttribute('transform', `translate(0 ${(v * 360).toFixed(1)})`);
          eye.lidBot.setAttribute('transform', `translate(0 ${(-v * 50).toFixed(1)})`);
        }
      }
    }

    requestAnimationFrame(step);
  }

  function init() {
    document.querySelectorAll('[data-eye]').forEach(bind);
    requestAnimationFrame(step);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }

  // expose helpers
  window.Eyeconic = window.Eyeconic || {};
  window.Eyeconic.bindEye = bind;
})();
