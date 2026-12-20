// برنامج صيدلية السلاق على ويندوز
// كل ملفات البرنامج محفوظة جوا التطبيق (مجلد app)، فبيفتح بدون نت.
// النت بس للمزامنة مع قاعدة البيانات ورسائل واتساب.
const { app, BrowserWindow, protocol, net, session, shell, Menu } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, 'app');
const HOME = 'app://sallaq/index.html';
const SMOKE = process.env.SALLAQ_SMOKE === '1';

// عنوان ثابت للبرنامج عشان البيانات تضل محفوظة بين التحديثات
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
]);
app.userAgentFallback = app.userAgentFallback + ' SallaqDesktop';

if (!SMOKE && !app.requestSingleInstanceLock()) app.quit();

let win = null;
function createWindow() {
  win = new BrowserWindow({
    width: 1366, height: 860, show: false, title: 'صيدلية السلاق',
    backgroundColor: '#F4F6F9', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false }
  });
  win.once('ready-to-show', () => { if (!SMOKE) { win.maximize(); win.show(); } });
  // الروابط الخارجية (واتساب، رسائل) بتفتح بالمتصفح أو التطبيق الخاص فيها
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith('app://')) shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) { e.preventDefault(); shell.openExternal(url).catch(() => {}); }
  });
  win.on('page-title-updated', e => e.preventDefault());
  win.loadURL(HOME);
  if (SMOKE) smoke();
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  protocol.handle('app', req => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (!p || p === '/') p = '/index.html';
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) return new Response('', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  // الكاميرا مسموحة لمسح الباركود، وما في طلب إذن كل مرة
  const allow = new Set(['media', 'clipboard-sanitized-write', 'fullscreen']);
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(allow.has(perm)));
  session.defaultSession.setPermissionCheckHandler((wc, perm) => allow.has(perm));
  if (SMOKE) {
    // بالفحص الآلي: نقطع النت كله، عشان نتأكد إنه البرنامج بيشتغل بدونه
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => cb({ cancel: true }));
  }
  Menu.setApplicationMenu(null);
  createWindow();
});
app.on('window-all-closed', () => app.quit());

// فحص آلي بيشتغل بس بالبناء على جيت هب: بيفتح البرنامج بدون نت وبيتأكد من الأساسيات
function smoke() {
  const fail = m => { console.log('SMOKE FAIL ' + m); app.exit(1); };
  setTimeout(() => fail('timeout'), 60000);
  win.webContents.once('did-finish-load', async () => {
    try {
      await new Promise(r => setTimeout(r, 4000));
      const r = await win.webContents.executeJavaScript(`(async()=>{
        const out={title:document.title,nav:document.querySelectorAll('#nav button').length,user:CUR.user&&CUR.user.name,
          font:document.fonts.check('16px Cairo'),secure:isSecureContext,products:products().length};
        go('pos');await new Promise(r=>setTimeout(r,300));
        out.posCam=!!document.getElementById('posCam');
        try{await loadZX();out.zx=!!window.ZXing}catch(e){out.zx='err '+e.message}
        try{const s=await navigator.mediaDevices.getUserMedia({video:true});s.getTracks().forEach(t=>t.stop());out.cam='ok'}catch(e){out.cam=e.name}
        const t0=Date.now();await new Promise(r=>{const req=indexedDB.open('smoke-test',1);req.onupgradeneeded=()=>req.result.createObjectStore('x');req.onsuccess=()=>r()});out.idb=Date.now()-t0;
        return out})()`);
      console.log('SMOKE ' + JSON.stringify(r));
      const ok = r.nav >= 6 && r.font && r.secure && r.posCam && r.zx === true && r.products > 0 && r.cam !== 'NotAllowedError' && r.cam !== 'SecurityError';
      if (!ok) return fail('checks ' + JSON.stringify(r));
      console.log('SMOKE OK');
      app.exit(0);
    } catch (e) { fail(e.message); }
  });
}
