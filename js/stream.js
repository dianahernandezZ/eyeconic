/* Eyeconic — simulated live blendshape stream for hero panel */

(function () {
  const out = document.querySelector('[data-stream]');
  if (!out) return;

  const shapes = [
    'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookInLeft', 'eyeLookOutLeft',
    'eyeLookUpLeft', 'eyeLookDownLeft', 'eyeSquintLeft', 'eyeWideLeft',
    'browInnerUp', 'browDownLeft', 'browOuterUpLeft',
    'jawOpen', 'mouthSmileLeft', 'mouthFrownLeft', 'mouthPucker', 'mouthRollLower',
  ];
  const state = {};
  const phase = {};
  shapes.forEach((s, i) => { state[s] = Math.random() * 0.25; phase[s] = i * 0.7 + Math.random(); });

  let frame = 0;
  const start = performance.now();

  // colorize numbers inside JSON
  function format(json) {
    return json
      .replace(/("[^"]+")\s*:/g, '<span class="k">$1</span>:')
      .replace(/:\s*(-?\d+(\.\d+)?)/g, ': <span class="n">$1</span>')
      .replace(/:\s*(true|false)/g, ': <span class="b">$1</span>')
      .replace(/:\s*("[^"]+")/g, ': <span class="s">$1</span>');
  }

  function tick() {
    frame++;
    const t = (performance.now() - start) / 1000;

    for (const s of shapes) {
      phase[s] += 0.03 + Math.random() * 0.02;
      const target = (Math.sin(phase[s]) * 0.5 + 0.5) * 0.78;
      state[s] += (target - state[s]) * 0.08;
    }

    const gLx = (Math.sin(t * 0.7) * 0.4 + state.eyeLookOutLeft * 0.1).toFixed(3);
    const gLy = (Math.cos(t * 0.5) * 0.25 - state.eyeLookDownLeft * 0.1).toFixed(3);
    const gRx = (Math.sin(t * 0.7 + 0.4) * 0.42).toFixed(3);
    const gRy = (Math.cos(t * 0.5 + 0.2) * 0.27).toFixed(3);

    const procMs = (8 + Math.random() * 9).toFixed(1);
    const yaw   = (Math.sin(t * 0.31) * 9).toFixed(2);
    const pitch = (Math.cos(t * 0.42) * 5).toFixed(2);
    const roll  = (Math.sin(t * 0.55) * 4).toFixed(2);

    const fnum = String(frame).padStart(6, '0');

    const json =
`{
  "frame": "${fnum}",
  "face_detected": true,
  "processing_ms": ${procMs},
  "eyes": {
    "left":  { "gaze": [${gLx}, ${gLy}], "openness": ${(1 - state.eyeBlinkLeft).toFixed(3)}, "squint": ${state.eyeSquintLeft.toFixed(3)} },
    "right": { "gaze": [${gRx}, ${gRy}], "openness": ${(1 - state.eyeBlinkRight).toFixed(3)}, "squint": ${state.eyeSquintLeft.toFixed(3)} }
  },
  "head_pose_deg": { "yaw": ${yaw}, "pitch": ${pitch}, "roll": ${roll} },
  "blendshapes": {
    "browInnerUp":      ${state.browInnerUp.toFixed(3)},
    "browOuterUpLeft":  ${state.browOuterUpLeft.toFixed(3)},
    "browDownLeft":     ${state.browDownLeft.toFixed(3)},
    "eyeBlinkLeft":     ${state.eyeBlinkLeft.toFixed(3)},
    "eyeSquintLeft":    ${state.eyeSquintLeft.toFixed(3)},
    "eyeWideLeft":      ${state.eyeWideLeft.toFixed(3)},
    "eyeLookInLeft":    ${state.eyeLookInLeft.toFixed(3)},
    "eyeLookOutLeft":   ${state.eyeLookOutLeft.toFixed(3)},
    "eyeLookUpLeft":    ${state.eyeLookUpLeft.toFixed(3)},
    "eyeLookDownLeft":  ${state.eyeLookDownLeft.toFixed(3)},
    "jawOpen":          ${state.jawOpen.toFixed(3)},
    "mouthSmileLeft":   ${state.mouthSmileLeft.toFixed(3)},
    "mouthPucker":      ${state.mouthPucker.toFixed(3)},
    "mouthRollLower":   ${state.mouthRollLower.toFixed(3)}
    /* … 38 more */
  }
}`;

    out.innerHTML = format(json);
    setTimeout(() => requestAnimationFrame(tick), 75);
  }

  tick();

  // also drive small ticker counters
  document.querySelectorAll('[data-ticker]').forEach(el => {
    const base = parseFloat(el.dataset.ticker);
    const jitter = parseFloat(el.dataset.jitter || '0.6');
    setInterval(() => {
      const v = base + (Math.random() - 0.5) * 2 * jitter;
      el.textContent = v.toFixed(1);
    }, 380);
  });
})();
