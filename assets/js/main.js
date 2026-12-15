/* صيدلية السلاق — الحركة والتفاعل */
(() => {
  const root = document.documentElement;
  const reduced = root.classList.contains('reduced');
  const PHONE = '972567240653';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fine = matchMedia('(pointer:fine)').matches;

  // حالة مشتركة مع المشهد ثلاثي الأبعاد
  const shared = (window.__sallaq = { hero: 0, mouse: { x: 0, y: 0 }, ready: false });

  /* ---------- تقسيم العناوين إلى كلمات ---------- */
  // نقسّم بالكلمات وليس بالحروف: تقسيم الحروف يكسر اتصال الحروف العربية.
  $$('[data-split]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(w => `<span class="w" aria-hidden="true"><i>${w}</i></span>`).join(' ');
  });
  $$('[data-words]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(w => `<span class="mw" aria-hidden="true">${w}</span>`).join(' ');
  });

  /* ---------- الشريط المتحرك: نكرر المحتوى ليدور بلا انقطاع ---------- */
  const track = $('.ticker__track');
  if (track) track.innerHTML += track.innerHTML;

  /* ---------- كاتب رسالة واتساب ---------- */
  const form = $('#composer');
  const bubble = $('#bubble'), bubbleText = $('#bubble-text');
  const buildMsg = () => {
    const fd = new FormData(form);
    const kind = fd.get('kind');
    const med = (fd.get('med') || '').trim();
    const note = (fd.get('note') || '').trim();
    const name = (fd.get('name') || '').trim();
    let msg = 'مرحبًا صيدلية السلاق،\n' + kind + (med ? ': ' + med : '');
    if (note) msg += '\n' + note;
    if (name) msg += '\n— ' + name;
    return { msg, med };
  };
  const renderBubble = () => {
    bubbleText.textContent = buildMsg().msg;
    bubble.classList.remove('bump'); void bubble.offsetWidth; bubble.classList.add('bump');
    setTimeout(() => bubble.classList.remove('bump'), 200);
  };
  if (form) {
    form.addEventListener('input', renderBubble);
    renderBubble();
    form.addEventListener('submit', e => {
      e.preventDefault();
      const { msg, med } = buildMsg();
      const field = $('#f-med').closest('.field');
      const out = $('.form-msg');
      if (!med) {
        field.classList.add('err');
        out.textContent = 'اكتب اسم الدواء أولًا، ثم اضغط إرسال.';
        $('#f-med').focus();
        return;
      }
      field.classList.remove('err');
      out.textContent = '';
      window.open('https://wa.me/' + PHONE + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
    });
  }

  /* ---------- الأسئلة: فتح وإغلاق بحركة ---------- */
  $$('.faq__list details').forEach(d => {
    const s = $('summary', d), a = $('.faq__a', d);
    s.addEventListener('click', e => {
      if (reduced || !window.gsap) return;
      e.preventDefault();
      if (d.open) {
        gsap.to(a, { height: 0, duration: .45, ease: 'power3.inOut', onComplete: () => { d.open = false; a.style.height = ''; } });
      } else {
        d.open = true;
        gsap.fromTo(a, { height: 0 }, { height: a.scrollHeight, duration: .55, ease: 'power3.out', onComplete: () => a.style.height = '' });
      }
    });
  });

  /* ---------- قائمة الجوال ---------- */
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      menu.hidden = false;
      if (window.gsap && !reduced) {
        gsap.fromTo(menu, { clipPath: 'circle(0% at 92% 4%)' }, { clipPath: 'circle(150% at 92% 4%)', duration: .8, ease: 'power3.inOut' });
        gsap.fromTo($$('.menu__links i'), { yPercent: 110 }, { yPercent: 0, duration: .8, stagger: .06, delay: .25, ease: 'power4.out' });
      } else menu.style.clipPath = 'none';
      lenis && lenis.stop();
    } else {
      const done = () => { menu.hidden = true; };
      if (window.gsap && !reduced) gsap.to(menu, { clipPath: 'circle(0% at 92% 4%)', duration: .6, ease: 'power3.inOut', onComplete: done });
      else done();
      lenis && lenis.start();
    }
  };
  let lenis = null;
  burger && burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('#menu a[href^="#"]').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); } });

  /* ---------- الرأس: يختفي عند النزول ويظهر عند الصعود ---------- */
  const header = $('.top'), fab = $('.fab'), bar = $('.progress span');
  let lastY = 0;
  const onScroll = y => {
    const max = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle('is-solid', y > 40);
    header.classList.toggle('is-hidden', y > lastY && y > 300 && burger.getAttribute('aria-expanded') !== 'true');
    fab.classList.toggle('show', y > innerHeight * .7);
    if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    shared.hero = Math.min(1, Math.max(0, y / innerHeight));
    lastY = y;
  };
  addEventListener('scroll', () => onScroll(scrollY), { passive: true });
  onScroll(scrollY);

  // تمييز الرابط النشط في القائمة
  const links = $$('.nav a');
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => io.observe(s));

  /* ---------- تتبّع الماوس (للمشهد والمؤشر) ---------- */
  addEventListener('pointermove', e => {
    shared.mouse.x = (e.clientX / innerWidth) * 2 - 1;
    shared.mouse.y = -(e.clientY / innerHeight) * 2 + 1;
  }, { passive: true });

  /* ======== كل ما يلي يحتاج GSAP؛ بدونها يبقى الموقع كاملًا وثابتًا ======== */
  const boot = () => {
    if (!window.gsap || !window.ScrollTrigger) {
      root.classList.add('reduced');
      $('.loader') && $('.loader').remove();
      shared.ready = true;
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    if (reduced) {
      $('.loader').remove();
      shared.ready = true;
      return;
    }

    /* التمرير الناعم */
    if (window.Lenis) {
      lenis = new Lenis({ duration: 1.15, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        const t = id.length > 1 && $(id);
        if (!t) return;
        e.preventDefault();
        lenis.scrollTo(t, { offset: id === '#hero' ? 0 : -80, duration: 1.4 });
      }));
    }

    /* شاشة التحميل ثم دخول الواجهة */
    const loader = $('.loader');
    const count = { v: 0 };
    const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
    intro
      .to(count, { v: 100, duration: 1.2, ease: 'power2.inOut', onUpdate: () => $('.loader .num').textContent = Math.round(count.v) })
      .to('.loader__mark span:first-child', { scaleX: 1, duration: .5, ease: 'power3.inOut' }, 0.1)
      .to('.loader__mark span:last-child', { scaleY: 1, duration: .5, ease: 'power3.inOut' }, 0.45)
      .to('.loader__mark', { scale: 30, opacity: 0, duration: .9, ease: 'power3.in' }, 1.15)
      .to(loader, { opacity: 0, duration: .5, onStart: () => { loader.classList.add('done'); shared.ready = true; }, onComplete: () => loader.remove() }, 1.55)
      .from('.hero__title .w>i', { yPercent: 110, duration: 1.2, stagger: .09 }, 1.6)
      .to('.hero .reveal-line', { opacity: 1, y: 0, duration: 1, stagger: .12 }, 1.85)
      .from('.top__in', { y: -40, opacity: 0, duration: 1 }, 1.9);

    /* الواجهة تتحرك مع التمرير */
    gsap.to('.hero__in', {
      yPercent: -18, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

    /* عناوين الأقسام تظهر كلمة بكلمة */
    $$('[data-split]').forEach(el => {
      if (el.closest('.hero')) return;
      gsap.from($$('.w>i', el), {
        yPercent: 110, duration: 1.1, stagger: .08, ease: 'power4.out',
        scrollTrigger: { trigger: el, start: 'top 85%' }
      });
    });

    /* الرسالة: الكلمات تضيء مع التمرير */
    const mws = $$('.manifesto__text .mw');
    ScrollTrigger.create({
      trigger: '.manifesto__text', start: 'top 80%', end: 'bottom 45%', scrub: true,
      onUpdate: self => {
        const n = self.progress * mws.length;
        mws.forEach((w, i) => w.style.opacity = Math.min(1, Math.max(.14, n - i + .14)));
      }
    });

    /* بطاقات الخدمات تدخل متتابعة */
    gsap.from('.bento .card', {
      y: 80, rotateX: -12, opacity: 0, duration: 1.1, stagger: .1, ease: 'power3.out',
      scrollTrigger: { trigger: '.bento', start: 'top 80%' }
    });

    /* إمالة ثلاثية الأبعاد + ضوء يتبع الماوس */
    if (fine) $$('.tilt').forEach(card => {
      const rx = gsap.quickTo(card, 'rotateX', { duration: .6, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotateY', { duration: .6, ease: 'power3' });
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', px * 100 + '%');
        card.style.setProperty('--my', py * 100 + '%');
        rx((.5 - py) * 10); ry((px - .5) * 12);
      });
      card.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });

    /* كيف تطلب: تمرير أفقي مثبّت على الشاشات الكبيرة */
    const mm = gsap.matchMedia();
    mm.add('(min-width: 701px)', () => {
      const tr = $('.how__track');
      const dist = () => Math.max(0, tr.scrollWidth - innerWidth);
      const tl = gsap.timeline({
        scrollTrigger: { trigger: '.how', start: 'top top', end: () => '+=' + (dist() + innerHeight * .4), pin: true, scrub: 1, invalidateOnRefresh: true }
      });
      // الاتجاه من اليمين لليسار: نحرك المسار نحو اليمين
      tl.to(tr, { x: () => dist(), ease: 'none' }, 0)
        .to('.how__bar span', { scaleX: 1, ease: 'none' }, 0);
      $$('.step').forEach((s, i) => {
        tl.from($('.step__art', s), { scale: .6, opacity: 0, duration: .15 }, i * .25);
      });
      tl.from('.check path', { strokeDasharray: 40, strokeDashoffset: 40, duration: .2 }, .3);
    });
    mm.add('(max-width: 700px)', () => {
      gsap.from('.step', { y: 60, opacity: 0, stagger: .15, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.how__track', start: 'top 85%' } });
    });

    /* معاينة المحادثة تطفو قليلًا */
    gsap.fromTo('.chat', { y: 80, rotate: -6 }, { y: -30, rotate: 2, ease: 'none', scrollTrigger: { trigger: '.ask', start: 'top bottom', end: 'bottom top', scrub: true } });

    /* الخريطة: تكبير ودخول الدبوس */
    gsap.from('.map', { clipPath: 'inset(20% 20% 20% 20% round 40px)', duration: 1.4, ease: 'power3.inOut', scrollTrigger: { trigger: '.map', start: 'top 80%' } });
    gsap.from('.map__pin', { y: -120, opacity: 0, duration: 1, ease: 'bounce.out', delay: .6, scrollTrigger: { trigger: '.map', start: 'top 80%' } });
    gsap.from('.map__roads path', { strokeDasharray: 900, strokeDashoffset: 900, duration: 2, stagger: .1, ease: 'power2.out', scrollTrigger: { trigger: '.map', start: 'top 80%' } });

    /* التذييل: يظهر من تحت المحتوى */
    gsap.from('.foot__in', { yPercent: -35, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    gsap.from('.foot__big', { scale: .7, opacity: 0, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: '.foot', start: 'top 60%' } });

    /* الأزرار المغناطيسية */
    if (fine) $$('.magnetic').forEach(btn => {
      const x = gsap.quickTo(btn, 'x', { duration: .5, ease: 'power3' });
      const y = gsap.quickTo(btn, 'y', { duration: .5, ease: 'power3' });
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * .3);
        y((e.clientY - r.top - r.height / 2) * .4);
      });
      btn.addEventListener('pointerleave', () => { x(0); y(0); });
    });

    /* المؤشر المخصص */
    const cur = $('.cursor');
    if (fine && cur) {
      const dot = $('.cursor__dot'), ring = $('.cursor__ring'), label = $('.cursor__ring em');
      const dx = gsap.quickTo(dot, 'x', { duration: .1 }), dy = gsap.quickTo(dot, 'y', { duration: .1 });
      const rx = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3' });
      addEventListener('pointermove', e => { cur.style.opacity = 1; cur.dataset.moved = 1; dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
      document.addEventListener('pointerover', e => {
        const t = e.target.closest('[data-cursor]');
        const l = e.target.closest('a,button,label,summary');
        cur.classList.toggle('is-label', !!t);
        cur.classList.toggle('is-link', !t && !!l);
        if (t) label.textContent = t.dataset.cursor;
      });
      document.addEventListener('pointerleave', () => gsap.to(cur, { opacity: 0 }));
      document.addEventListener('pointerenter', () => cur.dataset.moved && gsap.to(cur, { opacity: 1 }));
    }

    addEventListener('load', () => ScrollTrigger.refresh());
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
