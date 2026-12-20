/* مسح الباركود بكاميرا الجوال أو الكمبيوتر
   بيستخدم قارئ المتصفح الجاهز إذا موجود (أسرع)، وإلا مكتبة ZXing المحفوظة جوا البرنامج (بتشتغل بدون نت) */
'use strict';
const SCAN={stream:null,timer:0,stop:true,last:'',lastT:0,det:null,zx:null,cv:null};
// باركود الأدوية: بنقبل EAN/UPC العادي، وكمان الكود المربع (داتا ماتريكس) اللي فيه رقم GTIN
function normCode(raw){let c=String(raw||'').replace(/[\x00-\x1f]/g,m=>m==='\x1d'?'|':'').trim();
 const m=c.match(/^(?:\]d2)?01(\d{14})/);if(m)c=m[1];
 if(/^0\d{13}$/.test(c))c=c.slice(1);// GTIN-14 بيصير EAN-13
 return c}
function findByCode(raw){const c=normCode(raw);if(!c)return null;const ps=all('product').filter(p=>p.active!==false);
 const strip=s=>String(s||'').replace(/^0+/,'');const k=strip(c);
 return ps.find(p=>p.barcode===c)||(k?ps.find(p=>strip(p.barcode)===k):null)||null}
function loadZX(){if(window.ZXing)return Promise.resolve();return loadZX.p||(loadZX.p=new Promise((ok,no)=>{const s=document.createElement('script');s.src='js/vendor/zxing.min.js';s.onload=ok;s.onerror=()=>{loadZX.p=null;no(new Error('zxing'))};document.head.appendChild(s)}))}
async function makeDetector(){
 if('BarcodeDetector' in window){try{const f=await BarcodeDetector.getSupportedFormats();const want=['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf','data_matrix','qr_code'].filter(x=>f.includes(x));
  if(want.includes('ean_13')){const d=new BarcodeDetector({formats:want});return async v=>{const r=await d.detect(v);return r[0]?.rawValue||''}}}catch(e){}}
 await loadZX();const Z=window.ZXing;const hints=new Map();
 hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E,Z.BarcodeFormat.CODE_128,Z.BarcodeFormat.CODE_39,Z.BarcodeFormat.ITF,Z.BarcodeFormat.DATA_MATRIX,Z.BarcodeFormat.QR_CODE]);
 hints.set(Z.DecodeHintType.TRY_HARDER,true);const rd=new Z.MultiFormatReader();rd.setHints(hints);
 const cv=document.createElement('canvas');const cx=cv.getContext('2d',{willReadFrequently:true});
 return async v=>{const w=v.videoWidth,h=v.videoHeight;if(!w)return '';
  // بنقرأ النص الوسطاني من الصورة، وبنصغّره لسرعة أعلى عالجوال
  const cw=Math.round(w*.8),ch=Math.round(h*.6),sc=Math.min(1,960/cw);cv.width=Math.round(cw*sc);cv.height=Math.round(ch*sc);
  cx.drawImage(v,(w-cw)/2,(h-ch)/2,cw,ch,0,0,cv.width,cv.height);
  try{const src=new Z.HTMLCanvasElementLuminanceSource(cv);const r=rd.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(src)));return r.getText()}
  catch(e){try{const src=new Z.HTMLCanvasElementLuminanceSource(cv).invert?.();if(src){const r=rd.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(src)));return r.getText()}}catch(e2){}return ''}
  finally{rd.reset()}}}
function camErr(e){const n=e?.name||'';
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)return 'الكاميرا بتشتغل بس لما يكون البرنامج مفتوح من رابط آمن بيبدأ بـ https، أو من نفس الجهاز. لما ننشر البرنامج على الموقع بتشتغل.';
 let framed=false;try{framed=window.top!==window}catch(x){framed=true}
 if(framed&&(n==='NotAllowedError'||n==='SecurityError'))return 'صفحة المعاينة هاي ما بتسمح بالكاميرا. لما تفتح البرنامج من رابطه على الموقع بتشتغل عادي.';
 if(n==='NotAllowedError'||n==='SecurityError')return 'المتصفح ما سمح للبرنامج يستخدم الكاميرا. اضغط على القفل جنب الرابط، واسمح للكاميرا، وبعدين جرب مرة ثانية.';
 if(n==='NotFoundError'||n==='OverconstrainedError')return 'ما لقينا كاميرا على هالجهاز. بتقدر تكتب الباركود أو تستخدم قارئ الباركود العادي.';
 if(n==='NotReadableError'||n==='AbortError')return 'الكاميرا مشغولة ببرنامج ثاني. سكّره وجرب مرة ثانية.';
 return 'ما قدرنا نشغّل الكاميرا. بتقدر تكتب الباركود أو تستخدم قارئ الباركود العادي.'}
