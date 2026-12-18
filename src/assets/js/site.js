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
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    root.classList.toggle('drawer-open', open);
    drawer.classList.toggle('is-open', open);
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) setTimeout(() => $('a', drawer)?.focus({ preventScroll: true }), 350);
  };
  $$('a', drawer).forEach((a) => a.addEventListener('click', () => setDrawer(false)));
  menu.addEventListener('click', () => setDrawer(menu.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('drawer-open')) { setDrawer(false); menu.focus(); } });

  /* ---------- tag the page for the motion layer ---------- */
  /* hairline rules that draw in; their items rise in sequence */
  const RULED = '.room a, .reign, .trio > div, .forge, .convictions > div, .tier, .tier li, .contents-list > div, .place, .activities li, .wear > div, .contact dt';
  $$(RULED).forEach((el) => {
    el.classList.add('ruled');
    if (!el.classList.contains('fade')) el.classList.add('rise');
    const sib = el.parentElement ? [...el.parentElement.children].filter((c) => c.matches(RULED)) : [];
    const i = sib.indexOf(el);
    if (i > 0 && !el.dataset.d) el.style.transitionDelay = `${Math.min(i, 6) * 0.09}s`;
  });
  /* Kannada names written in */
  $$('.kn').forEach((el) => el.classList.add('ink'));
  /* crests and marks: wrap so a sheen can take their shape */
  $$('img[src*="hob-crest"], img.parimala__mark').forEach((img) => {
    if (img.closest('.masthead')) return;
    const w = document.createElement('span');
    w.className = 'sheen';
    w.style.setProperty('--m', `url("${img.getAttribute('src')}")`);
    img.replaceWith(w); w.appendChild(img);
  });
  /* reading light: split the words of quotes and the founding letter */
  const lit = reduce ? [] : $$('.quote p, .sayings blockquote p, .letter__body p').map((p) => {
    const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    const texts = []; while (walk.nextNode()) texts.push(walk.currentNode);
    for (const t of texts) {
      const frag = document.createDocumentFragment();
      t.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = part; frag.appendChild(sp);
      });
      t.replaceWith(frag);
    }
    p.classList.add('readlight');
    return { p, words: $$('.w', p), n: -1 };
  });
  const readLight = () => {
    const vh = innerHeight;
    for (const r of lit) {
      const b = r.p.getBoundingClientRect();
      if (b.bottom < -vh || b.top > vh * 2) continue;
      const k = Math.min(1, Math.max(0, (vh * .88 - b.top) / (b.height + vh * .38)));
      const n = Math.round(k * r.words.length * 1.08);
      if (n === r.n) continue;
      r.n = n; r.words.forEach((w, i) => w.classList.toggle('on', i < n));
    }
  };

  /* ---------- reveal: unveil pictures, fade text, raise heading lines ---------- */
  /* An .unveil starts fully clipped (clip-path inset 100%). Chrome counts a target's own
     clip-path, so a clipped picture never reports as intersecting and would stay hidden.
     Observe its unclipped parent instead, and reveal the picture through that. */
  const proxy = new Map();
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    if (en.target.matches('.unveil, .fade, .lines, .ruled, .ink, .sheen')) en.target.classList.add('in');
    (proxy.get(en.target) || []).forEach((el) => el.classList.add('in'));
    io.unobserve(en.target);
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
  const watch = () => $$('.unveil, .fade, .lines, .ruled, .ink, .sheen').forEach((el) => {
    if (el.classList.contains('in')) return;
    const t = (el.classList.contains('unveil') || el.classList.contains('ink')) && el.parentElement ? el.parentElement : el;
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
  const onScroll = () => { onHead(scrollY); if (!reduce) { tick(); readLight(); } };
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

  /* ---------- the forge: an engraving worked by the reader's scroll (Ventures) ----------
     Like the family line, it moves with reading: as the plate passes through the page the
     hammer lifts and falls three times and the bar is drawn out under it. Scroll back and it
     un-forges. Pressing the plate strikes once more, for anyone who wants to. */
  const stage = $('[data-strike]');
  if (stage) {
    const NS = 'http://www.w3.org/2000/svg';
    const world = $('.strike__world', stage), hammer = $('.hammer', stage), bar = $('.bar', stage);
    const glow = $('.strike__glow', stage), ring = $('.strike__ring', stage), sparksG = $('.strike__sparks', stage);
    const stops = $$('#heat stop', stage);
    const PIVOT = [1012, 242], HIT = [620, 284], BLOWS = 3, MAX = 30;

    let angle = MAX * .5, heat = .35, shake = 0, ringT = 1, last = 0, visible = false;
    let seg = -1, flat = 0, dropping = false, dropFrom = 0, dropT = 0, extra = 0, running = false;
    const sparks = [];

    /* heat 0…1 → cold steel, dull red, cherry, orange, near-white */
    const ramp = [[0, [118, 110, 104]], [.25, [104, 34, 26]], [.5, [176, 54, 24]], [.75, [232, 128, 40]], [1, [255, 226, 150]]];
    const col = (h) => {
      h = Math.min(1, Math.max(0, h));
      for (let i = 1; i < ramp.length; i++) if (h <= ramp[i][0]) {
        const [x0, c0] = ramp[i - 1], [x1, c1] = ramp[i], k = (h - x0) / (x1 - x0);
        return `rgb(${c0.map((c, j) => Math.round(c + (c1[j] - c) * k)).join(',')})`;
      }
      return `rgb(${ramp[4][1].join(',')})`;
    };

    const shapeBar = (f) => {
      let d = 'M470 300';
      for (let x = 470; x <= 930; x += 10) {
        const w = Math.exp(-(((x - HIT[0]) / (60 + f * 50)) ** 2));
        d += ` L${x} ${(300 - (16 - f * 8 * w)).toFixed(1)}`;
      }
      bar.setAttribute('d', d + ' L930 300 Z');
    };

    const blow = (strength = 1) => {
      heat = Math.min(1, heat + .55 * strength);
      shake = strength; ringT = 0;
      if (reduce) return;
      const n = Math.round((12 + Math.random() * 8) * strength);
      for (let i = 0; i < n; i++) {
        const a = -Math.PI * (0.06 + Math.random() * 0.88), sp = 220 + Math.random() * 420;
        const el = document.createElementNS(NS, 'line');
        el.setAttribute('stroke', Math.random() < .55 ? '#c8641e' : (Math.random() < .5 ? '#e9a03c' : '#6a1b25'));
        el.setAttribute('stroke-width', (.8 + Math.random() * 1.1).toFixed(1));
        sparksG.appendChild(el);
        sparks.push({ el, x: HIT[0] + (Math.random() - .5) * 46, y: HIT[1] + 3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, ttl: .35 + Math.random() * .5 });
      }
    };

    /* where the reading has got to: 0 as the plate enters, 1 as it leaves the upper third */
    const progress = () => {
      const r = stage.getBoundingClientRect(), vh = innerHeight;
      return Math.min(1, Math.max(0, (vh * .92 - r.top) / (vh * .92 - vh * .12 + r.height * .2)));
    };
    const easeOut = (t) => 1 - (1 - t) ** 3, easeIn = (t) => t * t * t;

    const frame = (now) => {
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      const p = progress();
      /* each blow: a slow lift over most of its stretch, then a hard fall */
      const s = p * BLOWS, i = Math.min(BLOWS - 1, Math.floor(s)), u = p >= 1 ? 1 : s - i;
      const lift = reduce ? 0 : (u < .72 ? easeOut(u / .72) : 1 - easeIn((u - .72) / .28));
      const target = p <= 0 || p >= 1 ? (p <= 0 ? MAX * .5 : 0) : MAX * lift;
      const reached = p >= 1 ? BLOWS : i;                     // blows completed by the scroll
      if (seg >= 0 && reached > seg) blow(1);                  // a blow lands only going forward
      seg = reached;
      flat += (reached / BLOWS + extra - flat) * Math.min(1, dt * 10);
      shapeBar(Math.min(1, flat));

      if (dropping) {
        dropT += dt;
        const up = .14;
        if (dropT < up) angle += (dropFrom - angle) * Math.min(1, dt * 16);
        else {
          const k = Math.min(1, (dropT - up) / .12);
          angle = dropFrom * (1 - k * k);
          if (k >= 1) { dropping = false; angle = 0; extra = Math.min(.25, extra + .08); blow(.8); }
        }
      } else angle += (target - angle) * Math.min(1, dt * 14);
      hammer.setAttribute('transform', `rotate(${angle.toFixed(2)} ${PIVOT[0]} ${PIVOT[1]})`);

      heat = Math.max(.12, heat - dt * .09);
      [heat * .4, heat * .8, heat, heat * .8, heat * .3].forEach((v, k) => stops[k].setAttribute('stop-color', col(v)));
      glow.style.opacity = Math.max(0, (heat - .3) / .7).toFixed(3);

      shake = Math.max(0, shake - dt * 8);
      world.setAttribute('transform', shake > .01 ? `translate(0 ${(Math.sin(now / 18) * 2.2 * shake).toFixed(2)})` : '');
      ringT = Math.min(1, ringT + dt * 2.6);
      ring.setAttribute('r', (6 + ringT * 90).toFixed(1));
      ring.style.opacity = ((1 - ringT) * .5).toFixed(3);

      for (let k = sparks.length - 1; k >= 0; k--) {
        const sp = sparks[k]; sp.life += dt;
        if (sp.life >= sp.ttl) { sp.el.remove(); sparks.splice(k, 1); continue; }
        sp.vy += 900 * dt;
        const x2 = sp.x + sp.vx * dt, y2 = sp.y + sp.vy * dt;
        sp.el.setAttribute('x1', (x2 - sp.vx * .03).toFixed(1)); sp.el.setAttribute('y1', (y2 - sp.vy * .03).toFixed(1));
        sp.el.setAttribute('x2', x2.toFixed(1)); sp.el.setAttribute('y2', y2.toFixed(1));
        sp.el.setAttribute('opacity', (1 - sp.life / sp.ttl).toFixed(2));
        sp.x = x2; sp.y = y2;
      }
      if (visible || sparks.length) requestAnimationFrame(frame); else running = false;
    };

    const press = () => { if (!dropping) { dropping = true; dropT = 0; dropFrom = Math.max(angle, MAX * .8); } };
    stage.addEventListener('click', press);
    stage.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } });

    shapeBar(0);
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    }, { rootMargin: '120px 0px' }).observe(stage);
  }

  const yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
})();
