/* House of Berunda — behaviour. Lenis smooth scroll; everything else hand-rolled. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const t = $(a.getAttribute('href'));
      if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -80, duration: 1.6 }); }
    }));
  }

  /* ---------- masthead ---------- */
  const head = $('[data-masthead]');
  let lastY = 0;
  const onHead = (y) => {
    head.classList.toggle('is-solid', y > 30);
    if (y > 400 && y > lastY + 3 && !root.classList.contains('drawer-open')) head.classList.add('is-tucked');
    else if (y < lastY - 3 || y <= 400) head.classList.remove('is-tucked');
    lastY = y;
  };

  /* ---------- drawer ---------- */
  const menu = $('[data-menu]'), drawer = $('[data-drawer]');
  const setDrawer = (open) => {
    menu.setAttribute('aria-expanded', open);
    menu.textContent = open ? 'Close' : 'Menu';
    root.classList.toggle('drawer-open', open);
    drawer.classList.toggle('is-open', open);
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  menu.addEventListener('click', () => setDrawer(menu.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('drawer-open')) { setDrawer(false); menu.focus(); } });

  /* ---------- reveal: unveil pictures, fade text, raise heading lines ---------- */
  /* An .unveil starts fully clipped (clip-path inset 100%). Chrome counts a target's own
     clip-path, so a clipped picture never reports as intersecting and would stay hidden.
     Observe its unclipped parent instead, and reveal the picture through that. */
  const proxy = new Map();
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    if (en.target.matches('.unveil, .fade, .lines')) en.target.classList.add('in');
    (proxy.get(en.target) || []).forEach((el) => el.classList.add('in'));
    io.unobserve(en.target);
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
  const watch = () => $$('.unveil, .fade, .lines').forEach((el) => {
    if (el.classList.contains('in')) return;
    const t = el.classList.contains('unveil') && el.parentElement ? el.parentElement : el;
    if (t !== el) { const list = proxy.get(t) || []; if (!list.includes(el)) list.push(el); proxy.set(t, list); }
    io.observe(t);
  });
  document.fonts && document.fonts.ready ? document.fonts.ready.then(watch) : watch();
  setTimeout(watch, 1200);

  /* ---------- scroll-linked: parallax + family line ---------- */
  const plx = $$('[data-parallax]').map((img) => ({ img, k: parseFloat(img.dataset.parallax) || 0.1 }));
  const line = $('[data-line]');
  const nodes = line ? $$('li, .sibs__row, .sib', line) : [];
  /* the main thread stops where the line forks into the brothers' bracket */
  const sibs = line && $('.sibs', line);
  const setTail = () => { if (sibs) line.style.setProperty('--tail', (sibs.offsetHeight - $('.sibs__row', sibs).offsetTop) + 'px'); };
  setTail(); addEventListener('resize', setTail); document.fonts && document.fonts.ready.then(setTail);
  const thread = line ? $('.line__thread', line) : null;
  const tick = () => {
    const vh = innerHeight;
    for (const p of plx) {
      const r = p.img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const c = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);   // -1 … 1
      p.img.style.transform = `translate3d(0, ${(c * p.k * 100).toFixed(2)}%, 0)`;
    }
    if (line) {
      const r = line.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, (vh * 0.6 - r.top) / r.height));
      thread.style.setProperty('--p', prog.toFixed(4));
      for (const li of nodes) li.classList.toggle('lit', li.getBoundingClientRect().top < vh * 0.6);
    }
  };
  const onScroll = () => { onHead(scrollY); if (!reduce) tick(); };
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- rooms index: a picture follows the pointer ---------- */
  const rooms = $('[data-rooms]');
  if (rooms && !reduce) {
    const float = document.createElement('div');
    float.className = 'rooms__float';
    float.setAttribute('aria-hidden', 'true');
    const imgs = $$('.room', rooms).map((li) => {
      const im = new Image();
      im.src = li.dataset.img; im.alt = '';
      float.appendChild(im);
      return im;
    });
    document.body.appendChild(float);
    let x = 0, y = 0, fx = 0, fy = 0, live = false;
    const loop = () => {
      fx += (x - fx) * 0.14; fy += (y - fy) * 0.14;
      float.style.transform = `translate3d(${fx - 140}px, ${fy - 175}px, 0) rotate(${(x - fx) * 0.02}deg)`;
      if (live || Math.abs(x - fx) > 0.5) requestAnimationFrame(loop);
    };
    $$('.room', rooms).forEach((li, i) => {
      const a = $('a', li);
      a.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        imgs.forEach((im, j) => im.classList.toggle('on', i === j));
        if (!live) { fx = x = e.clientX; fy = y = e.clientY; live = true; requestAnimationFrame(loop); }
        float.classList.add('on');
      });
    });
    rooms.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; });
    rooms.addEventListener('pointerleave', () => { live = false; float.classList.remove('on'); imgs.forEach((im) => im.classList.remove('on')); });
  }

  /* ---------- correspondence form → mail client ---------- */
  const form = $('[data-letter]');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const subject = `Correspondence: ${d.get('nature')}`;
    const body = `Name: ${d.get('name')}\nEmail: ${d.get('email')}\n\n${d.get('message')}`;
    location.href = `mailto:customerservice@houseofberunda.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    $('.note', form).textContent = 'Your mail app should now open with the letter ready to send.';
  });

  /* ---------- films: play muted only while on screen ---------- */
  $$('video[data-autoplay]').forEach((v) => {
    if (reduce) { v.controls = true; return; }
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { v.preload = 'auto'; v.play().catch(() => { v.controls = true; }); } else v.pause();
    }, { threshold: 0.25 }).observe(v);
  });

  /* ---------- the forge: strike the iron (Ventures) ---------- */
  const stage = $('[data-strike]');
  if (stage) {
    const NS = 'http://www.w3.org/2000/svg';
    const world = $('.strike__world', stage), hammer = $('.hammer', stage), bar = $('.bar', stage);
    const glow = $('.strike__glow', stage), ring = $('.strike__ring', stage), sparksG = $('.strike__sparks', stage);
    const stops = $$('#heat stop', stage), msg = $('[data-strike-msg]', stage), count = $('[data-strike-count]', stage);
    const PIVOT = [1012, 242], HIT = [620, 284], GOAL = 8, REST = 12, MAX = 34;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const idleMsg = coarse ? 'Tap to strike the iron' : 'Click to strike the iron';
    msg.textContent = idleMsg;

    let angle = REST, target = REST, vel = 0, dropping = false, dropFrom = 0, dropT = 0;
    let heat = 0.55, strikes = 0, shake = 0, ringT = 1, visible = false, last = 0, running = false;
    const sparks = [];

    /* heat 0…1 → colour: cold steel, dull red, cherry, orange, near-white */
    const ramp = [[0, [92, 86, 82]], [.25, [96, 30, 22]], [.5, [178, 52, 20]], [.75, [240, 138, 36]], [1, [255, 236, 170]]];
    const col = (h) => {
      h = Math.min(1, Math.max(0, h));
      for (let i = 1; i < ramp.length; i++) if (h <= ramp[i][0]) {
        const [a, ca] = ramp[i - 1], [b, cb] = ramp[i], k = (h - a) / (b - a);
        return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * k)).join(',')})`;
      }
      return 'rgb(255,236,170)';
    };

    /* the bar thins and spreads under the hammer as it is worked */
    const shapeBar = () => {
      const f = Math.min(strikes, GOAL) / GOAL;
      let top = '';
      for (let x = 470; x <= 930; x += 10) {
        const w = Math.exp(-(((x - HIT[0]) / (60 + f * 40)) ** 2));
        top += ` L${x} ${(300 - (16 - f * 8 * w)).toFixed(1)}`;
      }
      bar.setAttribute('d', 'M470 300' + top + ' L930 300 Z');
    };

    const paintHeat = () => {
      const h = heat;
      [h * .45, h * .8, h, h * .8, h * .3].forEach((v, i) => stops[i].setAttribute('stop-color', col(v)));
      glow.style.opacity = Math.max(0, (h - .3) / .7).toFixed(3);
    };

    const spawnSparks = () => {
      const n = reduce ? 0 : 18 + Math.round(Math.random() * 8);
      for (let i = 0; i < n; i++) {
        const a = (-Math.PI) * (0.05 + Math.random() * 0.9), sp = 260 + Math.random() * 520;
        const el = document.createElementNS(NS, 'line');
        el.setAttribute('stroke', Math.random() < .7 ? '#ffd27a' : '#ff8a3d');
        el.setAttribute('stroke-width', (1 + Math.random() * 1.6).toFixed(1));
        sparksG.appendChild(el);
        sparks.push({ el, x: HIT[0] + (Math.random() - .5) * 50, y: HIT[1] + 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, ttl: .45 + Math.random() * .6 });
      }
    };

    const impact = () => {
      strikes++;
      if (strikes > GOAL) { strikes = 1; }
      heat = Math.min(1, heat + .5 + (strikes === 1 ? .3 : 0));
      shake = 1; ringT = 0; vel = -120;
      shapeBar(); spawnSparks();
      if (strikes === GOAL) { msg.textContent = 'Forged.'; count.textContent = ''; }
      else { msg.textContent = strikes === 1 ? 'Again' : 'Keep striking'; count.textContent = `${strikes} / ${GOAL}`; }
    };

    const strike = () => {
      if (dropping) return;
      if (strikes >= GOAL) { strikes = 0; shapeBar(); heat = Math.max(heat, .8); }
      dropping = true; dropT = 0;
      dropFrom = Math.max(angle, coarse || reduce ? MAX : 18);   // a tap swings fully; a click drops from wherever you hold it
      wake();
    };

    const frame = (now) => {
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      if (dropping) {
        /* a short wind-up if the hammer is low, then a hard fall */
        dropT += dt;
        const up = angle < dropFrom - .5 ? .16 : 0;
        if (dropT < up) angle += (dropFrom - angle) * Math.min(1, dt * 18);
        else {
          const k = Math.min(1, (dropT - up) / .13);
          angle = dropFrom * (1 - k * k);
          if (k >= 1) { angle = 0; dropping = false; impact(); }
        }
      } else {
        /* spring towards where the hand holds it */
        const acc = (target - angle) * 90 - vel * 14;
        vel += acc * dt; angle += vel * dt;
        if (angle < 0) { angle = 0; vel = Math.abs(vel) * .25; }
      }
      hammer.setAttribute('transform', `rotate(${angle.toFixed(2)} ${PIVOT[0]} ${PIVOT[1]})`);

      heat = Math.max(0, heat - dt * .07);
      paintHeat();

      shake = Math.max(0, shake - dt * 7);
      world.setAttribute('transform', shake ? `translate(${((Math.random() - .5) * 5 * shake).toFixed(2)} ${((Math.random() - .3) * 4 * shake).toFixed(2)})` : '');

      ringT = Math.min(1, ringT + dt * 2.4);
      ring.setAttribute('r', (8 + ringT * 120).toFixed(1));
      ring.style.opacity = ((1 - ringT) * .7).toFixed(3);

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]; s.life += dt;
        if (s.life >= s.ttl) { s.el.remove(); sparks.splice(i, 1); continue; }
        s.vy += 900 * dt; s.vx *= 1 - dt * .8;
        const x2 = s.x + s.vx * dt, y2 = s.y + s.vy * dt;
        const tail = .035;
        s.el.setAttribute('x1', (x2 - s.vx * tail).toFixed(1)); s.el.setAttribute('y1', (y2 - s.vy * tail).toFixed(1));
        s.el.setAttribute('x2', x2.toFixed(1)); s.el.setAttribute('y2', y2.toFixed(1));
        s.el.setAttribute('opacity', (1 - s.life / s.ttl).toFixed(2));
        s.x = x2; s.y = y2;
      }

      const settled = !dropping && !sparks.length && Math.abs(target - angle) < .05 && Math.abs(vel) < .05 && !shake && ringT >= 1 && heat <= 0;
      if (visible && !settled) requestAnimationFrame(frame); else running = false;
    };
    const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

    /* the hand: pointer height lifts the hammer (desktop) */
    if (!coarse) {
      stage.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        const k = 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / (r.height * .62)));
        target = 4 + k * (MAX - 4); wake();
      });
      stage.addEventListener('pointerleave', () => { target = REST; wake(); });
    }
    stage.addEventListener('click', strike);
    stage.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); strike(); } });

    shapeBar(); paintHeat();
    hammer.setAttribute('transform', `rotate(${REST} ${PIVOT[0]} ${PIVOT[1]})`);
    let shown = false;
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (!visible) return;
      wake();
      if (!shown) { shown = true; setTimeout(() => { if (!strikes) { strike(); } }, 900); }   // one strike to show it is alive
    }, { threshold: .45 }).observe(stage);
  }

  const yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
})();
