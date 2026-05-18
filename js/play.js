/* Eyeconic — play sandbox: webcam / image upload → live API */

(function () {
  const els = {
    endpoint: document.querySelector('[data-endpoint]'),
    mode: document.querySelectorAll('[data-mode]'),
    viewport: document.querySelector('[data-viewport]'),
    video: document.querySelector('[data-video]'),
    image: document.querySelector('[data-image]'),
    overlay: document.querySelector('[data-overlay]'),
    placeholder: document.querySelector('[data-placeholder]'),
    startWebcam: document.querySelector('[data-start-webcam]'),
    stopWebcam: document.querySelector('[data-stop-webcam]'),
    fileInput: document.querySelector('[data-file]'),
    fileBtn: document.querySelector('[data-file-btn]'),
    pause: document.querySelector('[data-pause]'),
    status: document.querySelector('[data-status]'),
    fps: document.querySelector('[data-fps]'),
    ms: document.querySelector('[data-ms]'),
    bars: document.querySelector('[data-bars]'),
    gazeL: document.querySelector('[data-gaze-l]'),
    gazeR: document.querySelector('[data-gaze-r]'),
    emo: document.querySelector('[data-emo]'),
    emoConf: document.querySelector('[data-emo-conf]'),
    pose: document.querySelector('[data-pose]'),
    statsTile: document.querySelector('[data-stats-tile]'),
    yaw: document.querySelector('[data-yaw]'),
    pitch: document.querySelector('[data-pitch]'),
    roll: document.querySelector('[data-roll]'),
  };

  if (!els.viewport) return;

  let mode = 'webcam';
  let mediaStream = null;
  let frameLoop = null;
  let paused = false;
  let lastFrameTs = performance.now();
  let smoothedFps = 0;
  let smoothedMs = 0;

  // bar setup
  const TRACKED_SHAPES = [
    'eyeBlinkLeft', 'eyeBlinkRight',
    'eyeSquintLeft', 'eyeSquintRight',
    'eyeWideLeft', 'eyeWideRight',
    'browInnerUp', 'browDownLeft',
    'jawOpen', 'mouthSmileLeft', 'mouthPucker', 'mouthFrownLeft',
  ];
  function buildBars() {
    els.bars.innerHTML = TRACKED_SHAPES.map(s => `
      <div class="bar-row" data-bar="${s}">
        <span class="name">${s.replace(/([A-Z])/g, ' $1').toLowerCase().trim()}</span>
        <span class="track"><span class="fill"></span></span>
        <span class="v">0.00</span>
      </div>
    `).join('');
  }
  buildBars();

  function setBar(name, v) {
    const row = els.bars.querySelector(`[data-bar="${name}"]`);
    if (!row) return;
    row.querySelector('.fill').style.width = `${(v * 100).toFixed(1)}%`;
    row.querySelector('.v').textContent = v.toFixed(2);
  }

  // mode switch
  els.mode.forEach(b => {
    b.addEventListener('click', () => {
      mode = b.dataset.mode;
      els.mode.forEach(x => x.classList.remove('is-active'));
      b.classList.add('is-active');
      teardown();
      if (mode === 'webcam') {
        els.video.style.display = '';
        els.image.style.display = 'none';
      } else {
        els.video.style.display = 'none';
        els.image.style.display = '';
      }
      showPlaceholder(true);
    });
  });

  // start webcam
  els.startWebcam.addEventListener('click', async () => {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: false });
      els.video.srcObject = mediaStream;
      await els.video.play();
      showPlaceholder(false);
      startLoop();
      els.startWebcam.style.display = 'none';
      els.stopWebcam.style.display = '';
    } catch (e) {
      setStatus('cam · denied · check browser permission');
    }
  });
  els.stopWebcam.addEventListener('click', () => {
    teardown();
    showPlaceholder(true);
  });

  // image upload
  els.fileInput.addEventListener('change', () => {
    const f = els.fileInput.files[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setStatus('error · not an image file');
      return;
    }
    // auto-switch to image mode so the upload is visible
    teardown();
    mode = 'image';
    els.mode.forEach(x => x.classList.toggle('is-active', x.dataset.mode === 'image'));
    els.video.style.display = 'none';
    els.image.style.display = '';

    const url = URL.createObjectURL(f);
    els.image.src = url;
    setStatus('decoding…');
    els.image.onload = () => {
      showPlaceholder(false);
      analyzeImage(els.image);
    };
    els.image.onerror = () => setStatus('error · could not decode image');
  });

  // pause
  els.pause.addEventListener('click', () => {
    paused = !paused;
    els.pause.textContent = paused ? 'Resume' : 'Pause';
  });

  function showPlaceholder(yes) {
    els.placeholder.classList.toggle('hidden', !yes);
  }
  function setStatus(s) { if (els.status) els.status.textContent = s; }

  function teardown() {
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
      mediaStream = null;
    }
    if (frameLoop) {
      cancelAnimationFrame(frameLoop);
      frameLoop = null;
    }
    els.startWebcam.style.display = '';
    els.stopWebcam.style.display = 'none';
    els.statsTile.classList.remove('is-live');
    setStatus('idle');
  }

  function startLoop() {
    setStatus('live · streaming');
    els.statsTile.classList.add('is-live');
    const tmp = document.createElement('canvas');
    tmp.width = 480;
    tmp.height = 360;
    const tctx = tmp.getContext('2d');
    let inflight = false;

    async function tick() {
      if (paused) { frameLoop = requestAnimationFrame(tick); return; }
      if (!inflight && els.video.readyState >= 2) {
        inflight = true;
        // scale to a smaller canvas for speed
        const vw = els.video.videoWidth || 640;
        const vh = els.video.videoHeight || 480;
        const aspect = vw / vh;
        tmp.width = 480;
        tmp.height = Math.round(480 / aspect);
        tctx.drawImage(els.video, 0, 0, tmp.width, tmp.height);
        const dataURL = tmp.toDataURL('image/jpeg', 0.75);
        const t0 = performance.now();
        try {
          const data = await callApi(dataURL);
          const t1 = performance.now();
          updateTelemetry(data, t1 - t0);
          drawOverlay(data);
        } catch (e) {
          setStatus('error · ' + (e.message || 'fetch failed'));
        }
        inflight = false;
      }
      frameLoop = requestAnimationFrame(tick);
    }
    frameLoop = requestAnimationFrame(tick);
  }

  async function analyzeImage(imgEl) {
    setStatus('analyzing image…');
    els.statsTile.classList.add('is-live');
    const tmp = document.createElement('canvas');
    const w = Math.min(800, imgEl.naturalWidth);
    const h = Math.round(w * imgEl.naturalHeight / imgEl.naturalWidth);
    tmp.width = w; tmp.height = h;
    tmp.getContext('2d').drawImage(imgEl, 0, 0, w, h);
    const dataURL = tmp.toDataURL('image/jpeg', 0.85);
    const t0 = performance.now();
    try {
      const data = await callApi(dataURL);
      const t1 = performance.now();
      updateTelemetry(data, t1 - t0);
      drawOverlay(data);
      setStatus('one-shot · complete');
    } catch (e) {
      setStatus('error · ' + (e.message || 'fetch failed'));
    }
  }

  async function callApi(dataURL) {
    const endpoint = (els.endpoint.value || '').trim().replace(/\/+$/, '');
    if (!endpoint) throw new Error('no endpoint');
    const url = endpoint + '/v1/analyze/base64';
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image_base64: dataURL }),
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  function updateTelemetry(data, clientMs) {
    // server processing_ms vs roundtrip
    const procMs = data.processing_ms || clientMs;
    smoothedMs += (procMs - smoothedMs) * 0.3;
    const now = performance.now();
    const dt = now - lastFrameTs;
    lastFrameTs = now;
    const fps = 1000 / dt;
    smoothedFps += (fps - smoothedFps) * 0.2;
    els.ms.textContent = smoothedMs.toFixed(1);
    els.fps.textContent = smoothedFps.toFixed(1);

    if (!data.face_detected) {
      setStatus('no face · keep moving');
      return;
    }
    setStatus('live · face locked');

    const bs = data.blendshapes || {};
    TRACKED_SHAPES.forEach(s => setBar(s, bs[s] || 0));

    if (data.eyes) {
      const lg = data.eyes.left && data.eyes.left.gaze;
      const rg = data.eyes.right && data.eyes.right.gaze;
      if (lg) placeGazeDot(els.gazeL, lg[0], lg[1]);
      if (rg) placeGazeDot(els.gazeR, rg[0], rg[1]);
    }
    if (data.emotion) {
      els.emo.textContent = (data.emotion.label || 'neutral');
      els.emoConf.textContent = ((data.emotion.confidence || 0) * 100).toFixed(0) + '%';
    }
    if (data.head_pose_deg) {
      els.yaw.textContent = (data.head_pose_deg.yaw || 0).toFixed(1) + '°';
      els.pitch.textContent = (data.head_pose_deg.pitch || 0).toFixed(1) + '°';
      els.roll.textContent = (data.head_pose_deg.roll || 0).toFixed(1) + '°';
    }
  }

  function placeGazeDot(dot, gx, gy) {
    // gaze components ~-1..1 (normalised)
    const x = 50 + Math.max(-1, Math.min(1, gx)) * 45;
    const y = 50 + Math.max(-1, Math.min(1, gy)) * 45;
    dot.style.left = x + '%';
    dot.style.top = y + '%';
  }

  function drawOverlay(data) {
    const canvas = els.overlay;
    const ctx = canvas.getContext('2d');
    const target = mode === 'webcam' ? els.video : els.image;
    const w = target.videoWidth || target.naturalWidth || target.clientWidth;
    const h = target.videoHeight || target.naturalHeight || target.clientHeight;
    canvas.width = w; canvas.height = h;
    ctx.clearRect(0, 0, w, h);

    if (!data.face_detected) return;

    // draw eye-center crosshairs + gaze vectors
    if (data.eyes) {
      for (const side of ['left', 'right']) {
        const eye = data.eyes[side];
        if (!eye || !eye.iris_center_px) continue;
        const [ex, ey] = eye.iris_center_px;
        const color = side === 'left' ? '#00E0FF' : '#E8B547';
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, ey, 8, 0, Math.PI * 2);
        ctx.stroke();
        // gaze line
        if (eye.gaze) {
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(ex + eye.gaze[0] * 90, ey + eye.gaze[1] * 90);
          ctx.stroke();
        }
        // tag
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText(side.toUpperCase(), ex + 12, ey - 12);
      }
    }
  }

  // initial state
  setStatus('idle · pick a source');
})();
