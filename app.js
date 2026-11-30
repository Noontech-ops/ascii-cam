(function () {
  const video = document.getElementById('video');
  const sampling = document.getElementById('sampling');
  const output = document.getElementById('asciiOutput');
  const permissionPrompt = document.getElementById('permissionPrompt');
  const startBtn = document.getElementById('startCamera');
  const engineSelector = document.getElementById('engineSelector');
  const densitySlider = document.getElementById('density');
  const densityValue = document.getElementById('densityValue');
  const colorToggle = document.getElementById('colorToggle');
  const mirrorToggle = document.getElementById('mirrorToggle');
  const screenshotBtn = document.getElementById('screenshotBtn');
  const screenshotCanvas = document.getElementById('screenshotCanvas');
  const fpsEl = document.getElementById('fps');
  const themeToggle = document.getElementById('themeToggle');

  let currentEngine = 'classic';
  let cols = 80;
  let colorMode = true;
  let mirrored = true;
  let stream = null;
  let animId = null;

  let frameCount = 0;
  let lastFpsTime = performance.now();

  function initTheme() {
    const saved = localStorage.getItem('ascii-cam-theme');
    if (saved) {
      document.documentElement.setAttribute('data-theme', saved);
    }
  }

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('ascii-cam-theme', next); } catch (e) {}
  });

  engineSelector.addEventListener('click', (e) => {
    const btn = e.target.closest('.engine-btn');
    if (!btn) return;
    engineSelector.querySelectorAll('.engine-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentEngine = btn.dataset.engine;
    if (currentEngine === 'matrix') Renderer.resetMatrixState();
  });

  densitySlider.addEventListener('input', () => {
    cols = parseInt(densitySlider.value, 10);
    densityValue.textContent = cols;
  });

  colorToggle.addEventListener('click', () => {
    colorMode = !colorMode;
    colorToggle.setAttribute('aria-pressed', colorMode);
    colorToggle.querySelector('.toggle-label').textContent = colorMode ? 'On' : 'Off';
  });

  mirrorToggle.addEventListener('click', () => {
    mirrored = !mirrored;
    mirrorToggle.setAttribute('aria-pressed', mirrored);
    mirrorToggle.querySelector('.toggle-label').textContent = mirrored ? 'On' : 'Off';
    if (mirrored) {
      output.classList.add('mirrored');
    } else {
      output.classList.remove('mirrored');
    }
  });

  screenshotBtn.addEventListener('click', () => {
    if (Capture.renderToCanvas(output, screenshotCanvas)) {
      Capture.download(screenshotCanvas, `ascii-cam-${Date.now()}.png`);
    }
  });

  startBtn.addEventListener('click', startCamera);

  async function startCamera() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      video.srcObject = stream;
      await video.play();

      permissionPrompt.style.display = 'none';
      output.classList.add('active');
      output.classList.add('mirrored');

      requestAnimationFrame(renderLoop);
    } catch (err) {
      permissionPrompt.innerHTML = `
        <div class="error-message">
          <p>Could not access camera: ${err.name === 'NotAllowedError' ? 'Permission denied. Please allow camera access in your browser settings.' : err.message}</p>
          <button class="btn btn-primary" onclick="location.reload()">Try Again</button>
        </div>`;
    }
  }

  const ctx = sampling.getContext('2d', { willReadFrequently: true });

  function renderLoop() {
    if (!stream) return;
    animId = requestAnimationFrame(renderLoop);

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (vw === 0 || vh === 0) return;

    sampling.width = vw;
    sampling.height = vh;
    ctx.drawImage(video, 0, 0, vw, vh);

    const imageData = ctx.getImageData(0, 0, vw, vh);
    const html = Renderer.render(currentEngine, imageData.data, vw, vh, cols, colorMode);
    output.innerHTML = html;

    frameCount++;
    const now = performance.now();
    if (now - lastFpsTime >= 1000) {
      fpsEl.textContent = `${frameCount} fps`;
      frameCount = 0;
      lastFpsTime = now;
    }
  }

  initTheme();
})();
