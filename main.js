'use strict';

// Show skip link when tabbing
window.addEventListener('keydown', e => {
  if (e.key === 'Tab') {
    const skip = document.querySelector('.skip');
    if (skip) skip.style.top = '8px';
  }
}, { once: true });

// Mobile menu toggle + sticky styling
(function(){
  const toggle = document.querySelector('.toggle');
  const menu = document.querySelector('.menu');
  if (!toggle || !menu) return;

  const setExpanded = (open) => {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };

  toggle.addEventListener('click', () => setExpanded(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => {
    if (e.target.matches('a')) setExpanded(false);
  });

  const onScroll = () => {
    document.querySelector('header').classList.toggle('scrolled', window.scrollY > 4);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
})();

// IntersectionObserver-driven reveal on scroll (fade in AND out) with per-section stagger
(function(){
  const groups = document.querySelectorAll('section, .grid, .card');
  groups.forEach(group => {
    const items = group.querySelectorAll('.reveal');
    items.forEach((el, i) => { el.style.transitionDelay = (Math.min(i, 8) * 60) + 'ms'; });
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const el = entry.target;
      if (entry.isIntersecting) {
        el.classList.add('is-visible');
      } else {
        el.classList.remove('is-visible'); // fade out when leaving
      }
    });
  }, { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });

  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
})();

// THEME SWITCHER: inject minimal UI + styles, apply CSS var presets, and persist
(function(){
  const themes = {
    default: { bg1: '#070b14', bg2: '#0d1220', accent: '#7aa2ff' },
    aurora:  { bg1: '#04121a', bg2: '#0b2e3f', accent: '#7ef9ff' },
    sunset:  { bg1: '#1a0a0f', bg2: '#2c1630', accent: '#ff7aa2' },
    cyber:   { bg1: '#050a12', bg2: '#0a1a2c', accent: '#00f6ff' },
    mint:    { bg1: '#0a1310', bg2: '#0f201b', accent: '#7affc2' },
    grape:   { bg1: '#0d0814', bg2: '#1b1030', accent: '#b07aff' }
  };

  function applyTheme(name) {
    const t = themes[name] || themes.default;
    const root = document.documentElement;
    root.style.setProperty('--bg1', t.bg1);
    root.style.setProperty('--bg2', t.bg2);
    root.style.setProperty('--accent', t.accent);
    localStorage.setItem('theme', name);
    document.querySelectorAll('[data-theme]').forEach(btn => btn.classList.toggle('active', btn.dataset.theme === name));
  }

  function ensureUI() {
    if (document.querySelector('.theme-switcher')) return;

    const style = document.createElement('style');
    style.textContent = `
      .theme-switcher{position:fixed;right:12px;bottom:12px;z-index:4}
      .theme-btn{width:40px;height:40px;border-radius:999px;border:1px solid rgba(122,162,255,.25);background:rgba(13,18,32,.6);color:var(--text);cursor:pointer}
      .theme-panel{position:absolute;right:0;bottom:48px;display:none;grid-auto-rows:1fr;gap:.25rem;background:rgba(7,11,20,.92);border:1px solid rgba(122,162,255,.25);border-radius:14px;padding:.4rem;box-shadow:0 10px 30px rgba(0,0,0,.35)}
      .theme-panel.open{display:grid}
      .theme-panel button{display:flex;align-items:center;gap:.5rem;background:transparent;border:0;color:var(--text);padding:.45rem .6rem;border-radius:10px;cursor:pointer;white-space:nowrap}
      .theme-panel button:hover{background:rgba(122,162,255,.12)}
      .theme-panel button.active{outline:1px solid rgba(122,162,255,.45)}
      .theme-panel .swatch{width:12px;height:12px;border-radius:999px;background:var(--sw);display:inline-block;border:1px solid rgba(255,255,255,.35)}
    `;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.className = 'theme-switcher';
    wrap.innerHTML = `
      <button class="theme-btn" aria-expanded="false" title="Theme">+</button>
      <div class="theme-panel" role="menu" aria-label="Theme presets">
        <button data-theme="default" role="menuitem" class="active"><span class="swatch" style="--sw:#7aa2ff"></span>Default</button>
        <button data-theme="aurora" role="menuitem"><span class="swatch" style="--sw:#7ef9ff"></span>Aurora</button>
        <button data-theme="sunset" role="menuitem"><span class="swatch" style="--sw:#ff7aa2"></span>Sunset</button>
        <button data-theme="cyber" role="menuitem"><span class="swatch" style="--sw:#00f6ff"></span>Cyber</button>
        <button data-theme="mint" role="menuitem"><span class="swatch" style="--sw:#7affc2"></span>Mint</button>
        <button data-theme="grape" role="menuitem"><span class="swatch" style="--sw:#b07aff"></span>Grape</button>
      </div>`;
    document.body.appendChild(wrap);

    const btn = wrap.querySelector('.theme-btn');
    const panel = wrap.querySelector('.theme-panel');
    btn.addEventListener('click', () => {
      const open = panel.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    panel.addEventListener('click', (e) => {
      const t = e.target.closest('[data-theme]');
      if (!t) return;
      applyTheme(t.dataset.theme);
      panel.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    });
    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target)) { panel.classList.remove('open'); btn.setAttribute('aria-expanded','false'); }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    ensureUI();
    applyTheme(localStorage.getItem('theme') || 'default');
  });
})();

