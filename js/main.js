/* Dayeon Choi — portfolio interactions (no dependencies)
   Pages are plain HTML. When JS runs, internal links are loaded in place so pages can slide
   (side push between main pages, push up into a case study) and the head can glide between pages. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const isMobile = () => matchMedia('(max-width: 760px)').matches;

  /* ---------- Pixel dust: a faint scatter of tiny grid-aligned squares follows the cursor (lagging behind it) ---------- */
  (() => {
    const cv = $('.bg-pixels'); if (!cv || reduceMotion) return;
    const fl = $('.bg-fluid'), fx = fl.getContext('2d'), blobs = [], FS = .5;      // fluid layer, drawn at half resolution
    const card = $('.card'), cx = cv.getContext('2d'), CELL = 6, DOT = 3, LIFE = 480, SPREAD = 175, FOLLOW = .07;
    const cells = new Map(), pulses = []; let raf = 0, dpr = 1, prev = 0, target = null, em = null, lastMove = 0;
    const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = card.clientWidth * dpr; cv.height = card.clientHeight * dpr; fl.width = card.clientWidth * FS; fl.height = card.clientHeight * FS; };
    fit(); addEventListener('resize', fit);
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;   // cheap bell curve, -1..1
    const frame = t => {
      const dt = Math.min(64, t - (prev || t)); prev = t;
      if (target && em) {                                   // the emitter eases toward the cursor, so the dust trails behind it
        const nx = em.x + (target.x - em.x) * FOLLOW, ny = em.y + (target.y - em.y) * FOLLOW, d = Math.hypot(nx - em.x, ny - em.y);
        // fluid: soft blobs shed along the trail keep drifting with the motion, swell and fade like stirred liquid
        if (d > 2 && t - lastMove < 90) blobs.push({ x: nx, y: ny, vx: (nx - em.x) * .9, vy: (ny - em.y) * .9, r: 90 + Math.min(80, d * 3.4), l: 1 });
        em = { x: nx, y: ny };
        const n = Math.min(120, Math.round(d * 5));
        for (let i = 0; i < n; i++) {
          const sp = SPREAD * (Math.random() < .55 ? .38 : 1);            // dense core near the cursor, sparse outskirts
          const gx = Math.round((em.x + gauss() * sp) / CELL), gy = Math.round((em.y + gauss() * sp) / CELL), key = gx * 4096 + gy;
          const c = cells.get(key); if (c) c.l = Math.min(1, c.l + .3); else cells.set(key, { x: gx, y: gy, l: .45 + Math.random() * .55 });
        }
      }
      cx.clearRect(0, 0, cv.width, cv.height); cx.fillStyle = 'rgb(16,54,99)';
      for (const [k, c] of cells) {
        c.l -= dt / LIFE; if (c.l <= 0) { cells.delete(k); continue; }
        cx.globalAlpha = c.l * .18 * (.72 + .28 * Math.sin(t * .011 + c.x * .9 + c.y * 1.3));   // dots gently pulse, out of step with each other
        cx.fillRect(c.x * CELL * dpr, c.y * CELL * dpr, DOT * dpr, DOT * dpr);
      }
      fx.clearRect(0, 0, fl.width, fl.height); fx.globalCompositeOperation = 'source-over';   // overlaps don't pile up into white
      for (let i = blobs.length - 1; i >= 0; i--) {
        const o = blobs[i], k = dt / 16.7;
        o.x += o.vx * k; o.y += o.vy * k; o.vx *= Math.pow(.93, k); o.vy *= Math.pow(.93, k); o.r += 2 * k; o.l -= dt / 1000;
        if (o.l <= 0) { blobs.splice(i, 1); continue; }
        const sp = Math.hypot(o.vx, o.vy), ang = Math.atan2(o.vy, o.vx), str = 1 + Math.min(1.6, sp * .12);   // stretched along its motion
        fx.save(); fx.translate(o.x * FS, o.y * FS); fx.rotate(ang); fx.scale(str, 1 / Math.sqrt(str));
        const pr = o.r * (1 + .07 * Math.sin(t * .009 + o.x * .02));                              // the glow breathes a little
        const g = fx.createRadialGradient(0, 0, 0, 0, 0, pr * FS);
        g.addColorStop(0, `rgba(236,243,253,${(o.l * o.l * .2).toFixed(3)})`); g.addColorStop(.6, `rgba(222,233,250,${(o.l * o.l * .095).toFixed(3)})`); g.addColorStop(1, 'rgba(222,233,250,0)');
        fx.fillStyle = g; fx.beginPath(); fx.arc(0, 0, pr * FS, 0, Math.PI * 2); fx.fill(); fx.restore();
      }
      // click pulse: one soft ring of grid dots spreads from the click and fades
      cx.fillStyle = 'rgb(16,54,99)';
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i], q = (t - p.t0) / 700; if (q >= 1) { pulses.splice(i, 1); continue; }
        const r = 6 + (1 - Math.pow(1 - q, 3)) * 90, steps = Math.max(10, Math.round(2 * Math.PI * r / CELL)), seen = new Set();
        cx.globalAlpha = (1 - q) * .22;
        for (let k = 0; k < steps; k++) {
          const a = k / steps * Math.PI * 2, v = Math.sin(k * 12.9898 + p.seed) * 43758.5453; if (v - Math.floor(v) < .25) continue;
          const gx = Math.round((p.x + Math.cos(a) * r) / CELL), gy = Math.round((p.y + Math.sin(a) * r) / CELL), key = gx * 4096 + gy;
          if (seen.has(key)) continue; seen.add(key);
          cx.fillRect(gx * CELL * dpr, gy * CELL * dpr, DOT * dpr, DOT * dpr);
        }
      }
      const moving = target && em && Math.hypot(target.x - em.x, target.y - em.y) > .5;
      raf = cells.size || blobs.length || pulses.length || moving ? requestAnimationFrame(frame) : (prev = 0);
    };
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = card.getBoundingClientRect();
      target = { x: e.clientX - r.left, y: e.clientY - r.top }; if (!em) em = { ...target }; lastMove = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { target = em = null; });
    addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.button || e.target.closest('.face')) return;     // the head has its own click effect
      const r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = performance.now();
      pulses.push({ x, y, t0: t, seed: Math.random() * 99 });
      blobs.push({ x, y, vx: 0, vy: 0, r: 60, l: .8 });                                // a small swell in the fluid layer
      for (let i = 0; i < 40; i++) {                                                      // and a puff of dust around it
        const sp = 40 * (Math.random() < .6 ? .5 : 1), gx = Math.round((x + gauss() * sp) / CELL), gy = Math.round((y + gauss() * sp) / CELL);
        cells.set(gx * 4096 + gy, { x: gx, y: gy, l: .5 + Math.random() * .5 });
      }
      if (!raf) raf = requestAnimationFrame(frame);
    });
  })();

  /* ---------- page model ---------- */
  const isProject = url => /\/works\/[^/]+\.html$/.test(new URL(url, location.href).pathname);
  const pageKey = url => { const p = new URL(url, location.href).pathname; return isProject(p) ? 'project' : (p.split('/').pop().replace('.html', '') || 'index'); };
  const RANK = { index: 1, about: 2, works: 3, project: 3.5, contact: 4 };
  const HEAD = { index: '.hero .face', about: '.about-face', contact: '.thread__head img' };
  const transitionType = (from, to) => {
    const a = pageKey(from), b = pageKey(to);
    if (b === 'project') return 'up';
    if (a === 'project' && b === 'project') return 'up';
    if (a === b) return null;
    return (RANK[b] ?? 0) > (RANK[a] ?? 0) ? 'left' : 'right';
  };

  /* ---------- Smooth scrolling: Lenis (darkroomengineering/lenis, js/lenis.min.js) ----------
     Lenis drives the page's scroller. `to()` does eased programmatic scrolls (snaps, tabs, Scroll button). */
  const easeIO = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  function smoothScroll(el, signal) {
    const lenis = new Lenis({
      wrapper: el, content: el, lerp: .1, autoRaf: true,
      prevent: n => n.classList?.contains('thread__body'),        // the chat scrolls on its own
    });
    let tween = false;
    signal.addEventListener('abort', () => lenis.destroy());
    return {
      to(y, dur = 700, easing = easeIO, done) { tween = true; lenis.scrollTo(y, { duration: dur / 1000, easing, force: true, onComplete: () => { lenis.scrollTo(y, { immediate: true, force: true }); tween = false; done?.(); } }); },   // re-sync so no queued wheel input carries on
      get tweening() { return tween; },
    };
  }

  /* ==========================================================================
     Per-page behaviour. Everything registered here is torn down when the page is swapped out.
     ========================================================================== */
  function initPage(scroller) {
    const ac = new AbortController(), sig = { signal: ac.signal };
    const on = (t, ev, fn, o = {}) => t.addEventListener(ev, fn, { ...o, ...sig });
    const onAbort = fn => ac.signal.addEventListener('abort', fn);
    const q = s => $(s, scroller), qa = s => $$(s, scroller);

    const smooth = reduceMotion || !window.Lenis ? { to: (y, d, e, done) => { scroller.scrollTo({ top: y }); done?.(); }, tweening: false } : smoothScroll(scroller, ac.signal);

    /* head lean: a very slight rotation and drift toward wherever the cursor is on the page (CSS eases it) */
    if (!reduceMotion) {
      const tilts = qa('.face .face__tilt');
      on(window, 'pointermove', e => {
        if (e.pointerType === 'touch') return;
        tilts.forEach(t => {
          const r = t.getBoundingClientRect(), x = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2), -1, 1);
          const y = clamp((e.clientY - (r.top + r.height / 2)) / (innerHeight / 2), -1, 1);
          t.style.rotate = `${(x * 3).toFixed(2)}deg`;
          t.style.translate = `${(x * 9).toFixed(1)}px ${(y * 6).toFixed(1)}px`;   // and drifts a few px toward the cursor
        });
      });
      on(document.documentElement, 'pointerleave', () => tilts.forEach(t => { t.style.rotate = ''; t.style.translate = ''; }));
    }

    /* click or drag on the head: small ragged patches pixelate under the pointer and settle back,
       with pixel-bits flying out (all drawn from a snapshot of the face's current layers onto one canvas) */
    qa('.face').forEach(f => {
      const tilt = $('.face__tilt', f); if (!tilt || reduceMotion) return;
      const STEPS = [2, 2.5, 3, 4, 5.5, 4, 3, 2.5, 2], FRAME = 55;       // (3 and 4 are reused by the click pulse)       // block size in CSS px, out then back
      let S = null, down = false, last = null;
      const start = () => {
        const base = $('img', tilt), br = base.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
        const W = Math.round(br.width * dpr), H = Math.round(br.height * dpr);
        const snap = document.createElement('canvas'); snap.width = W; snap.height = H;
        const sx = snap.getContext('2d');
        $$('img', tilt).forEach(im => {
          const o = +getComputedStyle(im).opacity; if (!o || !im.complete) return;
          const r = im.getBoundingClientRect(); sx.globalAlpha = o;
          sx.drawImage(im, (r.left - br.left) * dpr, (r.top - br.top) * dpr, r.width * dpr, r.height * dpr);
        });
        const cv = document.createElement('canvas'); cv.className = 'face__pixel'; cv.width = W; cv.height = H; tilt.append(cv);
        const lo = {};                                                       // one low-res copy per block size
        STEPS.forEach(b => { if (lo[b]) return; const w = Math.max(1, Math.round(br.width / b)), h = Math.max(1, Math.round(br.height / b));
          const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(snap, 0, 0, w, h); lo[b] = c; });
        S = { br, dpr, W, H, cv, cx: cv.getContext('2d'), lo, px: sx.getImageData(0, 0, W, H).data, patches: [], raf: 0 };
      };
      const burst = (ox, oy, n, spread) => {
        const { px, W, H, dpr } = S;
        for (let i = 0; i < n; i++) {
          let x, y, k = 0;
          do { x = clamp((ox + (Math.random() - .5) * spread) * dpr | 0, 0, W - 1); y = clamp((oy + (Math.random() - .5) * spread) * dpr | 0, 0, H - 1); k++; }
          while (px[(y * W + x) * 4 + 3] < 200 && k < 40);
          const i4 = (y * W + x) * 4, size = 3 + Math.random() * 4, ang = Math.random() * Math.PI * 2, dist = 35 + Math.random() * 55;
          const p = document.createElement('i'); p.className = 'face__bit';
          Object.assign(p.style, { left: `${ox - size / 2}px`, top: `${oy - size / 2}px`, width: `${size}px`, height: `${size}px`, background: `rgb(${px[i4]},${px[i4 + 1]},${px[i4 + 2]})` });
          tilt.append(p);
          p.animate([{ opacity: 0, transform: 'translate(0,0) scale(1)' }, { opacity: .95, offset: .1 },
                     { opacity: 0, transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist + 8}px) scale(.4)` }],
                    { duration: 600 + Math.random() * 350, delay: Math.random() * 90, easing: 'cubic-bezier(.15,.75,.3,1)', fill: 'both' })
            .finished.then(() => p.remove(), () => p.remove());
        }
      };
      // click: a pixel pulse — two ragged rings of blocks ripple out from the click and fade
      const PULSE = 760;
      const pulse = (p, t) => {
        const { cx, W, H, dpr, br, lo } = S, el = (t - p.t0) / PULSE;
        [0, .22].forEach((lag, ri) => {
          const q = clamp((el - lag) / (1 - lag), 0, 1); if (q <= 0 || q >= 1) return;
          const e = 1 - Math.pow(1 - q, 3), r = 4 + e * (ri ? 46 : 62), band = (ri ? 7 : 10) * (1 - q * .6);
          const b = ri ? 3 : 4, c = lo[b] || lo[3], w = c.width, h = c.height, bw = br.width / w, bh = br.height / h;
          cx.save(); cx.globalAlpha = 1 - q * q; cx.beginPath();
          for (let gy = Math.max(0, Math.floor((p.y - r - band * 2) / bh)); gy * bh < p.y + r + band * 2 && gy < h; gy++)
            for (let gx = Math.max(0, Math.floor((p.x - r - band * 2) / bw)); gx * bw < p.x + r + band * 2 && gx < w; gx++) {
              const v = Math.sin(gx * 12.9898 + gy * 78.233 + p.seed + ri * 31) * 43758.5453, n = v - Math.floor(v);
              const d = Math.hypot((gx + .5) * bw - p.x, (gy + .5) * bh - p.y);
              if (Math.abs(d - r) < band * (.35 + n * 1.1)) cx.rect(gx * bw * dpr, gy * bh * dpr, bw * dpr + 1, bh * dpr + 1);
            }
          cx.clip(); cx.drawImage(c, 0, 0, W, H); cx.restore();
        });
      };
      const draw = t => {
        const { cx, W, H, dpr, br, lo } = S;
        cx.clearRect(0, 0, W, H); cx.imageSmoothingEnabled = false;
        S.patches = S.patches.filter(p => (t - p.t0) < (p.pulse ? PULSE : STEPS.length * FRAME));
        S.patches.forEach(p => {
          if (p.pulse) return pulse(p, t);
          const b = STEPS[clamp((t - p.t0) / FRAME | 0, 0, STEPS.length - 1)], c = lo[b], w = c.width, h = c.height;
          const R = 12 + b * 2.6, bw = br.width / w, bh = br.height / h;
          // ragged edge: each block near the rim is in or out by its own random threshold
          cx.save(); cx.beginPath();
          for (let gy = Math.max(0, Math.floor((p.y - R * 1.5) / bh)); gy * bh < p.y + R * 1.5 && gy < h; gy++)
            for (let gx = Math.max(0, Math.floor((p.x - R * 1.5) / bw)); gx * bw < p.x + R * 1.5 && gx < w; gx++) {
              const v = Math.sin(gx * 12.9898 + gy * 78.233 + p.seed + b) * 43758.5453, n = v - Math.floor(v);
              if (Math.hypot((gx + .5) * bw - p.x, (gy + .5) * bh - p.y) < R * (.55 + n * .95)) cx.rect(gx * bw * dpr, gy * bh * dpr, bw * dpr + 1, bh * dpr + 1);
            }
          cx.clip(); cx.drawImage(c, 0, 0, W, H); cx.restore();
        });
        if (S.patches.length || down) S.raf = requestAnimationFrame(draw);
        else { S.cv.remove(); S = null; }
      };
      const add = (e, n, spread, isPulse) => {
        const x = e.clientX - S.br.left, y = e.clientY - S.br.top;
        S.patches.push({ x, y, t0: performance.now(), seed: Math.random() * 1000, pulse: !!isPulse }); burst(x, y, n, spread); last = { x: e.clientX, y: e.clientY };
        if (!S.raf) S.raf = requestAnimationFrame(draw);
      };
      on(f, 'dragstart', e => e.preventDefault());
      on(f, 'pointerdown', e => {
        if (e.button) return;
        if (!S) start();
        down = e.pointerType !== 'touch';                                  // touch: a tap only, so the page still scrolls
        if (down) f.setPointerCapture(e.pointerId);
        add(e, 14, 40, true);
      });
      on(f, 'pointermove', e => {
        if (!down || !S || Math.hypot(e.clientX - last.x, e.clientY - last.y) < 9) return;
        add(e, 3, 24);                                                     // dragging paints a trail of patches
      });
      const up = () => { down = false; };
      on(f, 'pointerup', up); on(f, 'pointercancel', up);
    });

    /* compact nav: if the nav (and the pills beside it) can't fit across the top bar, fold the links into a menu */
    {
      const bar = $('.topbar', scroller), nav = bar && $('.nav', bar), btn = nav && $('.nav__burger', nav);
      if (btn) {
        const fit = () => {
          bar.classList.remove('is-compact');
          const cs = getComputedStyle(bar), inner = bar.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
          const acts = $('.actions', bar), aw = acts && getComputedStyle(acts).display !== 'none' ? acts.offsetWidth + 12 : 0;
          const over = nav.scrollWidth + aw > inner - 20;                  // keep a little breathing room before folding
          bar.classList.toggle('is-compact', over);
          if (!over) setOpen(false);
        };
        const setOpen = v => { nav.classList.toggle('is-open', v); btn.setAttribute('aria-expanded', v); };
        on(btn, 'click', e => { e.stopPropagation(); setOpen(!nav.classList.contains('is-open')); });
        on(document, 'click', e => { if (!nav.contains(e.target)) setOpen(false); });
        on(document, 'keydown', e => { if (e.key === 'Escape') setOpen(false); });
        on(window, 'resize', fit); fit();
        document.fonts?.ready.then(() => { if (!ac.signal.aborted) fit(); });
      }
    }

    /* footer rows (status pills, links): stack vertically when they can't fit across the footer */
    {
      const rows = qa('.footer__status, .footer__links');
      const fitRows = () => rows.forEach(r => {
        r.classList.remove('is-stacked');
        const p = r.parentElement, cs = getComputedStyle(p), room = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        r.classList.toggle("is-stacked", r.scrollWidth > room - 40);   // keep some breathing room at the sides
      });
      if (rows.length) { on(window, 'resize', fitRows); fitRows(); document.fonts?.ready.then(() => { if (!ac.signal.aborted) fitRows(); }); }
    }

    /* glass nav on scroll */
    const bar = q('.topbar');
    const glass = () => bar.classList.toggle('is-glass', scroller.scrollTop > 8);
    on(scroller, 'scroll', glass, { passive: true }); glass();

    /* live clock (Auckland time) */
    const clock = q('[data-clock]');
    if (clock) {
      const fmt = () => {
        const p = Object.fromEntries(new Intl.DateTimeFormat('en-NZ', { timeZone: 'Pacific/Auckland', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
          .formatToParts(new Date()).map(x => [x.type, x.value]));
        clock.textContent = `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute}`;
      };
      fmt(); const id = setInterval(fmt, 15000); onAbort(() => clearInterval(id));
    }

    /* Finder-style files: click selects, double-click (2nd tap / Enter) opens */
    const files = qa('.file');
    const clearSel = () => files.forEach(f => f.classList.remove('is-selected'));
    const open = f => { if (f.target === '_blank') { window.open(f.href, '_blank', 'noopener'); clearSel(); } else go(f.href); };
    let lastPointer = 'mouse';
    files.forEach(f => {
      on(f, 'pointerdown', e => { lastPointer = e.pointerType; });
      // Home icons can be dragged around the desktop like Finder files (a drag selects but doesn't open)
      if (f.closest('.logos')) {
        let st = null;
        on(f, 'dragstart', e => e.preventDefault());
        on(f, 'pointerdown', e => {
          if (e.button !== 0) return;
          const mob = isMobile(), cs = getComputedStyle(f);
          st = { id: e.pointerId, sx: e.clientX, sy: e.clientY, mob, kx: mob ? '--mx' : '--x', ky: mob ? '--my' : '--y',
                 x: parseFloat(cs.getPropertyValue(mob ? '--mx' : '--x')), y: parseFloat(cs.getPropertyValue(mob ? '--my' : '--y')),
                 s: parseFloat(getComputedStyle(f.closest('.stage__origin')).getPropertyValue('--s')) || 1, moved: false };
        });
        on(f, 'pointermove', e => {
          if (!st || e.pointerId !== st.id) return;
          const dx = (e.clientX - st.sx) / st.s, dy = (e.clientY - st.sy) / st.s;
          if (!st.moved) {
            if (Math.hypot(dx, dy) < 4) return;
            st.moved = true; f.setPointerCapture(e.pointerId); f.classList.add('is-dragging');
            clearSel(); f.classList.add('is-selected');
          }
          // keep it on the sky: the stage's own box, in stage units
          const stg = f.closest('.stage'), hw = stg.clientWidth / st.s / 2, hh = stg.clientHeight / st.s / 2, w = f.offsetWidth, h = f.offsetHeight;
          const nx = clamp(st.x + dx, -hw + 8, hw - w - 8), ny = clamp(st.y + dy, -hh + 8, hh - h - 8);
          f.style.setProperty(st.kx, `${nx.toFixed(1)}px`); f.style.setProperty(st.ky, `${ny.toFixed(1)}px`);
        });
        const end = () => { if (!st) return; if (st.moved) { f.classList.remove('is-dragging'); f.dataset.dragged = '1'; } st = null; };
        on(f, 'pointerup', end); on(f, 'pointercancel', end);
      }
      on(f, 'click', e => {
        if (f.dataset.dragged) { delete f.dataset.dragged; e.preventDefault(); e.stopPropagation(); return; }   // that was a drag, not a click
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        if (e.detail === 0) return open(f);
        const was = f.classList.contains('is-selected');
        clearSel(); f.classList.add('is-selected');
        if (lastPointer !== 'mouse' && was) open(f);
      });
      on(f, 'dblclick', e => { e.preventDefault(); open(f); });
    });
    on(document, 'pointerdown', e => { if (!e.target.closest('.file')) clearSel(); });

    /* Quick Look on Home: a preview card of the work above the icon — on hover (after a beat), when an icon is
       selected, or with the space bar like macOS. Hidden while dragging or when the selection clears. */
    const qlFiles = qa('.logos .file');
    if (qlFiles.length) {
      const stageEl = q('.stage'), ql = document.createElement('div');
      ql.className = 'ql'; ql.setAttribute('aria-hidden', 'true');
      ql.innerHTML = '<img class="ql__img" alt=""><div class="ql__head"><span></span><span></span></div><p class="ql__line"></p><p class="ql__hint"></p>';
      stageEl.append(ql);
      let cur = null, tShow = 0, tHide = 0;
      const touchy = matchMedia('(hover: none)').matches;
      const place = f => {
        const sr = stageEl.getBoundingClientRect(), ir = $('.file__icon', f).getBoundingClientRect(), lr = f.getBoundingClientRect();
        const w = ql.offsetWidth, h = ql.offsetHeight, gap = 12;
        let x = ir.left + ir.width / 2 - w / 2 - sr.left, y = ir.top - h - gap - sr.top, below = false;
        if (y < 8) { y = lr.bottom + gap - sr.top; below = true; }
        x = clamp(x, 8, sr.width - w - 8); y = clamp(y, 8, sr.height - h - 8);
        ql.style.left = `${x}px`; ql.style.top = `${y}px`;
        ql.style.transformOrigin = `${ir.left + ir.width / 2 - sr.left - x}px ${below ? 0 : h}px`;
      };
      const show = f => {
        clearTimeout(tHide); if (f.classList.contains('is-hidden') || f.classList.contains('is-dragging')) return;
        if (cur !== f) {
          const d = f.dataset, img = $('.ql__img', ql);
          img.src = d.qlImg; img.alt = d.qlAlt || '';
          $('.ql__head span:first-child', ql).innerHTML = d.qlTitle; $('.ql__head span:last-child', ql).textContent = d.qlKind;
          $('.ql__line', ql).textContent = d.qlLine;
          $('.ql__hint', ql).textContent = touchy ? 'Tap again to open' : 'Double-click to open';
          cur = f;
        }
        place(f); ql.classList.add('is-on');
      };
      const hide = (now = false) => { clearTimeout(tShow); clearTimeout(tHide); tHide = setTimeout(() => { ql.classList.remove('is-on'); }, now ? 0 : 120); };
      qlFiles.forEach(f => {
        on(f, 'pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(tShow); tShow = setTimeout(() => show(f), 350); } });
        on(f, 'pointerleave', e => { if (e.pointerType === 'mouse' && !f.classList.contains('is-selected')) hide(); });
        on(f, 'click', () => { if (f.classList.contains('is-selected')) show(f); });
        on(f, 'pointermove', () => { if (f.classList.contains('is-dragging')) hide(true); });
        on(f, 'pointerup', () => { if (f.classList.contains('is-selected') && f.dataset.dragged) setTimeout(() => show(f), 60); });
      });
      on(document, 'pointerdown', e => { if (!e.target.closest('.logos .file')) hide(true); });
      on(document, 'keydown', e => {
        if (e.key === 'Escape') return hide(true);
        if (e.key !== ' ' || e.target.closest('input, textarea, button')) return;
        const sel = qlFiles.find(f => f.classList.contains('is-selected')) || (document.activeElement?.closest?.('.logos .file'));
        if (!sel) return;
        e.preventDefault();
        ql.classList.contains('is-on') && cur === sel ? hide(true) : show(sel);
      });
      on(window, 'resize', () => { if (cur && ql.classList.contains('is-on')) place(cur); });
    }

    /* face: float + pupils follow the cursor */
    const faces = qa('.face').map(el => ({ el, irises: $$('.iris', el), cur: { x: 0, y: 0 }, tgt: { x: 0, y: 0 } }));
    if (faces.length && !reduceMotion) {
      let glance = { x: 0, y: 0 }, nextGlance = 0;
      const tick = t => {
        if (ac.signal.aborted) return;
        faces.forEach(f => {
          const r = f.el.getBoundingClientRect();
          if (r.bottom < -50 || r.top > innerHeight + 50) return;
          if (pointer.mouse && t - pointer.t < 6000) {
            const dx = pointer.x - (r.left + r.width / 2), dy = pointer.y - (r.top + r.height * .52);
            const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220) ** .8;
            f.tgt.x = dx / d * k; f.tgt.y = dy / d * k;
          } else {
            if (t > nextGlance) { glance = Math.random() < .35 ? { x: 0, y: 0 } : { x: Math.random() * 2 - 1, y: (Math.random() * 2 - 1) * .6 }; nextGlance = t + 1400 + Math.random() * 2200; }
            f.tgt.x = glance.x; f.tgt.y = glance.y;
          }
          const c = f.cur, g = f.tgt;
          // eyes ease toward the target
          c.x += (g.x - c.x) * .2; c.y += (g.y - c.y) * .2;
          const w = r.width;   // iris travel limits come from the eye shapes (image px / image width)
          f.irises.forEach(i => { i.style.transform = `translate(${(c.x * w * 0.02498).toFixed(2)}px, ${(c.y * w * (c.y > 0 ? 0.0125 : 0.00453)).toFixed(2)}px)`; });
        });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    /* home: fit the stage, loading bubble, logos burst out */
    const stage = q('.stage');
    if (stage) {
      const origin = q('.stage__origin');
      const fit = () => {
        const [bw, bh] = isMobile() ? [350, 770] : [940, 640];
        origin.style.setProperty('--s', Math.min(1, stage.clientWidth / bw, stage.clientHeight / bh).toFixed(3));
      };
      fit(); on(window, 'resize', fit);
      const bubble = q('.bubble'), txt = q('.bubble__text'), logos = qa('.logos .file');
      // icon layouts: four hand-checked scatters each for desktop and mobile (top-left of each icon, relative to the
      // hero centre, in Total · kirri · 201 studio · Badger · P&B · Renoir order). Each visit shows one at random
      // (never the same one twice in a row); on wide/tall screens the desktop layout spreads outward to use the space.
      const LAYOUTS = { d: [[[-400, -215], [175, -305], [370, -115], [265, 200], [-300, -5], [-440, 195]], [[-312, 143], [-271, -250], [322, -28], [279, -302], [-449, -78], [269, 213]], [[-272, 179], [229, -64], [331, -284], [-437, -11], [284, 195], [-445, -273]], [[-407, 211], [330, 204], [-450, -215], [-304, -15], [201, -250], [379, -86]]],
                        m: [[[100, -340], [-28, -301], [103, 215], [-26, 225], [-154, 272], [-157, -357]], [[-31, 225], [-25, -350], [98, 255], [107, -306], [-151, -314], [-156, 239]], [[102, -346], [-12, -299], [82, 250], [-43, 267], [-155, -302], [-149, 209]], [[-37, -322], [-153, 258], [100, 225], [-23, 263], [104, -355], [-157, -320]]] };
      const pickLayout = key => {
        let i = Math.floor(Math.random() * 4);
        try { const prev = sessionStorage.getItem('layout-' + key); if (String(i) === prev) i = (i + 1 + Math.floor(Math.random() * 3)) % 4; sessionStorage.setItem('layout-' + key, i); } catch {}
        const force = new URLSearchParams(location.search).get('layout'); if (force !== null) i = +force % 4;
        return LAYOUTS[key][i];
      };
      const sc = parseFloat(getComputedStyle(origin).getPropertyValue('--s')) || 1;
      const SW = stage.clientWidth / sc, SH = stage.clientHeight / sc;
      const ex = clamp((SW - 80) / 900, 1, 1.6), ey = clamp((SH - 40) / 620, 1, 1.25);
      const desk = pickLayout('d').map(([x, y]) => [x < 0 ? (x + 35) * ex - 35 : (x + 35) * ex - 35, (y + 46) * ey - 46]);   // spread from each icon's centre
      const mob = pickLayout('m');
      logos.forEach((l, i) => {
        if (desk) { const [x, y] = desk[i]; l.style.setProperty('--x', `${x.toFixed(1)}px`); l.style.setProperty('--y', `${y.toFixed(1)}px`); l.style.setProperty('--fx', `${(-x - 35).toFixed(1)}px`); l.style.setProperty('--fy', `${(-y - 35).toFixed(1)}px`); }
        if (mob) { const [x, y] = mob[i]; l.style.setProperty('--mx', `${x.toFixed(1)}px`); l.style.setProperty('--my', `${y.toFixed(1)}px`); }
      });
      const setText = s => {
        const from = bubble.offsetWidth;
        txt.textContent = s; bubble.style.width = 'auto';
        const to = bubble.offsetWidth;
        bubble.style.width = from + 'px'; bubble.offsetWidth; bubble.style.width = to + 'px';
      };
      const hero = q('.hero'), intro = q('.hero__intro');
      // typing: wrap each character so the line keeps its final layout and characters appear one by one
      const chars = [];
      [...intro.childNodes].forEach(n => {
        if (n.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        [...n.textContent].forEach(c => { const sp = document.createElement('span'); sp.className = 'ch'; sp.textContent = c; frag.append(sp); chars.push(sp); });
        n.replaceWith(frag);
      });
      const typeIn = () => {
        hero.classList.add('is-typed');
        const caret = document.createElement('span'); caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true');
        let i = 0;
        const tick = () => {
          if (ac.signal.aborted) return;
          chars[i].classList.add('on'); chars[i].after(caret); i++;
          if (i < chars.length) setTimeout(tick, chars[i - 1].textContent === '.' ? 260 : 38);
          else setTimeout(() => caret.remove(), 1800);
        };
        setTimeout(tick, 450);                                          // once the space has started opening
      };
      if (introPlayed) {             // back on Home from another tab: no loading, just the welcome state
        txt.textContent = 'welcome!';
        chars.forEach(c => c.classList.add('on'));
        const wrapI = q('.hero__intro-wrap'); wrapI.style.transition = 'none'; hero.classList.add('is-typed'); wrapI.offsetWidth; wrapI.style.transition = '';
        const w = q('.bubble-wrap'); w.style.setProperty('--lp', 1); w.classList.add('is-light');
        logos.forEach(l => l.classList.remove('is-hidden'));
      } else {
      introPlayed = true;
      const wrap = q('.bubble-wrap'); wrap.style.setProperty('--lp', 0); wrap.classList.remove('is-light');
      const start = performance.now() + 300, dur = 2200;
      const step = t => {
        if (ac.signal.aborted) return;
        const p = clamp((t - start) / dur, 0, 1), e = 1 - Math.pow(1 - p, 2.2);
        txt.textContent = `loading ${Math.round(e * 100)}%`;
        wrap.style.setProperty('--lp', Math.pow(e, 2.5).toFixed(3));    // bubble fades blue → white as it loads
        wrap.classList.toggle('is-light', e > .76);                    // text flips white → black once the bubble is light enough to read
        if (p < 1) return requestAnimationFrame(step);
        setTimeout(() => {
          txt.classList.add('is-swap');
          setTimeout(() => {
            setText('welcome!'); txt.classList.remove('is-swap');
            typeIn();
            setTimeout(() => logos.forEach((l, i) => {
              l.style.setProperty('--d', `${i * 70}ms`); l.classList.add('is-in');
              requestAnimationFrame(() => requestAnimationFrame(() => l.classList.remove('is-hidden')));
            }), 260);
          }, 200);
        }, 250);
      };
      requestAnimationFrame(step);
      }
    }

    /* about: sticky head, lines flow around it, head rests between skills and resume */
    const flow = q('.about-flow');
    if (flow) {
      const face = q('.about-face'), heroText = q('.about-hero__text');
      // Scroll snaps so the head (pinned at the centre of the page) settles into each gap:
      // hero → under the intro text → middle of the experience list → above "My skills" → between skills and resume.
      let heroOffset = 0, snaps = [0];
      const yIn = el => el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      const layout = () => {
        const H = scroller.clientHeight, top = bar.offsetHeight, fh = face.offsetHeight;
        const G = isMobile() ? 60 : 80;
        const group = fh + parseFloat(getComputedStyle(flow).getPropertyValue('--gap') || 42) + heroText.offsetHeight;
        const faceTop = Math.max(top + 16, (H - group) / 2);              // hero position (head above the intro text)
        const cTop = Math.max(top + 16, (H - fh) / 2);                     // centred position once scrolling starts
        flow.style.setProperty('--ft', `${faceTop - top}px`);
        flow.style.setProperty('--fts', `${cTop}px`);
        flow.style.setProperty('--vh', `${H - top}px`);
        const GAP = isMobile() ? 110 : 160;                               // space intro → experience and experience → skills
        // the Scroll button sits at the bottom of the first screen, so the gap is measured from it (when it's below the text)
        const pill = q('.about-flow > .pill--scroll'), hb = yIn(heroText) + heroText.offsetHeight;
        const below = pill ? Math.max(0, yIn(pill) + pill.offsetHeight - hb) : 0;
        flow.style.setProperty('--expgap', `${below + GAP}px`);
        heroOffset = Math.min(0, faceTop - cTop);
        q('.exp').style.paddingBottom = `${GAP}px`;
        const resume = q('.resume'), fileH = $('.file', resume).offsetHeight, footH = q('.footer').offsetHeight;
        q('.skills').style.paddingBottom = `${fh + G}px`;                 // same gap above and below the head at rest
        resume.style.paddingTop = `${G}px`;
        resume.style.paddingBottom = `${Math.max(140, H - cTop - fh - G - fileH - footH + 8)}px`;
        // snap positions: the gap's centre lines up with the pinned head's centre
        const hc = cTop + fh / 2, list = q('.exp__list'), label = q('#exp-title'), sk = q('#skills-title'), stack = q('.stack'), file = $('.file__icon', resume);
        const gaps = [
          (yIn(heroText) + heroText.offsetHeight + yIn(label)) / 2,
          yIn(list) + list.offsetHeight / 2,
          (yIn(list) + list.offsetHeight + yIn(sk)) / 2,
          (yIn(stack) + stack.offsetHeight + yIn(file)) / 2,
        ];
        snaps = [0, ...gaps.map(g => Math.max(0, Math.round(g - hc)))];
        place();
      };
      // the head eases from its hero spot (above the intro) to the centre over the first stretch of scrolling
      const place = () => {
        const reach = Math.max(320, snaps[1] || 400), p = clamp(scroller.scrollTop / reach, 0, 1);
        const e = p * p * (3 - 2 * p);                                   // smoothstep
        face.style.translate = `0 ${(heroOffset * (1 - e)).toFixed(1)}px`;
      };
      on(scroller, 'scroll', place, { passive: true });

      layout(); on(window, 'resize', layout);
      if (document.fonts) document.fonts.ready.then(() => !ac.signal.aborted && layout());

      const scrollBtn = q('.pill--scroll');
      if (scrollBtn) on(scrollBtn, 'click', () => smooth.to(snaps[1], 900));


      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .4 });
      qa('.exp__item').forEach(i => io.observe(i)); onAbort(() => io.disconnect());

      const lines = qa('.exp__item span').map(el => ({ el, side: el.closest('.exp__col--l') ? -1 : 1, x: 0 }));
      let raf = 0, split = 0, shift = 0; const stack = q('.stack');
      const flowAround = () => {
        raf = 0; if (ac.signal.aborted) return;
        const fr = face.getBoundingClientRect();
        const cy = fr.top + fr.height / 2, rx = fr.width / 2 + (fr.width > 150 ? 28 : 8), ry = fr.height / 2 + 36;
        let moving = false;
        lines.forEach(l => {
          const r = l.el.getBoundingClientRect(), dy = (r.top + r.height / 2) - cy;
          const target = Math.abs(dy) < ry ? l.side * rx * Math.sqrt(1 - (dy / ry) ** 2) : 0;
          l.x += (target - l.x) * (reduceMotion ? 1 : .22);
          if (Math.abs(target - l.x) > .3) moving = true;
          l.el.style.setProperty('--push', `${l.x.toFixed(1)}px`);
        });
        // the skills box opens in the middle (Adobe | AI tools) so the head passes through it, like the lines
        if (stack) {
          const r = stack.getBoundingClientRect(), dy = (r.top + r.height / 2) - cy;
          const target = !isMobile() && Math.abs(dy) < ry ? (fr.width + 24) * Math.sqrt(1 - (dy / ry) ** 2) : 0;
          split += (target - split) * (reduceMotion ? 1 : .22);
          if (Math.abs(target - split) > .3) moving = true;
          stack.style.setProperty('--split', `${split.toFixed(1)}px`);
          // keep the opening centred under the head (the groups are 3 | 4 icons, so the box shifts a little)
          const a = stack.children[2].getBoundingClientRect(), z = stack.children[3].getBoundingClientRect();
          const gapX = (a.right + z.left) / 2 - shift;
          shift = split > .5 ? (fr.left + fr.width / 2 - gapX) * Math.min(1, split / (fr.width + 24)) : 0;
          stack.style.translate = `${shift.toFixed(1)}px 0`;
        }
        if (moving) raf = requestAnimationFrame(flowAround);
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(flowAround); };
      on(scroller, 'scroll', kick, { passive: true }); on(window, 'resize', kick); kick();
    }

    /* project pages: the browser pins under the nav and the page scroll drives its content.
       The track is made tall enough that scrolling the page through it scrolls the case study to its end. */
    const body = q('.browser__body');
    if (body) {
      const track = q('.browser-track'), browser = q('.browser'), nav = q('.nav');
      const tabs = qa('.tab'), url = q('.chrome__url span');
      const secs = tabs.map(t => $('#' + t.dataset.target, scroller));
      let start = 0, travel = 0;
      const size = () => {
        const gap = parseFloat(getComputedStyle(scroller).getPropertyValue('--bgap')) || 50;
        const stick = nav.offsetTop + nav.offsetHeight + gap;   // nav bottom (offsetTop includes the bar padding) + gap
        scroller.style.setProperty('--stick', `${stick}px`);
        travel = Math.max(0, body.scrollHeight - body.clientHeight);
        track.style.height = `${browser.offsetHeight + travel}px`;
        start = track.offsetTop - stick;                 // page scroll at which the browser pins
        sync();
      };
      const activate = i => {
        tabs.forEach((t, j) => { t.classList.toggle('is-active', i === j); t.setAttribute('aria-selected', i === j); });
        url.textContent = `Project ${tabs[i].dataset.label}`;
      };
      const sync = () => {
        body.scrollTop = clamp(scroller.scrollTop - start, 0, travel);
        const y = body.scrollTop + body.clientHeight * .35;
        let i = 0; secs.forEach((s, j) => { if (s.offsetTop <= y) i = j; });
        if (body.scrollTop >= travel - 4 && travel > 0) i = secs.length - 1;
        if (!tabs[i].classList.contains('is-active')) activate(i);
      };
      on(scroller, 'scroll', sync, { passive: true });
      tabs.forEach((t, i) => on(t, 'click', () => {
        activate(i);
        smooth.to(start + (i === 0 ? 0 : Math.min(travel, secs[i].offsetTop - 40)), 900);
      }));
      const ro = new ResizeObserver(size); ro.observe(q('.doc')); ro.observe(scroller); onAbort(() => ro.disconnect());
      on(window, 'resize', size);
      if (document.fonts) document.fonts.ready.then(() => !ac.signal.aborted && size());
      size();
    }

    /* videos load and play only while visible */
    const vids = qa('video[data-src]');
    if (vids.length) {
      const vio = new IntersectionObserver(es => es.forEach(e => {
        const v = e.target;
        if (e.isIntersecting) { if (!v.src) { v.src = v.dataset.src; v.load(); } v.play().catch(() => {}); }
        else if (v.src) v.pause();
      }), { threshold: .2 });
      vids.forEach(v => vio.observe(v));
      onAbort(() => { vio.disconnect(); vids.forEach(v => v.pause()); });
    }

    /* contact: iMessage-style thread → email via FormSubmit */
    const thread = q('.thread');
    if (thread) {
      const ENDPOINT = 'https://formsubmit.co/ajax/dyc713@gmail.com';
      const tbody = $('.thread__body', thread), form = $('.composer', thread), ta = $('textarea', form);
      const now = $('[data-now]', thread);
      if (now) now.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      const emailRe = /[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/i;
      const toBottom = (smooth = true) => tbody.scrollTo({ top: tbody.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
      const autoGrow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 96) + 'px'; form.classList.toggle('has-text', ta.value.trim().length > 0); };
      on(ta, 'input', autoGrow);
      on(ta, 'keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
      const lastGroup = () => tbody.lastElementChild?.classList.contains('msg-group') ? tbody.lastElementChild : null;
      const addBubble = (text, me) => {
        let g = lastGroup();
        if (!g || g.classList.contains('msg-group--me') !== me) { g = document.createElement('div'); g.className = 'msg-group' + (me ? ' msg-group--me' : ''); tbody.append(g); }
        g.querySelectorAll('.has-tail').forEach(m => m.classList.remove('has-tail'));
        const m = document.createElement('p'); m.className = 'msg has-tail'; m.textContent = text; g.append(m);
        return m;
      };
      const typing = () => {
        const g = document.createElement('div'); g.className = 'msg-group';
        g.innerHTML = '<div class="msg has-tail typing pop-in" aria-label="Dayeon is typing"><i></i><i></i><i></i></div>';
        tbody.append(g); toBottom(); return g;
      };
      const reply = (text, delay = 650) => new Promise(res => setTimeout(() => {
        const ty = typing();
        setTimeout(() => { ty.remove(); addBubble(text, false).classList.add('pop-in'); toBottom(); res(); }, 1300);
      }, delay));
      const status = (bubble, text, failed) => {
        tbody.querySelectorAll('.msg-status').forEach(s => s.remove());
        const s = document.createElement('p'); s.className = 'msg-status' + (failed ? ' is-failed' : ''); s.textContent = text;
        bubble.parentElement.after(s); toBottom();
      };
      let busy = false;
      on(form, 'submit', async e => {
        e.preventDefault();
        const text = ta.value.trim();
        if (!text || busy) return;
        busy = true;
        const fieldRect = $('.composer__field', form).getBoundingClientRect();
        ta.value = ''; autoGrow();
        tbody.querySelectorAll('.msg-status').forEach(s => s.remove());
        const b = addBubble(text, true);
        toBottom(false);
        if (!reduceMotion) {
          const r = b.getBoundingClientRect();
          b.animate([{ transform: `translate(${fieldRect.left + 12 - r.left}px, ${fieldRect.bottom - r.bottom}px) scale(.92)`, opacity: .4 }, { transform: 'none', opacity: 1 }],
            { duration: 520, easing: 'cubic-bezier(.2, 1.25, .35, 1)' });
        }
        const email = text.match(emailRe);
        if (!email) { b.classList.add('is-failed'); await reply('Please send through your email address as well!'); busy = false; return; }
        try {
          const res = await fetch(ENDPOINT, {
            method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ email: email[0], message: text, _subject: 'New message from your portfolio', _template: 'table', _captcha: 'false' })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || String(data.success) === 'false') throw new Error(data.message || res.status);
          setTimeout(() => status(b, 'Delivered'), 350);
          await reply('Your message has been received. I’ll get back to you ASAP!', 900);
        } catch {
          b.classList.add('is-failed'); status(b, 'Not Delivered', true);
          await reply('Hmm, that didn’t go through. You can email me directly at dyc713@gmail.com');
        }
        busy = false;
      });
      toBottom(false);
    }

    return ac;
  }

  let introPlayed = false;   // the Home loading intro plays once, when the site is first opened

  /* ---------- shared pointer position (one listener for the whole session) ---------- */
  const pointer = { mouse: false, x: 0, y: 0, t: 0 };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') Object.assign(pointer, { mouse: true, x: e.clientX, y: e.clientY, t: performance.now() }); }, { passive: true });
  document.addEventListener('mouseleave', () => { pointer.mouse = false; });

  /* ==========================================================================
     In-place navigation with push transitions
     ========================================================================== */
  const card = $('.card');
  let current = { scroller: $('.scroller', card), ac: null };
  current.ac = initPage(current.scroller);
  let busy = false, shown = location.href;   // the page actually on screen (popstate changes location first)
  const ROOT = $('script[src*="js/main.js"]').src.replace(/js\/main\.js.*$/, '');

  const DUR = { up: 600, left: 520, right: 520 };
  const EASE = 'cubic-bezier(.65, 0, .25, 1)';
  const FRAMES = {
    up: [['none', 'translateY(-100%)'], ['translateY(100%)', 'none']],
    left: [['none', 'translateX(-100%)'], ['translateX(100%)', 'none']],
    right: [['none', 'translateX(100%)'], ['translateX(-100%)', 'none']],
  };

  async function go(href, { push = true } = {}) {
    const url = new URL(href, location.href);
    if (busy || url.href === shown) return;
    const type = transitionType(shown, url.href);
    if (!type || reduceMotion || location.protocol === 'file:') { if (push) location.href = url.href; else location.reload(); return; }
    busy = true;
    let doc;
    try {
      const res = await fetch(url.href, { credentials: 'same-origin' });
      if (!res.ok) throw 0;
      doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    } catch { location.href = url.href; return; }
    const incoming = $('.scroller', doc);
    if (!incoming) { location.href = url.href; return; }

    // resolve relative URLs for the new page's location (pages live in / and /works/)
    const base = url.href;
    incoming.querySelectorAll('[src],[href],[poster],[data-src]').forEach(el => {
      ['src', 'href', 'poster', 'data-src'].forEach(attr => {
        const v = el.getAttribute(attr);
        if (v && !/^(https?:|mailto:|sms:|tel:|#|data:)/.test(v)) el.setAttribute(attr, new URL(v, base).href);
      });
    });

    const oldS = current.scroller, oldKey = pageKey(shown), newKey = pageKey(url.href);
    const oldHead = HEAD[oldKey] && $(HEAD[oldKey], oldS);
    const oldHeadRect = oldHead && oldHead.getBoundingClientRect();
    const oldBar = $('.topbar', oldS);

    const newS = document.importNode(incoming, true);
    card.append(newS);
    if (push) history.pushState({}, '', url.href);
    shown = url.href;
    document.title = doc.title;
    // head links are relative, so re-point them at the new page's depth (the favicon would 404 inside /works/ otherwise)
    ['link[rel="icon"]', 'link[rel="apple-touch-icon"]'].forEach(sel => { const n = doc.querySelector(sel), o = document.querySelector(sel); if (n && o) o.href = new URL(n.getAttribute('href'), url).href; });
    current.ac.abort();
    const ac = initPage(newS);

    // keep the nav still while the pages move: a static copy sits on top during the slide
    const newBar = $('.topbar', newS);
    const barClone = newBar.cloneNode(true);
    barClone.classList.remove('is-glass');
    Object.assign(barClone.style, { position: 'absolute', inset: '0 0 auto 0', zIndex: 80 });
    card.append(barClone);
    oldBar.style.visibility = newBar.style.visibility = 'hidden';

    // smart-animate the head between pages that both have one
    let headClone = null, newHead = HEAD[newKey] && $(HEAD[newKey], newS);
    if (oldHead && newHead) {
      const to = newHead.getBoundingClientRect(), from = oldHeadRect;
      headClone = document.createElement('img');
      headClone.src = ROOT + 'images/face.webp';
      headClone.alt = '';
      headClone.className = 'head-clone';
      document.body.append(headClone);
      oldHead.style.visibility = newHead.style.visibility = 'hidden';
      headClone.animate([
        { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` },
        { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` }
      ], { duration: 650, easing: EASE, fill: 'forwards' });
    }

    const [outF, inF] = FRAMES[type];
    oldS.animate([{ transform: outF[0] }, { transform: outF[1] }], { duration: DUR[type], easing: EASE, fill: 'forwards' });
    await newS.animate([{ transform: inF[0] }, { transform: inF[1] }], { duration: DUR[type], easing: EASE }).finished;
    if (headClone) await new Promise(r => setTimeout(r, 140));

    oldS.remove(); barClone.remove();
    newBar.style.visibility = '';
    if (newHead) newHead.style.visibility = '';
    headClone?.remove();
    current = { scroller: newS, ac };
    busy = false;
  }

  // intercept internal page links (nav, logo, project cards, more works); files handle their own double-click
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.classList.contains('file') || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
    e.preventDefault();
    go(url.href);
  });
  addEventListener('popstate', () => { if (location.href !== shown) go(location.href, { push: false }).catch(() => location.reload()); });
})();
