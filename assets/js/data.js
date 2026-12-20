/* =========================================================
   ربط الموقع بقاعدة بيانات برنامج الصيدلية
   ---------------------------------------------------------
   الأصناف وأسعارها وتوفّرها بتيجي من نفس قاعدة البيانات اللي
   بيشتغل عليها برنامج الكاشير والمخزون، فما في داعي تعدّل هون.

   الرابط والمفتاح تحت هم لقاعدة بيانات الصيدلية على Supabase،
   ونفسهم اللي بالبرنامج.
   المفتاح العام آمن بالموقع: بيقدر يقرأ بس قائمة الأصناف
   (الاسم والسعر وإذا متوفر)، وما بيشوف أسعار الشراء ولا المبيعات.

   لحد ما تنضاف أصناف من البرنامج، الموقع بيعرض الأمثلة اللي بملف products.js.
   ========================================================= */
window.SALLAQ_DB = {
  url: 'https://rsitpdntuuclvuoxipaf.supabase.co',
  anonKey: 'sb_publishable_qPSuuzn5KG_mVHoF-Aksfg_cppEMOZU'   // المفتاح العام (publishable)، آمن بالموقع
};

(() => {
  const cfg = window.SALLAQ_DB || {};
  if (!cfg.url || !cfg.anonKey) return;

  // نفس تصنيفات البرنامج وبنفس الترتيب
  const PROGRAM_CATS = ['مسكنات وخافض حرارة', 'مضادات حيوية', 'أمراض مزمنة', 'جهاز هضمي', 'حساسية وتنفس',
    'فيتامينات ومكملات', 'أطفال ورضع', 'عناية وتجميل', 'مستلزمات وأجهزة', 'أدوية جلدية', 'أخرى'];
  // شكل الأيقونة لكل تصنيف
  const ICON_OF = { 5: 'vitamins', 6: 'kids', 7: 'skin', 8: 'supplies', 9: 'skin' };
  const KEY = 'sallaq-shop-v1';

  const toList = rows => rows.filter(r => r && r.name).map(r => {
    const c = Number.isInteger(r.category) && PROGRAM_CATS[r.category] ? r.category : 10;
    return {
      name: r.name, cat: 'c' + c, icon: ICON_OF[c] || 'meds',
      note: r.note || r.type || '', price: r.price == null ? null : +r.price, unit: r.unit || '',
      avail: !!r.in_stock, rx: !!r.rx
    };
  }).sort((a, b) => (b.avail - a.avail) || a.name.localeCompare(b.name, 'ar'));
  const apply = (rows, live) => {
    const list = toList(rows);
    if (!list.length) return false;
    const cats = {};
    PROGRAM_CATS.forEach((n, i) => { if (list.some(p => p.cat === 'c' + i)) cats['c' + i] = n; });
    window.PRODUCTS = list; window.CATEGORIES = cats; window.SHOP_LIVE = live;
    return true;
  };

  // آخر نسخة محفوظة بالمتصفح عشان تطلع الأصناف فورًا
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Date.now() - saved.at < 3 * 864e5) apply(saved.rows, true);
  } catch (e) {}

  const ctl = new AbortController();
  setTimeout(() => ctl.abort(), 8000);
  fetch(cfg.url.replace(/\/+$/, '') + '/rest/v1/website_products?select=name,type,category,price,unit,in_stock,note,rx&order=name', {
    // المفتاح القديم (anon) بينبعت كمان كـ Authorization، والجديد (publishable) بس كـ apikey
    headers: Object.assign({ apikey: cfg.anonKey }, /^eyJ/.test(cfg.anonKey) ? { Authorization: 'Bearer ' + cfg.anonKey } : {}), signal: ctl.signal
  }).then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(rows => {
      if (!Array.isArray(rows) || !apply(rows, true)) return;
      try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), rows })); } catch (e) {}
      dispatchEvent(new Event('sallaq:products'));
    })
    .catch(() => { /* بنضل على آخر نسخة أو على الأمثلة */ });
})();
