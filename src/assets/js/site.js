/* House of Berunda — motion & behaviour. No framework; Lenis for smooth scroll. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const t = $(a.getAttribute('href'));
      if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -90, duration: 1.6 }); }
    }));
  }

  /* ---------- masthead: solid after the fold, tucks away on the way down ---------- */
  const head = $('[data-masthead]');
  let lastY = 0;
  const onScrollHead = (y) => {
    head.classList.toggle('is-solid', y > 40);
    head.classList.toggle('is-tucked', y > 420 && y > lastY + 2 && !root.classList.contains('drawer-open'));
    if (y < lastY - 2) head.classList.remove('is-tucked');
    lastY = y;
  };

  /* ---------- drawer ---------- */
  const menu = $('[data-menu]'), drawer = $('[data-drawer]');
  const setDrawer = (open) => {
    menu.setAttribute('aria-expanded', open);
    $('.masthead__menu-label', menu).textContent = open ? 'Close' : 'Menu';
    root.classList.toggle('drawer-open', open);
    if (open) { drawer.hidden = false; requestAnimationFrame(() => drawer.classList.add('is-open')); lenis && lenis.stop(); }
    else { drawer.classList.remove('is-open'); lenis && lenis.start(); setTimeout(() => { if (!drawer.classList.contains('is-open')) drawer.hidden = true; }, 800); }
  };
  menu.addEventListener('click', () => setDrawer(menu.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('drawer-open')) { setDrawer(false); menu.focus(); } });

  /* ---------- curtain + hero entrance ---------- */
  const curtain = $('[data-curtain]');
  const raise = () => root.classList.add('is-raised');
  if (curtain && !root.classList.contains('no-curtain') && !reduce) {
    lenis && lenis.stop();
    const open = () => {
      if (curtain.classList.contains('is-opening')) return;
      curtain.classList.add('is-opening');
      setTimeout(raise, 650);
      setTimeout(() => { curtain.classList.add('is-gone'); lenis && lenis.start(); }, 2300);
      try { sessionStorage.setItem('hob-curtain', '1'); } catch (e) {}
    };
    const go = () => setTimeout(open, 450);
    document.fonts && document.fonts.ready ? document.fonts.ready.then(go) : go();
    setTimeout(open, 2500);                    // never hold the page hostage
    addEventListener('pointerdown', open, { once: true });
    addEventListener('keydown', open, { once: true });
  } else {
    requestAnimationFrame(() => requestAnimationFrame(raise));
  }

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
  $$('[data-reveal]').forEach((el) => io.observe(el));

  /* ---------- scroll-linked: parallax + lineage thread ---------- */
  const plx = $$('[data-parallax]').map((el) => ({ el, img: $('img', el), k: parseFloat(el.dataset.parallax) || 0.12 }));
  const lineage = $('[data-lineage]');
  const nodes = lineage ? $$('li', lineage) : [];
  const thread = lineage ? $('.lineage__thread', lineage) : null;

  const tick = () => {
    const vh = innerHeight;
    for (const p of plx) {
      const r = p.el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const c = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2); // -1 … 1
      p.img.style.transform = `translate3d(0, ${(-c * p.k * 100).toFixed(2)}%, 0) scale(${1.14 + p.k * 0.6})`;
    }
    if (lineage) {
      const r = lineage.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, (vh * 0.62 - r.top) / r.height));
      thread.style.setProperty('--p', prog.toFixed(4));
      for (const li of nodes) li.classList.toggle('lit', li.getBoundingClientRect().top < vh * 0.62);
    }
  };
  const onScroll = () => { onScrollHead(scrollY); if (!reduce) tick(); };
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- club cards: tilt in the hand ---------- */
  if (!reduce) {
    $$('[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.classList.add('is-live');
        card.style.setProperty('--ry', `${(x - 0.5) * 16}deg`);
        card.style.setProperty('--rx', `${(0.5 - y) * 12}deg`);
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-live');
        ['--rx', '--ry'].forEach((p) => card.style.setProperty(p, '0deg'));
        card.style.setProperty('--mx', '50%'); card.style.setProperty('--my', '50%');
      });
    });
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

  const yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
})();
