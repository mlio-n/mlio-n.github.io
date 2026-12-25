(() => {
  const dialog = document.querySelector('.gravity');
  const layer = dialog.querySelector('.gravity-pieces');
  const touch = matchMedia('(hover: none) and (pointer: coarse)');
  const editing = () => document.activeElement?.matches(':read-write, select');
  const targets = [
    '.wordmark', '.mast-status', '.nav-links a', '.lang-toggle',
    '#hero-title', '.hero-lead', '.hero-actions .btn', '.directory-plate', '.directory-link',
    '.ledger-bar', '.ledger-grid > *', '.manifesto-head', '.origin-item',
    '.photo-card', '.life-text h2', '.life-lead', '.ritual-row', '.stack-intro', '.stack-cell',
    '.dispatch-head', '.dispatch-cell', '.contact-sheet__info', '.form-field', '#cf-submit',
    '.footer-mast', '.footer-links a', '.gravity-trigger', '.footer-meta > span'
  ];
  let frame;

  // Keep the real page in place, including its form, focus and scroll position.
  function snapshot(width, height) {
    const pieces = [];
    const headerBottom = document.querySelector('.site-header').getBoundingClientRect().bottom;
    for (const source of document.querySelectorAll(targets.join(','))) {
      const rect = source.getBoundingClientRect();
      const top = source.closest('.site-header') ? 0 : headerBottom;
      if (!rect.width || !rect.height || rect.bottom <= top || rect.top >= height ||
          rect.right <= 0 || rect.left >= width) continue;

      const el = source.cloneNode(true);
      el.removeAttribute('data-reveal');
      el.removeAttribute('id');
      for (const child of el.querySelectorAll('[id], [name]')) {
        child.removeAttribute('id');
        child.removeAttribute('name');
      }
      // Preserve typography and padding inherited from the original containers.
      const style = getComputedStyle(source);
      for (const prop of ['fontSize', 'fontWeight', 'lineHeight', 'textDecorationLine',
          'padding', 'display', 'alignItems', 'justifyContent']) {
        el.style[prop] = style[prop];
      }
      if (source.matches('.directory-link')) {
        const items = Array.from(source.closest('ol').children);
        el.style.counterReset = 'hero-idx ' + (items.indexOf(source.parentElement) + 1);
      }
      el.style.width = rect.width + 'px';
      el.style.height = rect.height + 'px';
      el.style.left = rect.left + 'px';
      el.style.top = rect.top + 'px';

      pieces.push({
        el, rect, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2,
        vx: (Math.random() - 0.5) * width * 0.55, vy: -Math.random() * 130,
        spin: (Math.random() - 0.5) * 2.6, angle: 0,
        scale: Math.min(1, width * 0.45 / rect.width, height * 0.23 / rect.height,
          height * 0.42 / Math.hypot(rect.width, rect.height))
      });
    }
    return pieces;
  }

  function drop(pieces, width, height) {
    // Anchor the original viewport to the new floor on rotation or resize.
    layer.style.width = width + 'px';
    layer.style.height = height + 'px';
    function fit() {
      const scale = Math.min(innerWidth / width, innerHeight / height);
      layer.style.transform = `translateX(-50%) scale(${scale})`;
    }
    fit();
    window.addEventListener('resize', fit);
    dialog.addEventListener('close', () => window.removeEventListener('resize', fit), { once: true });

    let last = performance.now();
    let elapsed = 0;
    function step(now) {
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.033));
      last = now;
      elapsed += dt;
      let moving = false;
      for (const p of pieces) {
        if (p.resting) continue;
        const { rect } = p;
        const scale = 1 - (1 - p.scale) * Math.min(1, elapsed / 0.45);
        p.angle += p.spin * dt;
        p.vy += height * 3.4 * dt;
        p.y += p.vy * dt;
        p.x += p.vx * dt;

        // Use the rotated bounds so the lowest corner lands on the floor.
        const cos = Math.abs(Math.cos(p.angle));
        const sin = Math.abs(Math.sin(p.angle));
        const edge = (rect.width * cos + rect.height * sin) * scale / 2;
        const floor = height - (rect.height * cos + rect.width * sin) * scale / 2;
        if (p.x < edge || p.x > width - edge) {
          p.x = Math.max(edge, Math.min(width - edge, p.x));
          p.vx *= -0.45;
        }
        if (p.y >= floor) {
          p.y = floor;
          p.vy = -Math.abs(p.vy) * 0.24;
          p.vx *= 0.6;
          p.spin *= -0.4;
          p.resting = elapsed >= 0.45 && Math.abs(p.vy) < height * 0.055;
        }
        const dx = p.x - rect.left - rect.width / 2;
        const dy = p.y - rect.top - rect.height / 2;
        p.el.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${p.angle}rad) scale(${scale})`;
        if (!p.resting) moving = true;
      }
      if (moving) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }

  function start() {
    if (dialog.open) return;
    window.scrollTo({ top: window.scrollY, behavior: 'instant' });
    const { innerWidth: width, innerHeight: height } = window;
    const pieces = matchMedia('(prefers-reduced-motion: reduce)').matches ? [] : snapshot(width, height);
    layer.replaceChildren(...pieces.map(p => p.el));
    dialog.showModal();
    if (pieces.length) drop(pieces, width, height);
  }

  dialog.addEventListener('close', () => {
    cancelAnimationFrame(frame);
    layer.replaceChildren();
  });
  window.addEventListener('pagehide', () => dialog.close());
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey ||
        event.metaKey || event.altKey || editing()) return;
    if (event.key === 'g' || event.key === 'G') start();
  });

  let gravity;
  let firstPeak = 0;
  let armed = true;
  function onMotion(event) {
    if (!touch.matches || document.hidden || dialog.open || editing()) return;
    let a = event.acceleration;
    if (a?.x == null) {
      const raw = event.accelerationIncludingGravity;
      if (raw?.x == null) return;
      // Estimate the gravity vector when the device only supplies raw readings.
      gravity ??= { x: raw.x, y: raw.y, z: raw.z };
      a = {};
      for (const axis of ['x', 'y', 'z']) {
        a[axis] = raw[axis] - gravity[axis];
        gravity[axis] += a[axis] * 0.1;
      }
    }
    const strength = Math.hypot(a.x, a.y, a.z);
    if (strength < 10) armed = true;
    if (!armed || !Number.isFinite(strength) || strength < 19) return;
    armed = false;
    const now = performance.now();
    if (firstPeak && now - firstPeak < 70) return;
    if (firstPeak && now - firstPeak <= 500) {
      firstPeak = 0;
      start();
    } else {
      firstPeak = now;
    }
  }

  // Listen immediately on devices that already allow motion. A permission
  // method can be present even when the browser delivers readings directly.
  function listen() {
    window.removeEventListener('devicemotion', onMotion);
    if (touch.matches) window.addEventListener('devicemotion', onMotion);
  }
  listen();
  touch.addEventListener('change', listen);

  document.querySelector('.gravity-trigger').addEventListener('click', async () => {
    if (!touch.matches) return;
    start();
    if (!window.DeviceMotionEvent?.requestPermission) return;
    try {
      if (await DeviceMotionEvent.requestPermission() === 'granted') listen();
    } catch {
      // The footer trigger remains available if the browser blocks sensor access.
    }
  });
})();
