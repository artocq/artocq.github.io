(() => {
  const splash = document.getElementById('splash');
  const canvas = splash.querySelector('canvas');
  const context = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const intro = 330;      // ms before the wipe starts
  const span = 1170;      // virtual ms the wipe covers (330 -> 1500)
  const minFill = 1100;   // fastest possible fill, so quick loads still animate
  let target = 0;         // real loading progress, 0..1
  let shown = 0;          // what is drawn
  let finishing = null;   // callback once the app is ready
  let active = true;
  function showWordmark() {
    active = false;
    splash.classList.remove('is-animating');
    splash.classList.add('is-settled');
    canvas.remove();
    if (finishing) finishing();
  }
  // Loading stages report progress here; the wipe follows the real load.
  window.voxifySplash = {
    progress(value) { target = Math.max(target, Math.min(0.95, value)); },
    complete(done) {
      if (!active) { done(); return; }
      target = 1;
      finishing = done;
      // Never hold the app back if frames are throttled (background tab).
      setTimeout(() => { if (active) showWordmark(); }, 2500);
    },
  };
  if (!context || reducedMotion.matches) {
    showWordmark();
    return;
  }

  const wordmark = new Image();
  wordmark.src = splash.dataset.wordmark;
  const crop = { x: 46, y: 45, width: 699, height: 229 };
  const lime = '#BEF851';
  const lilac = '#CEC1FF';
  let frameWidth = 0;
  let frameHeight = 0;
  let scale = 1;
  let wordWidth = 0;
  let wordHeight = 0;
  let solid;
  let ribs;
  let slice;

  function ease(t) {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  }

  function tint(color) {
    const layer = document.createElement('canvas');
    layer.width = wordWidth;
    layer.height = wordHeight;
    const ink = layer.getContext('2d');
    ink.drawImage(wordmark, crop.x, crop.y, crop.width, crop.height, 0, 0, wordWidth, wordHeight);
    ink.globalCompositeOperation = 'source-in';
    ink.fillStyle = color;
    ink.fillRect(0, 0, wordWidth, wordHeight);
    return layer;
  }

  function sizeCanvas() {
    const width = splash.clientWidth;
    const height = splash.clientHeight;
    const density = Math.min(window.devicePixelRatio || 1, 2, 2000 / width, 2000 / height);
    if (width === frameWidth && height === frameHeight && density === scale) return;
    frameWidth = width;
    frameHeight = height;
    scale = density;
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    // Same share of the screen as --word-width in index.html.
    wordWidth = Math.max(1, Math.round(canvas.width * (width <= height ? .78 : .81)));
    wordHeight = Math.max(1, Math.round(wordWidth * crop.height / crop.width));
    solid = tint(lime);
    ribs = tint('#839888');
    slice = tint(lilac);
  }

  function drawColumns(layer, start, end, offsetY) {
    const left = Math.max(0, start);
    const right = Math.min(wordWidth, end);
    if (right <= left) return;
    const width = right - left;
    context.drawImage(layer, left, 0, width, wordHeight, left, offsetY, width, wordHeight);
  }

  function draw(elapsed, progress) {
    const t = progress > 0 ? intro + span * progress : Math.min(elapsed, intro);
    sizeCanvas();
    const width = canvas.width;
    const height = canvas.height;
    const center = height * .51;
    const left = (width - wordWidth) / 2;
    const top = center - wordHeight / 2;
    const position = progress;
    const edge = Math.round(wordWidth * (-.024 + 1.055 * position));
    const settle = ease((t - 1300) / 200);

    context.resetTransform();
    context.clearRect(0, 0, width, height);
    context.translate(left, top);

    const step = Math.max(3, Math.round(wordWidth / 84));
    const amplitude = wordHeight * .17 * (1 - settle) * ease((t - 70) / 300);
    for (let x = Math.floor(Math.max(0, edge) / step) * step; x < wordWidth; x += step) {
      const distance = Math.max(0, (x - edge) / wordWidth);
      const offset = amplitude * Math.exp(-7.5 * distance) * Math.sin(distance * 30);
      context.globalAlpha = .24;
      drawColumns(ribs, Math.max(x, edge), x + step, offset);
      context.globalAlpha = .64;
      drawColumns(ribs, Math.max(x, edge), x + Math.max(1, Math.round(step * .24)), offset);
    }
    context.globalAlpha = 1;
    drawColumns(solid, 0, edge, 0);

    // The A′(x) mark stays while loading is paused and fades only at the very end.
    const cutOpacity = ease((t - 310) / 110) * (1 - ease((progress - 0.96) / 0.04));
    if (cutOpacity > 0) {
      const cutWidth = Math.max(1, Math.round(2.4 * scale));
      context.globalAlpha = cutOpacity;
      drawColumns(slice, edge - cutWidth, edge + cutWidth, 0);
      context.strokeStyle = lilac;
      context.fillStyle = lilac;
      context.lineWidth = Math.max(1, scale);
      const markY = -Math.max(14 * scale, wordHeight * .12);
      context.globalAlpha = cutOpacity * .55;
      context.beginPath();
      context.moveTo(edge, markY);
      context.lineTo(edge, wordHeight * .16);
      context.stroke();
      context.globalAlpha = cutOpacity;
      context.fillRect(edge - 3 * scale, markY, 6 * scale, scale);
      context.textAlign = 'center';
      context.textBaseline = 'bottom';
      context.font = `${Math.max(13 * scale, wordHeight * .08)}px Georgia, serif`;
      const label = 'A′(x)';
      const margin = context.measureText(label).width / 2 + 5 * scale;
      const labelX = Math.max(margin - left, Math.min(width - left - margin, edge));
      context.fillText(label, labelX, markY - 5 * scale);
    }

    const integralOpacity = 1 - ease((t - 210) / 150);
    if (integralOpacity > 0) {
      const compress = ease((t - 100) / 280);
      context.save();
      context.globalAlpha = integralOpacity;
      context.fillStyle = lime;
      context.translate(wordWidth * (.09 - .106 * compress), wordHeight * .54);
      context.scale(1 - .94 * compress, 1);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = `${wordHeight * (1.01 - .22 * compress)}px Georgia, serif`;
      context.fillText('∫', 0, 0);
      context.restore();
    }
    context.globalAlpha = 1;
  }

  wordmark.decode().then(() => {
    if (!splash.isConnected) return;
    const started = performance.now();
    let last = started;
    function animate(now) {
      if (!splash.isConnected) return;
      const elapsed = now - started;
      const dt = now - last;
      last = now;
      // Slow creep while the bundle downloads so the wipe never looks frozen.
      const creep = 0.5 * (1 - Math.exp(-Math.max(0, elapsed - intro) / 4000));
      const goal = Math.max(target, creep);
      if (elapsed > intro) {
        // Time-based easing, so the speed does not depend on the frame rate.
        const step = Math.min(dt / minFill, (goal - shown) * (1 - Math.exp(-dt / 180)) + dt / 6000);
        shown = Math.min(goal, shown + Math.max(0, step));
      }
      if (shown >= 0.999 && finishing) {
        shown = 1;
        draw(elapsed, 1);
        showWordmark();
        return;
      }
      draw(elapsed, shown);
      splash.classList.add('is-animating');
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }).catch(showWordmark);
})();
