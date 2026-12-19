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
  const FALLBACK_LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 728 728"><path fill="#fff" d="M 235.9 214.5 C 204.4 231, 184.1 255.1, 176.3 285.3 C 173.8 295.1, 174.6 318.9, 177.9 329.5 C 190.2 370.1, 230.6 403, 303.5 432 C 317.6 437.6, 333.9 443.9, 355.6 452.1 C 434.3 481.7, 467.6 504.5, 488.4 543.2 C 508.7 580.7, 502.7 619, 471.9 649.2 C 416.5 703.5, 315.8 710.9, 232.5 666.8 L 225 662.8 231.4 669 C 253.6 690.5, 293.2 708.7, 333 715.5 C 420 730.5, 512.5 690.3, 552.3 620.3 C 573.5 583, 576.7 536.2, 560.6 499.9 C 537.3 447.5, 486.4 412.1, 389 380.5 C 300.2 351.7, 257.7 328.9, 237.6 299.1 C 219.7 272.7, 222 238.9, 243.3 213.9 C 247.6 208.9, 246.5 209, 235.9 214.5"/><path fill="#F67624" d="M 169.2 458.4 C 142.7 525.5, 167.6 596, 232.7 638.4 C 270.6 663.1, 318.3 672.9, 362.2 665 C 410.7 656.3, 448.1 626.6, 458.2 589 C 460.4 580.8, 460.7 557.5, 458.7 551.5 C 457.9 549.3, 457.2 546.9, 456.9 546.2 C 456.7 545.4, 454.9 547.2, 452.7 550.4 C 447.8 557.8, 435.7 570.1, 427 576.5 C 341.9 640, 211 595.3, 180.9 492.3 C 177.8 481.8, 174.5 462.5, 174.5 454.9 C 174.5 451.7, 174.1 449, 173.7 449 C 173.3 449, 171.3 453.2, 169.2 458.4"/><path fill="#fff" d="M 317.5 188.5 C 312.3 189.2, 304.6 190.7, 300.5 191.7 L 293 193.5 299 193.7 C 340.5 195.4, 363 199.6, 397.9 212 C 440.4 227, 480.3 255.8, 504.6 288.9 C 515 303, 502.1 274.7, 490.2 257.1 C 460.4 213.4, 409.5 188.7, 346.5 187.4 C 333.3 187.2, 323.9 187.5, 317.5 188.5"/><path fill="#fff" d="M 183.7 20.2 C 177.8 39.3, 177 44.5, 177 68 C 177 85, 177.4 91.3, 178.8 98 C 187.2 137.1, 208.1 165.9, 238.3 179.7 C 246.6 183.5, 262.7 188, 268 188 L 271.2 188 270.4 183.3 C 269.9 180.6, 267.6 172.7, 265.3 165.5 C 261.3 153.2, 257.9 146, 237.8 107 C 230.7 93.2, 228.1 87, 229.3 87 C 231 87, 247.1 101.8, 253.4 109.1 C 266.6 124.7, 278.8 148.3, 283.8 167.9 L 286.1 177.3 290.4 171.9 C 317.3 138.2, 310.3 96.9, 272 63.8 C 258.2 51.8, 208.3 20.2, 187.4 10.2 C 187.1 10.1, 185.4 14.6, 183.7 20.2"/><path fill="#fff" d="M 474.5 49.7 C 392.8 53.2, 332 92, 315.6 151.1 C 312.7 161.5, 312.7 161.4, 320 154.7 C 351 126.1, 396.4 105.8, 436.5 102.5 C 447 101.6, 446.5 102.1, 430.5 109 C 398 122.9, 370.1 139.9, 349.3 158.4 C 340.6 166.1, 329.5 177.7, 329.5 178.9 C 329.5 179.3, 334.6 179.3, 340.7 179.2 C 361.2 178.6, 381.1 181.7, 402.6 189.1 L 411.2 192 419.1 189.6 C 437.2 184.1, 445.7 179.7, 462.1 167.4 C 474.1 158.5, 485.6 146.9, 496.2 133.2 C 499.9 128.4, 507.8 119.3, 513.8 113 C 526.5 99.7, 531.1 93.3, 537.1 80.6 C 541.1 72.2, 545.5 58.7, 545.5 55 C 545.5 52.2, 498.1 48.6, 474.5 49.7"/></svg>';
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
    const qIn = $('#shop-q'), more = $('#shop-more'), empty = $('#shop-empty'), note = $('.shop__note');
    const PAGE = 12;
    let cat = 'all', q = '', limit = PAGE;
    const norm = t => String(t || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652]/g, '');
    const money = v => (Math.round(v * 100) / 100).toLocaleString('ar-EG') + ' ₪';
    const card = p => {
      const cats = window.CATEGORIES || {};
      const img = p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : (ICONS[p.icon || p.cat] || ICONS.meds);
      const live = p.avail !== undefined;
      const msg = 'مرحبًا صيدلية السلاق،\n' + (live && !p.avail ? 'متى بيتوفر: ' : 'هل يتوفر: ') + p.name + '؟';
      const meta = live ? `<div class="prod__meta"><span class="prod__stock ${p.avail ? 'on' : 'off'}">${p.avail ? 'متوفر' : 'غير متوفر حاليًا'}</span>${p.price ? `<b>${money(p.price)}${p.unit ? ` <small>لل${esc(p.unit)}</small>` : ''}</b>` : ''}</div>` : '';
      return `<li class="prod${live && !p.avail ? ' is-out' : ''}" data-cat="${esc(p.cat)}">
        <div class="prod__img" aria-hidden="true">${img}</div>
        <span class="prod__cat">${esc(cats[p.cat] || '')}${p.rx ? ' • بوصفة طبية' : ''}</span>
        <h3>${esc(p.name)}</h3>
        ${p.note ? `<p>${esc(p.note)}</p>` : ''}
        ${meta}
        <a class="prod__cta" href="https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${live && !p.avail ? 'اسألنا متى بيتوفر' : 'اطلب عبر واتساب'}</a>
      </li>`;
    };
    const pill = $('.tabs__pill');
    const movePill = () => {
      const b = $('button[aria-selected=true]', tabs);
      if (!b) return;
      pill.style.width = b.offsetWidth + 'px';
      pill.style.transform = `translateX(${b.offsetLeft}px)`;
    };
    const buildTabs = () => {
      const cats = window.CATEGORIES || {};
      const used = Object.keys(cats).filter(k => window.PRODUCTS.some(p => p.cat === k));
      if (cat !== 'all' && !used.includes(cat)) cat = 'all';
      $$('button', tabs).forEach(b => tabs.removeChild(b));
      tabs.insertAdjacentHTML('beforeend', [['all', 'الكل'], ...used.map(k => [k, cats[k]])]
        .map(([k, label]) => `<button type="button" role="tab" data-cat="${esc(k)}" aria-selected="${k === cat}">${esc(label)}</button>`).join(''));
      requestAnimationFrame(movePill);
    };
    const draw = animate => {
      const nq = norm(q.trim());
      const list = window.PRODUCTS.filter(p => (cat === 'all' || p.cat === cat) && (!nq || norm(p.name).includes(nq) || norm(p.note).includes(nq)));
      grid.innerHTML = list.slice(0, limit).map(card).join('');
      if (more) more.hidden = list.length <= limit;
      if (empty) empty.hidden = list.length > 0;
      if (animate && window.gsap && !reduced) gsap.fromTo($$('.prod', grid), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .6, stagger: .03, ease: 'expo.out' });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };
    const syncNote = () => {
      if (!window.SHOP_LIVE) return;
      if (note) note.textContent = 'الأسعار والتوفّر من مخزون الصيدلية مباشرة. اسألنا عن أي دواء مش موجود هنا.';
      const sub = $('#shop .sec-sub'); if (sub) sub.textContent = 'ابحث عن أي دواء أو منتج، وشوف سعره وإذا متوفر عندنا هلأ، واطلبه على واتساب.';
    };
    buildTabs(); draw(false); syncNote();
    addEventListener('resize', movePill);
    if (document.fonts) document.fonts.ready.then(movePill);
    // لما توصل الأصناف من قاعدة بيانات البرنامج
    addEventListener('sallaq:products', () => { limit = PAGE; buildTabs(); draw(true); syncNote(); });
    tabs.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn || btn.getAttribute('aria-selected') === 'true') return;
      $$('button', tabs).forEach(b => b.setAttribute('aria-selected', b === btn));
      movePill();
      cat = btn.dataset.cat; limit = PAGE; draw(true);
    });
    if (qIn) qIn.addEventListener('input', () => { q = qIn.value; limit = PAGE; draw(false); });
    if (more) more.addEventListener('click', () => { limit += PAGE; draw(false); });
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
      lenis = new Lenis({ lerp: .1, smoothWheel: true, wheelMultiplier: 1 });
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
      // التمرير الناعم (Lenis) هو الذي ينعّم الحركة، فنربط المسار بالتمرير مباشرة (scrub: true)
      // ونعطيه مسافة تمرير أطول من مسافة الحركة حتى يتحرك بهدوء.
      const tl = gsap.timeline({
        scrollTrigger: { trigger: '.how', start: 'top top', end: () => '+=' + Math.round(dist() * 1.6 + innerHeight * .5), pin: true, scrub: true, anticipatePin: 1, invalidateOnRefresh: true }
      });
      // الاتجاه من اليمين لليسار: نحرك المسار نحو اليمين
      tl.to(tr, { x: () => dist(), ease: 'none', force3D: true }, 0)
        .to('.how__bar span', { scaleX: 1, ease: 'none' }, 0);
      // البطاقات تظهر كاملة مرة واحدة عند الوصول للقسم، بنفس حركة باقي الأقسام
      gsap.from('.step', { y: 48, opacity: 0, duration: 1.4, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.how', start: 'top 70%', once: true } });
    });
    mm.add('(max-width: 700px)', () => {
      gsap.from('.step', { y: 60, opacity: 0, stagger: .15, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: '.how__track', start: 'top 85%' } });
    });

    /* معاينة المحادثة تطفو قليلًا */
    // على الجوال لا نحرّك المحادثة حتى لا تنزل فوق العنوان
    mm.add('(min-width: 901px)', () => {
      gsap.fromTo('.chat', { y: 40, rotate: -3 }, { y: -20, rotate: 0, ease: 'none', scrollTrigger: { trigger: '.ask', start: 'top bottom', end: 'bottom top', scrub: true } });
    });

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


    // نعيد حساب المواضع بعد تحميل الخطوط والصور حتى لا يقفز القسم المثبّت
    addEventListener('load', () => ScrollTrigger.refresh());
    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
