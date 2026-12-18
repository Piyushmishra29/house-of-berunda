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

  const yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
})();
