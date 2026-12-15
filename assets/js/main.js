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
    const send = $('#send');
    const syncHref = () => { send.href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(buildMsg().msg); };
    form.addEventListener('input', syncHref);
    syncHref();
    // الزر رابط حقيقي إلى واتساب؛ نتحقق فقط من اسم الدواء قبل فتحه
    send.addEventListener('click', e => {
      const field = $('#f-med').closest('.field');
      const out = $('.form-msg');
      if (!buildMsg().med) {
        e.preventDefault();
        field.classList.add('err');
        out.textContent = 'اكتب اسم الدواء أولًا، ثم اضغط إرسال.';
        $('#f-med').focus();
        return;
      }
      field.classList.remove('err');
      out.textContent = '';
    });
    form.addEventListener('submit', e => { e.preventDefault(); send.click(); });
  }

  /* ---------- الأسئلة: فتح وإغلاق بحركة ---------- */
  $$('.faq__list details').forEach(d => {
    const s = $('summary', d), a = $('.faq__a', d);
    s.addEventListener('click', e => {
      if (reduced || !window.gsap) return;
      e.preventDefault();
      if (d.open) {
        gsap.to(a, { height: 0, duration: .45, ease: 'expo.inOut', onComplete: () => { d.open = false; a.style.height = ''; } });
      } else {
        d.open = true;
        gsap.fromTo(a, { height: 0 }, { height: a.scrollHeight, duration: .55, ease: 'expo.out', onComplete: () => a.style.height = '' });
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
        gsap.fromTo(menu, { clipPath: 'circle(0% at 92% 4%)' }, { clipPath: 'circle(150% at 92% 4%)', duration: .8, ease: 'expo.inOut' });
        gsap.fromTo($$('.menu__links i'), { yPercent: 110 }, { yPercent: 0, duration: .8, stagger: .06, delay: .25, ease: 'expo.out' });
      } else menu.style.clipPath = 'none';
      lenis && lenis.stop();
    } else {
      const done = () => { menu.hidden = true; };
      if (window.gsap && !reduced) gsap.to(menu, { clipPath: 'circle(0% at 92% 4%)', duration: .6, ease: 'expo.inOut', onComplete: done });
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
    fab.classList.toggle('over-foot', y > max - innerHeight * .6);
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

  /* ---------- الشعار ---------- */
  const FALLBACK_LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none"><circle cx="60" cy="60" r="54" stroke="#fff" stroke-width="3"/><g transform="rotate(45 60 60)"><path d="M38 60V38a22 22 0 0 1 44 0v22z" fill="#F96B16" stroke="#F96B16" stroke-width="3"/><path d="M38 60v22a22 22 0 0 0 44 0V60z" stroke="#fff" stroke-width="3"/></g></svg>';
  // نُبقي فقط عناصر الرسم الآمنة من ملف الشعار قبل إدراجه
  function sanitizeSvg(text) {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const svg = doc.querySelector('svg');
    if (!svg) return '';
    const safe = /^(svg|g|path|circle|rect|line|polyline|polygon|ellipse|defs|lineargradient|radialgradient|stop|clippath|mask|use|title|desc|style)$/i;
    [...svg.querySelectorAll('*')].forEach(n => {
      if (!safe.test(n.localName)) { n.parentNode && n.parentNode.replaceChild(doc.createTextNode(''), n); return; }
      [...n.attributes].forEach(a => {
        if (/^on/i.test(a.name) || /javascript:/i.test(a.value)) n.removeAttribute(a.name);
      });
    });
    return new XMLSerializer().serializeToString(svg);
  }

  /* ---------- الأدوية والمنتجات (من assets/js/products.js) ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const ICONS = {
    meds: '<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="36" rx="8"/><circle class="a" cx="22" cy="26" r="5"/><circle cx="42" cy="26" r="5"/><circle cx="22" cy="40" r="5"/><circle class="a" cx="42" cy="40" r="5"/></svg>',
    kids: '<svg viewBox="0 0 64 64"><path d="M26 6h12v8H26z"/><path d="M24 14h16l4 10v30a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V24z"/><path class="a" d="M20 36h24v10H20z"/></svg>',
    skin: '<svg viewBox="0 0 64 64"><path d="M20 8h24l-2 40H22z"/><rect class="a" x="24" y="48" width="16" height="9" rx="2"/><path d="M26 20h12"/></svg>',
    vitamins: '<svg viewBox="0 0 64 64"><rect class="a" x="18" y="8" width="28" height="10" rx="3"/><rect x="14" y="18" width="36" height="40" rx="8"/><path d="M24 34h16M24 42h10"/></svg>',
    supplies: '<svg viewBox="0 0 64 64"><rect x="10" y="12" width="44" height="40" rx="10"/><rect x="18" y="20" width="28" height="12" rx="3"/><circle class="a" cx="32" cy="42" r="4"/></svg>'
  };
  const grid = $('#shop-grid'), tabs = $('.tabs');
  if (grid && window.PRODUCTS) {
    const cats = window.CATEGORIES || {};
    grid.innerHTML = window.PRODUCTS.map(p => {
      const img = p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : (ICONS[p.cat] || ICONS.meds);
      const msg = 'مرحبًا صيدلية السلاق،\nهل يتوفر: ' + p.name + '؟';
      return `<li class="prod" data-cat="${esc(p.cat)}">
        <div class="prod__img" aria-hidden="true">${img}</div>
        <span class="prod__cat">${esc(cats[p.cat] || '')}</span>
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.note || '')}</p>
        <a class="prod__cta" href="https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">اطلب عبر واتساب</a>
      </li>`;
    }).join('');
    const used = Object.keys(cats).filter(k => window.PRODUCTS.some(p => p.cat === k));
    tabs.insertAdjacentHTML('beforeend', [['all', 'الكل'], ...used.map(k => [k, cats[k]])]
      .map(([k, label], i) => `<button type="button" role="tab" data-cat="${esc(k)}" aria-selected="${i === 0}">${esc(label)}</button>`).join(''));
    const pill = $('.tabs__pill');
    const movePill = () => {
      const b = $('button[aria-selected=true]', tabs);
      pill.style.width = b.offsetWidth + 'px';
      pill.style.transform = `translateX(${b.offsetLeft}px)`;
    };
    requestAnimationFrame(movePill);
    addEventListener('resize', movePill);
    if (document.fonts) document.fonts.ready.then(movePill);
    tabs.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn || btn.getAttribute('aria-selected') === 'true') return;
      $$('button', tabs).forEach(b => b.setAttribute('aria-selected', b === btn));
      movePill();
      const cat = btn.dataset.cat, items = $$('.prod', grid);
      const apply = () => items.forEach(li => { li.hidden = !(cat === 'all' || li.dataset.cat === cat); });
      if (window.Flip && window.gsap && !reduced) {
        // ننهي حركة الدخول قبل الفلترة حتى لا تعلق البطاقات في منتصفها
        gsap.killTweensOf(items);
        gsap.set(items, { clearProps: 'transform,opacity' });
        const state = Flip.getState(items);
        apply();
        Flip.from(state, { duration: .8, ease: 'expo.inOut', stagger: .02, absolute: true,
          onEnter: els => gsap.fromTo(els, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out', delay: .2 }),
          onLeave: els => gsap.to(els, { opacity: 0, y: -12, duration: .35, ease: 'expo.in' }),
          onComplete: () => { if (window.ScrollTrigger) ScrollTrigger.refresh(); } });
      } else apply();
    });
    // أسهم لوحة المفاتيح بين التصنيفات
    tabs.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const bs = $$('button', tabs), i = bs.indexOf(document.activeElement);
      if (i < 0) return;
      const next = bs[(i + (e.key === 'ArrowLeft' ? 1 : -1) + bs.length) % bs.length];
      next.focus(); next.click();
    });
  }

  /* ======== كل ما يلي يحتاج GSAP؛ بدونها يبقى الموقع كاملًا وثابتًا ======== */
  const boot = () => {
    if (!window.gsap || !window.ScrollTrigger) {
      root.classList.add('reduced');
      $('.loader') && $('.loader').remove();
      shared.ready = true;
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    if (window.Flip) gsap.registerPlugin(Flip);

    if (reduced) {
      $('.loader').remove();
      shared.ready = true;
      return;
    }

    /* التمرير الناعم */
    if (window.Lenis) {
      lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: .9 });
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

    /* شاشة البداية: الشعار يرتسم خطًّا خطًّا، ثم يفتح الموقع */
    const loader = $('.loader');
    const holder = $('.loader__logo');
    const enterSite = () => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.to('.loader__in', { y: -30, opacity: 0, duration: .8, ease: 'expo.in' })
        .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut',
          onStart: () => { loader.classList.add('done'); shared.ready = true; },
          onComplete: () => loader.remove() }, '-=.25')
        .from('.hero__title .w>i', { yPercent: 110, duration: 1.4, stagger: .1 }, '-=.55')
        .to('.hero .reveal-line', { opacity: 1, y: 0, duration: 1.3, stagger: .1 }, '<.25')
        .from('.top__in', { y: -30, opacity: 0, duration: 1.1 }, '<.1');
    };
    const drawLogo = svgText => {
      holder.innerHTML = sanitizeSvg(svgText);
      const svg = $('svg', holder);
      if (!svg) return enterSite();
      svg.removeAttribute('width'); svg.removeAttribute('height');
      const vb = (svg.getAttribute('viewBox') || '0 0 100 100').split(/[\s,]+/).map(Number);
      const sw = Math.max(vb[2], vb[3]) / 70;
      const shapes = $$('path,circle,rect,line,polyline,polygon,ellipse', svg);
      const fills = [], strokes = [];
      shapes.forEach(el => {
        const cs = getComputedStyle(el);
        const hasFill = cs.fill !== 'none' && cs.fillOpacity !== '0';
        const hasStroke = cs.stroke !== 'none';
        let len = 0; try { len = el.getTotalLength(); } catch (e) { len = 400; }
        if (!hasStroke) { el.style.stroke = hasFill ? cs.fill : '#fff'; el.style.strokeWidth = sw; el.dataset.tempStroke = 1; }
        el.style.strokeDasharray = len; el.style.strokeDashoffset = len;
        if (hasFill) { el.style.fillOpacity = 0; fills.push(el); }
        strokes.push(el);
      });
      const n = strokes.length;
      const tl = gsap.timeline({ onComplete: enterSite });
      tl.to(strokes, { strokeDashoffset: 0, duration: 1.5, ease: 'expo.inOut', stagger: Math.min(.18, 1 / Math.max(1, n)) })
        .to(fills, { fillOpacity: 1, duration: .8, ease: 'expo.out' }, '-=.45')
        .to(strokes.filter(el => el.dataset.tempStroke), { strokeOpacity: 0, duration: .6 }, '<')
        .to('.loader__name', { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, '-=.7')
        .to({}, { duration: .35 });
    };
    // نقرأ الشعار من ملفه، وإن تعذّر ذلك نستعمل الشعار المؤقت المدمج
    fetch('assets/img/logo.svg').then(r => r.ok ? r.text() : Promise.reject()).then(drawLogo).catch(() => drawLogo(FALLBACK_LOGO));

    /* الواجهة تتحرك مع التمرير */
    gsap.to('.hero__in', {
      yPercent: -18, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

    /* عناوين الأقسام تظهر كلمة بكلمة */
    $$('[data-split]').forEach(el => {
      if (el.closest('.hero')) return;
      gsap.from($$('.w>i', el), {
        yPercent: 110, duration: 1.1, stagger: .08, ease: 'expo.out',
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
      y: 48, opacity: 0, duration: 1.4, stagger: .08, ease: 'expo.out',
      scrollTrigger: { trigger: '.bento', start: 'top 80%' }
    });

    gsap.from('.prod', {
      y: 48, opacity: 0, duration: 1.4, stagger: .06, ease: 'expo.out',
      scrollTrigger: { trigger: '.shop__grid', start: 'top 82%', once: true }
    });

    /* إمالة ثلاثية الأبعاد + ضوء يتبع الماوس */
    if (fine) $$('.tilt').forEach(card => {
      const rx = gsap.quickTo(card, 'rotateX', { duration: .9, ease: 'expo.out' });
      const ry = gsap.quickTo(card, 'rotateY', { duration: .9, ease: 'expo.out' });
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', px * 100 + '%');
        card.style.setProperty('--my', py * 100 + '%');
        rx((.5 - py) * 4); ry((px - .5) * 5);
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
      gsap.from('.step', { y: 60, opacity: 0, stagger: .15, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: '.how__track', start: 'top 85%' } });
    });

    /* معاينة المحادثة تطفو قليلًا */
    gsap.fromTo('.chat', { y: 40, rotate: -3 }, { y: -20, rotate: 0, ease: 'none', scrollTrigger: { trigger: '.ask', start: 'top bottom', end: 'bottom top', scrub: true } });

    /* الخريطة: تكبير ودخول الدبوس */
    gsap.from('.map', { clipPath: 'inset(12% 12% 12% 12% round 40px)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: '.map', start: 'top 80%' } });
    gsap.from('.map__pin', { y: -24, opacity: 0, duration: 1.2, ease: 'expo.out', delay: .5, scrollTrigger: { trigger: '.map', start: 'top 80%' } });

    /* التذييل: يظهر من تحت المحتوى */
    gsap.from('.foot__in', { yPercent: -25, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    /* الأزرار المغناطيسية */
    if (fine) $$('.magnetic').forEach(btn => {
      const x = gsap.quickTo(btn, 'x', { duration: .8, ease: 'expo.out' });
      const y = gsap.quickTo(btn, 'y', { duration: .8, ease: 'expo.out' });
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * .18);
        y((e.clientY - r.top - r.height / 2) * .22);
      });
      btn.addEventListener('pointerleave', () => { x(0); y(0); });
    });


    addEventListener('load', () => ScrollTrigger.refresh());
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
