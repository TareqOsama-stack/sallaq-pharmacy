// بيتصل بالبرنامج جوا التطبيق وبيفحص: فتح بدون نت، الكاميرا، والمسح ٥ مرات بدون تعليق
const WebSocket = require('ws');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let list = [];
  for (let i = 0; i < 20 && !list.length; i++) {
    try { list = (await (await fetch('http://127.0.0.1:9222/json/list')).json()).filter(t => t.url.includes('appassets')); } catch (e) {}
    if (!list.length) await sleep(1500);
  }
  if (!list.length) { console.log('FAIL no page'); process.exit(1); }
  const ws = new WebSocket(list[0].webSocketDebuggerUrl);
  await new Promise(r => ws.on('open', r));
  let id = 0; const wait = {};
  ws.on('message', m => { const d = JSON.parse(m); if (wait[d.id]) { wait[d.id](d); delete wait[d.id]; } });
  const ev = expr => new Promise(r => { const i = ++id; wait[i] = d => r(d.result && d.result.result ? d.result.result.value : d); ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } })); });
  let fails = 0; const ok = (c, m, x) => { console.log((c ? 'OK   ' : 'FAIL ') + m + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); if (!c) fails++; };

  const base = await ev(`({online:navigator.onLine,nav:document.querySelectorAll('#mobnav button,#nav button').length,user:CUR.user&&CUR.user.name,products:products().length,font:document.fonts.check('16px Cairo'),secure:isSecureContext,android:IN_ANDROID})`);
  const net = await ev(`fetch('https://www.google.com/generate_204',{mode:'no-cors',cache:'no-store'}).then(()=>'reachable',()=>'blocked')`);
  ok(net === 'blocked', 'the phone really has no internet', net);
  ok(base.nav > 0 && base.products > 0, 'opens with no internet', base);
  ok(base.font, 'Cairo font loaded from inside the app');
  ok(base.secure && base.android, 'secure page with the Android bridge', base);

  // نعد كل محاولة قراءة ونقيس إذا الصفحة بتعلق
  await ev(`(()=>{window.__dec=[];window.__lag=0;let last=performance.now();(function tick(){const n=performance.now();window.__lag=Math.max(window.__lag,n-last-50);last=n;setTimeout(tick,50)})();
    const orig=makeDetector;window.makeDetector=async()=>{const d=await orig();return async v=>{const t=performance.now();const r=await d(v);__dec.push(Math.round(performance.now()-t));return r}};SCAN.det=null;return 1})()`);
  for (let round = 1; round <= 5; round++) {
    await ev(`(()=>{go('pos');document.getElementById('posCam').click();return 1})()`);
    await sleep(round === 1 ? 9000 : 5000);
    const r = await ev(`({open:document.getElementById('scn').open,stream:!!(SCAN.stream&&SCAN.stream.getVideoTracks()[0]&&SCAN.stream.getVideoTracks()[0].readyState==='live'),w:document.getElementById('scV').videoWidth,msg:document.getElementById('scM').hidden?'':document.getElementById('scM').textContent,decodes:__dec.length,lag:Math.round(__lag)})`);
    ok(r.open && r.stream && r.w > 0 && !r.msg, 'scan round ' + round + ': rear camera live', r);
    await ev(`(()=>{document.getElementById('scD').click();return 1})()`);
    await sleep(800);
    const closed = await ev(`({open:document.getElementById('scn').open,stream:!!SCAN.stream})`);
    ok(!closed.open && !closed.stream, 'scan round ' + round + ': closes and turns the camera off', closed);
  }
  const perf = await ev(`(()=>{const d=__dec.slice().sort((a,b)=>a-b);return {decodes:d.length,median:d[Math.floor(d.length/2)],p95:d[Math.floor(d.length*.95)],maxLag:Math.round(__lag)}})()`);
  ok(perf.decodes > 20, 'camera frames are being read', perf);
  ok(perf.maxLag < 1500, 'page never froze while scanning', perf);
  // بيع سريع بدون نت
  const sale = await ev(`(async()=>{st.cart=[];const p=products().find(p=>stockOf(p.id)>0);await addUnit(p.id,sellUnits(p)[0].n);go('pos');const n=all('sale').length;document.getElementById('paid').value='';st.paid='';document.getElementById('sell').click();await new Promise(r=>setTimeout(r,800));return {before:n,after:all('sale').length}})()`);
  ok(sale.after === sale.before + 1, 'a sale saves with no internet', sale);
  console.log(fails ? 'FAILS ' + fails : 'ALL OK');
  ws.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
