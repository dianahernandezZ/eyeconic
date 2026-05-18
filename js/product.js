/* Eyeconic — product page: slider-driven eye rig */

(function () {
  const stage = document.querySelector('[data-rig-eye]');
  if (!stage) return;

  // wait until eye binds, then grab refs
  function getEye() {
    return {
      irisGroup: stage.querySelector('.iris-group'),
      pupil: stage.querySelector('.pupil'),
      lidTop: stage.querySelector('.lid-shutter-top'),
      lidBot: stage.querySelector('.lid-shutter-bot'),
      sclera: stage.querySelector('.sclera'),
    };
  }

  // disable cursor tracking for this eye — sliders take over
  stage.dataset.track = 'off';

  const state = {
    lookX: 0,    // -1..1
    lookY: 0,    // -1..1
    blink: 0,    // 0..1
    squint: 0,   // 0..1
    dilate: 0,   // 0..1
    wide: 0,     // 0..1
  };

  function apply() {
    const eye = getEye();
    if (!eye.irisGroup) { requestAnimationFrame(apply); return; }

    // gaze: clamp to range
    const tx = state.lookX * 38;
    const ty = state.lookY * 26;
    eye.irisGroup.setAttribute('transform', `translate(${tx.toFixed(2)} ${ty.toFixed(2)})`);

    // pupil: base 22, dilate up to 38, squint shrinks to 14
    if (eye.pupil) {
      const r = 22 + state.dilate * 16 - state.squint * 8;
      eye.pupil.setAttribute('r', r.toFixed(2));
    }

    // blink shutters: blink closes top from -220 to ~200, bot from 400 to ~200
    if (eye.lidTop && eye.lidBot) {
      const b = state.blink;
      const sq = state.squint * 0.4;
      const wd = state.wide * -0.18;
      const v = Math.max(0, Math.min(1, b + sq + wd));
      eye.lidTop.setAttribute('transform', `translate(0 ${(v * 360).toFixed(1)})`);
      eye.lidBot.setAttribute('transform', `translate(0 ${(-v * 60).toFixed(1)})`);
    }
  }

  // wire sliders
  document.querySelectorAll('[data-slider]').forEach(input => {
    const key = input.dataset.slider;
    const out = document.querySelector(`[data-out="${key}"]`);
    function update() {
      const v = parseFloat(input.value);
      state[key] = v;
      if (out) out.textContent = v.toFixed(2);
      apply();
    }
    input.addEventListener('input', update);
    update();
  });

  // randomize button
  const rand = document.querySelector('[data-randomize]');
  if (rand) {
    rand.addEventListener('click', () => {
      document.querySelectorAll('[data-slider]').forEach(input => {
        const key = input.dataset.slider;
        const min = parseFloat(input.min);
        const max = parseFloat(input.max);
        let v;
        if (key === 'blink') v = Math.random() < 0.2 ? Math.random() : 0;
        else if (key === 'lookX' || key === 'lookY') v = (Math.random() - 0.5) * 2 * 0.8;
        else v = Math.random() * max;
        input.value = v;
        input.dispatchEvent(new Event('input'));
      });
    });
  }

  // reset button
  const reset = document.querySelector('[data-reset]');
  if (reset) {
    reset.addEventListener('click', () => {
      document.querySelectorAll('[data-slider]').forEach(input => {
        input.value = 0;
        input.dispatchEvent(new Event('input'));
      });
    });
  }

  // dead vtuber eye: just blinks mechanically every 4s, no gaze
  const dead = document.querySelector('[data-dead-eye]');
  if (dead) {
    dead.dataset.track = 'off';
    setInterval(() => {
      const lt = dead.querySelector('.lid-shutter-top');
      const lb = dead.querySelector('.lid-shutter-bot');
      if (!lt || !lb) return;
      let t = 0;
      const start = performance.now();
      function tick(now) {
        const dt = now - start;
        if (dt > 280) {
          lt.setAttribute('transform', 'translate(0 0)');
          lb.setAttribute('transform', 'translate(0 0)');
          return;
        }
        const v = dt < 140 ? dt / 140 : 1 - (dt - 140) / 140;
        lt.setAttribute('transform', `translate(0 ${(v * 360).toFixed(1)})`);
        lb.setAttribute('transform', `translate(0 ${(-v * 50).toFixed(1)})`);
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }, 4200);
  }
})();