function beep(ok=true){try{const A=beep.a||(beep.a=new (window.AudioContext||window.webkitAudioContext)());const o=A.createOscillator(),g=A.createGain();o.frequency.value=ok?1250:330;g.gain.value=.08;o.connect(g);g.connect(A.destination);o.start();o.stop(A.currentTime+(ok?.09:.22))}catch(e){}try{navigator.vibrate?.(ok?60:[80,60,80])}catch(e){}}
function stopScan(){SCAN.stop=true;clearTimeout(SCAN.timer);if(SCAN.stream){SCAN.stream.getTracks().forEach(t=>t.stop());SCAN.stream=null}}
/* بيفتح شاشة الكاميرا.
   opt.title العنوان، opt.many=true يعني بيضل يمسح صنف ورا صنف (للكاشير وفاتورة الشراء)،
   opt.onCode(code) بترجع {ok,text} عشان تنكتب تحت الكاميرا */
async function scanDlg(opt){let d=document.getElementById('scn');
 if(!d){d=document.createElement('dialog');d.id='scn';d.className='scn';document.body.appendChild(d)}
 d.innerHTML=`<div class="dh"><h2>${esc(opt.title||'مسح الباركود')}</h2><button class="x" id="scX" aria-label="إغلاق">×</button></div>
 <div class="db"><div class="cam"><video id="scV" playsinline muted autoplay></video><div class="aim"><i></i></div><div class="cam-msg" id="scM">بنشغّل الكاميرا…</div></div>
 <div class="sc-hint">${opt.many?'قرّب الباركود من الكاميرا، وكل صنف بينمسح بينضاف لحاله. لما تخلص اضغط «خلصت».':'قرّب الباركود من الكاميرا لحد ما يطلع الرقم.'}</div>
 <div class="sc-log" id="scL"></div>
 <div class="row2"><button class="btn main" id="scD">${opt.many?'خلصت':'إلغاء'}</button><button class="btn" id="scS" hidden>تبديل الكاميرا</button></div></div>`;
 const v=d.querySelector('#scV'),msg=d.querySelector('#scM'),log=d.querySelector('#scL'),cam=d.querySelector('.cam');
 const close=()=>{stopScan();d.onclose=null;try{d.close()}catch(e){d.removeAttribute('open')}opt.onClose?.()};
 d.querySelector('#scX').onclick=d.querySelector('#scD').onclick=close;d.onclose=()=>{stopScan();opt.onClose?.()};
 try{d.showModal()}catch(e){d.setAttribute('open','')}
 const say=(t,bad)=>{const r=document.createElement('div');r.className='sc-row'+(bad?' bad':'');r.textContent=t;log.prepend(r);while(log.children.length>6)log.lastChild.remove()};
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){msg.textContent=camErr();cam.classList.add('err');return}
 let facing='environment',busy=false;
 const start=async()=>{stopScan();SCAN.stop=false;msg.hidden=false;msg.textContent='بنشغّل الكاميرا…';
  try{SCAN.stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:facing},width:{ideal:1280},height:{ideal:720}}})}
  catch(e){msg.textContent=camErr(e);cam.classList.add('err');return}
  if(!d.open){stopScan();return}
  v.srcObject=SCAN.stream;try{await v.play()}catch(e){}
  try{const ds=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='videoinput');d.querySelector('#scS').hidden=ds.length<2}catch(e){}
  try{SCAN.det=SCAN.det||await makeDetector()}catch(e){msg.textContent='ما قدرنا نحمّل قارئ الباركود. حدّث الصفحة وجرب مرة ثانية.';cam.classList.add('err');stopScan();return}
  msg.hidden=true;cam.classList.remove('err');loop()};
 const loop=async()=>{if(SCAN.stop||!d.open)return;let code='';
  if(!busy&&v.readyState>=2){busy=true;try{code=await SCAN.det(v)}catch(e){}busy=false}
  if(code){const now=Date.now();code=normCode(code);
   if(code&&!(code===SCAN.last&&now-SCAN.lastT<1800)){SCAN.last=code;SCAN.lastT=now;
    let r;try{r=await opt.onCode(code)}catch(e){r={ok:false,text:'صار خطأ، جرب مرة ثانية'}}
    r=r||{ok:true,text:code};beep(r.ok);say(r.text,!r.ok);cam.classList.remove('hit','miss');void cam.offsetWidth;cam.classList.add(r.ok?'hit':'miss');
    if(!opt.many&&r.ok){setTimeout(close,250);return}}
   else if(code===SCAN.last)SCAN.lastT=now}
  SCAN.timer=setTimeout(loop,code?250:110)};
 d.querySelector('#scS').onclick=()=>{facing=facing==='environment'?'user':'environment';start()};
 start()}
const camBtn=(id,label)=>`<button type="button" class="btn cam-btn" id="${id}" title="مسح الباركود بالكاميرا">${ico('cam')}${label?' '+label:''}</button>`;