// Starfield animation — mouse reactive constellations + multi shooting stars + sparkles
(function(){
  const canvas = document.getElementById('stars');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const config = {
    baseStarDensity: 0.00012, // stars per pixel
    maxLineDist: 140,         // px (at DPR=1)
    influenceRadius: 160,     // px (at DPR=1)
    force: 0.04,              // mouse push/pull strength
    connectToMouse: true,     // draw lines to mouse when close
    parallax: 0.02,           // slight drift based on cursor
    starSize: [0.6, 1.8],     // min..max radius (px) at DPR=1
    twinkleSpeed: [0.002, 0.01], // alpha oscillation speed
    velocity: [-0.04, 0.04],  // vx, vy range (slow drift)
    repel: true               // true: push stars away; false: attract
  };

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    config.parallax = 0;
    config.connectToMouse = false;
    config.twinkleSpeed = [0, 0];
    config.velocity = [0, 0];
  }

  const DPR = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  let W = 0, H = 0; // canvas size in CSS px * DPR

  let stars = [];
  const mouse = { x: null, y: null, active: false };
  const NEIGH = [-1, 0, 1];

  // Shooting stars & particles
  let shootingStars = [];
  let particles = [];
  let nextShootAt = performance.now() + 4000;

  // Linter-friendly animId declared before tick
  let animId = null;

  const rand = (min, max) => Math.random() * (max - min) + min;
  const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;

  function resize() {
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    W = Math.floor(cssW * DPR);
    H = Math.floor(cssH * DPR);
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    setStarCount();
  }

  function setStarCount(explicitCount) {
    const desired = explicitCount ?? Math.round((window.innerWidth * window.innerHeight) * config.baseStarDensity);
    const count = Math.max(50, desired);
    while (stars.length < count) stars.push(makeStar());
    while (stars.length > count) stars.pop();
    const starInputEl = document.getElementById('starCountInput');
    if (starInputEl) starInputEl.value = count;
  }

  function makeStar() {
    const depth = Math.random(); // 0..1: Nearer stars are brighter/bigger
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      vx: rand(config.velocity[0], config.velocity[1]) * DPR,
      vy: rand(config.velocity[0], config.velocity[1]) * DPR,
      r: rand(config.starSize[0], config.starSize[1]) * DPR * (0.5 + depth),
      baseAlpha: 0.3 + 0.7 * depth,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: rand(config.twinkleSpeed[0], config.twinkleSpeed[1]),
      depth
    };
  }

  function updateStar(s) {
    s.x += s.vx;
    s.y += s.vy;
    if (s.x < -50) s.x = W + 50; else if (s.x > W + 50) s.x = -50;
    if (s.y < -50) s.y = H + 50; else if (s.y > H + 50) s.y = -50;
    s.twinklePhase += s.twinkleSpeed;

    if (mouse.active && !prefersReduced) {
      const dx = s.x - mouse.x * DPR;
      const dy = s.y - mouse.y * DPR;
      const dist = Math.hypot(dx, dy);
      const rad = config.influenceRadius * DPR;
      if (dist < rad) {
        const f = (1 - dist / rad) * config.force; // falloff
        const dir = config.repel ? 1 : -1;
        s.vx += (dx / (dist || 1)) * f * dir;
        s.vy += (dy / (dist || 1)) * f * dir;
      }
      const px = (mouse.x - (W / DPR) / 2) * config.parallax * s.depth;
      const py = (mouse.y - (H / DPR) / 2) * config.parallax * s.depth;
      s.x += px * DPR * 0.02;
      s.y += py * DPR * 0.02;
    }
  }

  function buildGrid(cols, rows) {
    const grid = new Array(cols * rows);
    for (let gi = 0; gi < grid.length; gi++) grid[gi] = [];
    return grid;
  }

  // Shooting star helpers
  function spawnShootingStar(rare=false) {
    if (prefersReduced) return;
    const diag = Math.random() < 0.5 ? 1 : -1; // 1 => TL->BR, -1 => BR->TL
    const angle = diag === 1 ? Math.PI/4 + rand(-0.18, 0.18) : Math.PI/4 + Math.PI + rand(-0.18, 0.18);
    const speed = (rare ? rand(20, 28) : rand(12, 18)) * DPR;
    const margin = 140 * DPR;
    const trail = (rare ? rand(180, 260) : rand(80, 140)) * DPR;

    let x, y;
    if (diag === 1) {
      x = -margin;
      y = rare ? rand(H*0.25, H*0.6) : rand(-margin, H*0.7);
    } else {
      x = W + margin;
      y = rare ? rand(H*0.4, H*0.75) : rand(H*0.3, H + margin);
    }

    shootingStars.push({
      rare,
      active: true,
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      trail,
      alpha: 1,
      life: 0,
      maxLife: Math.ceil((Math.hypot(W, H) + margin * 2) / speed)
    });
  }

  function sparkBurst(x, y, count, rare=false) {
    const n = Math.floor(count);
    for (let pi = 0; pi < n; pi++) {
      const a = rand(0, Math.PI * 2);
      const sp = (rare ? rand(2.2, 4.2) : rand(1.4, 2.6)) * DPR;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        maxLife: rare ? rand(28, 44) : rand(18, 32),
        size: rare ? rand(1.6, 2.4) * DPR : rand(1.0, 1.8) * DPR,
        alpha: 1,
        hue: rare ? 210 : 220 // bluish-white
      });
    }
  }

  function updateAndDrawShootingStars() {
    for (let si = shootingStars.length - 1; si >= 0; si--) {
      const s = shootingStars[si];
      if (!s.active) { shootingStars.splice(si,1); continue; }

      s.x += s.vx; s.y += s.vy; s.life++;

      const fadeStart = s.maxLife * 0.8;
      if (s.life > fadeStart) s.alpha = clamp(1 - (s.life - fadeStart) / (s.maxLife - fadeStart), 0, 1);

      const hx = s.x, hy = s.y;
      const dlen = Math.hypot(s.vx, s.vy) || 1;
      const tx = hx - (s.vx / dlen) * s.trail;
      const ty = hy - (s.vy / dlen) * s.trail;

      // Trail
      const grad = ctx.createLinearGradient(tx, ty, hx, hy);
      grad.addColorStop(0, 'rgba(232,239,255,0)');
      grad.addColorStop(1, `rgba(232,239,255,${(s.rare?1:0.85) * s.alpha})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max((s.rare?1.8:1.2) * DPR, 1);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Head glow
      const headR = (s.rare ? 3.2 : 2.2) * DPR;
      const g2 = ctx.createRadialGradient(hx, hy, 0, hx, hy, headR * 3);
      g2.addColorStop(0, `rgba(255,255,255,${0.95 * s.alpha})`);
      g2.addColorStop(1, 'rgba(122,162,255,0)');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(hx, hy, headR * 3, 0, Math.PI * 2);
      ctx.fill();

      // Offscreen or expired => explode into sparkles
      const off = 160 * DPR;
      if (hx < -off || hy < -off || hx > W + off || hy > H + off || s.life > s.maxLife) {
        s.active = false;
        sparkBurst(hx, hy, s.rare ? rand(42, 64) : rand(18, 28), s.rare);
      }
    }
  }

  function updateAndDrawParticles() {
    ctx.save();
    for (let pi = particles.length - 1; pi >= 0; pi--) {
      const p = particles[pi];
      p.life++;
      const t = p.life / p.maxLife;
      if (t >= 1) { particles.splice(pi,1); continue; }
      // simple fade + slight gravity
      p.vy += 0.02 * DPR;
      p.x += p.vx; p.y += p.vy;
      p.alpha = 1 - t;
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = `rgba(232,239,255,${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }

  function maybeSpawn() {
    if (prefersReduced) return;
    const now = performance.now();
    if (now < nextShootAt) return;

    // schedule next
    nextShootAt = now + rand(4000, 9000);

    // spawn 1–2 regular
    const count = Math.random() < 0.2 ? 2 : 1;
    for (let c = 0; c < count; c++) spawnShootingStar(false);

    // rare meteor ~4% chance each cycle
    if (Math.random() < 0.04) spawnShootingStar(true);
  }

  function tick() {
    animId = requestAnimationFrame(tick);
    ctx.clearRect(0, 0, W, H);

    // Prepare spatial grid
    const cellSize = (config.maxLineDist * DPR);
    const cols = Math.max(1, Math.ceil(W / cellSize));
    const rows = Math.max(1, Math.ceil(H / cellSize));
    const grid = buildGrid(cols, rows);

    // Update + draw stars, then bin into grid
    for (let k = 0; k < stars.length; k++) {
      const s = stars[k];
      updateStar(s);

      const alpha = s.baseAlpha * (0.75 + 0.25 * Math.sin(s.twinklePhase));
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = '#e8efff';
      ctx.fill();

      const c = Math.floor(s.x / cellSize);
      const r = Math.floor(s.y / cellSize);
      if (c >= 0 && r >= 0 && c < cols && r < rows) grid[r * cols + c].push(k);
    }

    // Draw connections
    ctx.lineWidth = Math.max(1, 0.75 * DPR);
    ctx.strokeStyle = 'rgba(122,162,255,0.35)';
    ctx.globalAlpha = 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const aIdxs = grid[idx];
        for (let di = 0; di < NEIGH.length; di++) {
          for (let dj = 0; dj < NEIGH.length; dj++) {
            const nr = r + NEIGH[di], nc = c + NEIGH[dj];
            if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
            const bIdxs = grid[nr * cols + nc];
            for (let ai = 0; ai < aIdxs.length; ai++) {
              const ia = aIdxs[ai];
              for (let bi = 0; bi < bIdxs.length; bi++) {
                const jb = bIdxs[bi];
                if (ia >= jb) continue; // avoid dup + self
                const si = stars[ia], sj = stars[jb];
                const dx = si.x - sj.x, dy = si.y - sj.y;
                const d2 = dx*dx + dy*dy;
                const maxD = config.maxLineDist * DPR;
                if (d2 < maxD * maxD) {
                  const dist = Math.sqrt(d2);
                  const opacity = 0.45 * (1 - dist / maxD) * (si.depth + sj.depth) / 2;
                  ctx.globalAlpha = opacity;
                  ctx.beginPath();
                  ctx.moveTo(si.x, si.y);
                  ctx.lineTo(sj.x, sj.y);
                  ctx.stroke();
                }
              }
            }
          }
        }
      }
    }

    // Optional: lines to mouse
    if (mouse.active && config.connectToMouse && !prefersReduced) {
      const mx = mouse.x * DPR, my = mouse.y * DPR;
      const maxD = config.maxLineDist * 1.2 * DPR;
      for (const s of stars) {
        const dx = s.x - mx, dy = s.y - my;
        const d2 = dx*dx + dy*dy;
        if (d2 < maxD*maxD) {
          const dist = Math.sqrt(d2);
          ctx.globalAlpha = 0.5 * (1 - dist / maxD);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(mx, my);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // Shooting stars + particles
    maybeSpawn();
    updateAndDrawShootingStars();
    updateAndDrawParticles();
  }

  // Mouse / touch handlers
  function onMove(e) {
    if (e.touches && e.touches.length) {
      mouse.x = e.touches[0].clientX;
      mouse.y = e.touches[0].clientY;
      mouse.active = true;
    } else {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    }
  }
  function onLeave() { mouse.active = false; }

  window.addEventListener('mousemove', onMove, { passive: true });
  window.addEventListener('touchstart', onMove, { passive: true });
  window.addEventListener('touchmove', onMove, { passive: true });
  window.addEventListener('mouseleave', onLeave);
  window.addEventListener('touchend', onLeave);

  // Settings chip
  const starInput = document.getElementById('starCountInput');
  const lineInput = document.getElementById('lineDistInput');
  if (starInput) starInput.addEventListener('change', () => setStarCount(parseInt(starInput.value || '0', 10)));
  if (lineInput) lineInput.addEventListener('change', () => {
    const v = parseInt(lineInput.value || '0', 10);
    config.maxLineDist = clamp(isNaN(v) ? config.maxLineDist : v, 20, 400);
  });

  function syncUI() {
    if (starInput) starInput.value = stars.length;
    if (lineInput) lineInput.value = config.maxLineDist;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (animId !== null) { cancelAnimationFrame(animId); animId = null; }
    } else if (animId === null) {
      animId = requestAnimationFrame(tick);
    }
  });

  // Init
  resize();
  syncUI();
  window.addEventListener('resize', resize);
  animId = requestAnimationFrame(tick);
})();

// Simple slide-ins
(function () {
  const el = document.querySelector('.slide');
  if (!el) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      el.classList.toggle('is-visible', entry.isIntersecting);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -10% 0px' });

  io.observe(el);
})();
(function () {
  const el = document.querySelector('.slide2');
  if (!el) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      el.classList.toggle('is-visible', entry.isIntersecting);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -10% 0px' });

  io.observe(el);
})();
(function () {
  const el = document.querySelector('.slide3');
  if (!el) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      el.classList.toggle('is-visible', entry.isIntersecting);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -10% 0px' });

  io.observe(el);
})();

/* ===========================
   TYPEWRITERS + MATRIX SCRAMBLE (3s delay)
   =========================== */

(function () {
  const SYMBOLS = `ABCDEFGHIJKLMNOPQRSTUVWXYZ`;
    const DURATION_MS = 300;
  const MIN_INTERVAL = 2000;
  const MAX_INTERVAL = 5000;

  function textBefore(parent, stopNode) {
    let s = '';
    for (const n of parent.childNodes) {
      if (n === stopNode) break;
      s += n.textContent || '';
    }
    return s;
  }
  function textAfter(parent, stopNode) {
    let s = '';
    let seen = false;
    for (const n of parent.childNodes) {
      if (!seen) {
        if (n === stopNode) seen = true;
        continue;
      }
      s += n.textContent || '';
    }
    return s;
  }

  // Freeze current width so neighbors don't shift during scramble
  function freezeInlineWidth(el) {
    const rect = el.getBoundingClientRect();
    el.style.display = 'inline-block';
    el.style.width = Math.ceil(rect.width) + 'px';
    el.style.whiteSpace = 'nowrap';
    el.style.overflow = 'hidden';
    // if you nudged earlier: el.style.verticalAlign = '-0.12em';
  }

  function startMatrixJumble(matrix, originalSpanText) {
    const randomSymbol = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];

    function jumbleOnce() {
      const t0 = performance.now();
      function frame(now) {
        if (now - t0 < DURATION_MS) {
          matrix.textContent = originalSpanText.replace(/./g, ch => ch === ' ' ? ' ' : randomSymbol());
          requestAnimationFrame(frame);
        } else {
          matrix.textContent = originalSpanText;
        }
      }
      requestAnimationFrame(frame);
    }

    function loop() {
      const delay = Math.floor(MIN_INTERVAL + Math.random() * (MAX_INTERVAL - MIN_INTERVAL));
      setTimeout(() => { jumbleOnce(); loop(); }, delay);
    }

    jumbleOnce();
    loop();
  }

  function setupTypewriter(container, { speedPrefix = 100, speedSuffix = 25, startDelay = 0, scrambleDelay = 3000 } = {}) {
    if (!container) return;

    const span = container.querySelector('.matrix');

    // No .matrix => simple typewriter (no cursor)
    if (!span) {
      const text = container.textContent;
      container.textContent = '';
      let i = 0;
      setTimeout(() => {
        const id = setInterval(() => {
          container.textContent = text.slice(0, ++i);
          if (i >= text.length) clearInterval(id);
        }, speedPrefix);
      }, startDelay);
      return;
    }

    // With .matrix: type prefix, insert span (freeze width), then type suffix
    const originalSpanText = span.textContent;
    const prefix = textBefore(container, span);
    const suffix = textAfter(container, span);

    container.textContent = ''; // NOTE: no border-right added; no blinking

    const prefixNode = document.createTextNode('');
    const suffixNode = document.createTextNode('');
    container.appendChild(prefixNode);

    let i = 0;
    setTimeout(() => {
      const id1 = setInterval(() => {
        prefixNode.nodeValue = prefix.slice(0, ++i);
        if (i >= prefix.length) {
          clearInterval(id1);

          // Insert the span and freeze its width before scrambling
          container.appendChild(span);
          freezeInlineWidth(span);

          // Kick off scramble after 3s
          setTimeout(() => startMatrixJumble(span, originalSpanText), scrambleDelay);

          // Type the suffix after the span
          container.appendChild(suffixNode);
          let j = 0;
          const id2 = setInterval(() => {
            suffixNode.nodeValue = suffix.slice(0, ++j);
            if (j >= suffix.length) clearInterval(id2);
          }, speedSuffix);
        }
      }, speedPrefix);
    }, startDelay);
  }

  // Hook up both containers if present
  setupTypewriter(document.querySelector('.typewriter-auto'),  { speedPrefix: 100, speedSuffix: 25, startDelay: 0,    scrambleDelay: 3000 });
  setupTypewriter(document.querySelector('.typewriter-auto2'), { speedPrefix: 100, speedSuffix: 25, startDelay: 2000, scrambleDelay: 3000 });
})();