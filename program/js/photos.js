/* صور الأصناف: كل صورة بتنصغّر وبتنحفظ بسجل لحالها (img-رقم الصنف)، وبتتزامن بين الأجهزة وبتشتغل بدون نت */
'use strict';
const PIC=240;// حجم الصورة المحفوظة بالبكسل: واضحة بالقائمة وخفيفة على الجهاز
const PIC_ICO={
 pill:'<rect x="2.5" y="8" width="19" height="8" rx="4"/><path d="M12 8v8"/>',
 bottle:'<path d="M9 3h6v3H9zM8 9.5L9.5 6h5L16 9.5V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"/><path d="M8 13h8M8 17h8"/>',
 box:ICONS.box};
const picIco=t=>/حبوب|كبسول|أقراص|فيتامين|تحاميل/.test(t||'')?'pill':/شراب|معلّق|نقط|قطرة|شامبو|بخاخ|محاليل|بشرة|شخصية|كريم/.test(t||'')?'bottle':'box';
const imgRec=pid=>{const r=get('img-'+pid);return r&&r.src?r:null};
// رابط مؤقت لكل صورة، عشان الشاشة تضل سريعة حتى لو في مئات الأصناف
const PIC_URL=new Map();
function dataBlob(src){const [h,b]=src.split(',');const s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type:h.slice(5).split(';')[0]})}
const okSrc=s=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s||'');
function picUrl(pid){const r=imgRec(pid);if(!r||!okSrc(r.src))return '';const c=PIC_URL.get(pid);if(c&&c.up===r.up)return c.url;
 if(c)URL.revokeObjectURL(c.url);let url='';try{url=URL.createObjectURL(dataBlob(r.src))}catch(e){return ''}PIC_URL.set(pid,{up:r.up,url});return url}
const picIn=(url,type)=>url?`<img src="${url}" alt="" decoding="async">`:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIC_ICO[picIco(type)]}</svg>`;
const pic=(p,cls='')=>`<span class="pic ${cls}">${picIn(picUrl(p.id),p.type)}</span>`;
function savePic(pid,src){put({id:'img-'+pid,kind:'img',pid,src:src||''})}

// الصورة كاملة على خلفية بيضا مربعة. crop: بنقص مربع من النص (للكاميرا)
function picFrom(el,w,h,crop){const c=document.createElement('canvas');c.width=c.height=PIC;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,PIC,PIC);x.imageSmoothingQuality='high';
 if(crop){const s=Math.min(w,h);x.drawImage(el,(w-s)/2,(h-s)/2,s,s,0,0,PIC,PIC)}
 else{const k=PIC/Math.max(w,h);x.drawImage(el,(PIC-w*k)/2,(PIC-h*k)/2,w*k,h*k)}
 return c.toDataURL('image/jpeg',.82)}
// بنشيل الفراغ الأبيض حوالين المنتج عشان يبان كبير بالمربع الصغير
function picTrim(i){const W=i.naturalWidth,H=i.naturalHeight,k=Math.min(1,1000/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(i,0,0,w,h);
 const d=x.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
 for(let y=0;y<h;y++)for(let q=0;q<w;q++){const o=(y*w+q)*4;if(Math.min(d[o],d[o+1],d[o+2])<240){if(q<x0)x0=q;if(q>x1)x1=q;if(y<y0)y0=y;if(y>y1)y1=y}}
 if(x1<0)return picFrom(c,w,h);
 const m=Math.round(Math.max(x1-x0,y1-y0)*.05)+1;x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(w-1,x1+m);y1=Math.min(h-1,y1+m);
 const t=document.createElement('canvas');t.width=x1-x0+1;t.height=y1-y0+1;t.getContext('2d').drawImage(c,-x0,-y0);return picFrom(t,t.width,t.height)}
async function picFile(file){const u=URL.createObjectURL(file);try{const i=new Image();i.src=u;await i.decode();if(!i.naturalWidth)throw 0;return picTrim(i)}finally{URL.revokeObjectURL(u)}}

// كاميرا التصوير: صوّر، شوف الصورة، استخدمها أو عيدها
let SHOT=null;const stopShot=()=>{SHOT?.getTracks().forEach(t=>t.stop());SHOT=null};
async function shotDlg(done){let d=document.getElementById('shot');if(!d){d=document.createElement('dialog');d.id='shot';d.className='scn';document.body.appendChild(d)}
 d.innerHTML=`<div class="dh"><h2>صوّر المنتج</h2><button id="shX" aria-label="إغلاق">×</button></div><div class="db"><div class="cam sq"><video id="shV" playsinline muted autoplay></video><img id="shI" alt="الصورة" hidden><div class="cam-msg" id="shM">بنشغّل الكاميرا…</div></div>
 <button class="btn main" id="shGo" disabled>صوّر</button><div class="row2" id="shR" hidden><button class="btn navy" id="shOk2">استخدمها</button><button class="btn" id="shRe">عيد التصوير</button></div></div>`;
 const $=q=>d.querySelector(q),v=$('#shV'),msg=$('#shM');let src='';
 const close=()=>{try{d.close()}catch(e){d.removeAttribute('open')}};d.onclose=stopShot;$('#shX').onclick=close;
 try{d.showModal()}catch(e){d.setAttribute('open','')}
 const show=on=>{$('#shI').hidden=$('#shR').hidden=!on;v.hidden=$('#shGo').hidden=on};
 $('#shGo').onclick=()=>{src=picFrom(v,v.videoWidth,v.videoHeight,true);$('#shI').src=src;show(true)};
 $('#shRe').onclick=()=>show(false);$('#shOk2').onclick=()=>{close();done(src)};
 stopShot();try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}}});
  if(!d.open){s.getTracks().forEach(t=>t.stop());return}SHOT=s;v.srcObject=s;await v.play().catch(()=>{});msg.hidden=true;$('#shGo').disabled=false}
 catch(e){msg.textContent=(e?.name==='NotFoundError'||e?.name==='OverconstrainedError')?'ما لقينا كاميرا على هالجهاز. استخدم «اختار صورة».':camErr(e).replace(/ بتقدر تكتب الباركود.*$/,' استخدم «اختار صورة».');$('.cam').classList.add('err')}}

// أزرار الصورة: نفسها بنموذج الصنف وبنافذة الصورة
function picCtl(box,{url,type,onSet}){let cur=url||'';
 const draw=m=>{box.innerHTML=`<span class="pic xl">${picIn(cur,type?.())}</span><div class="pic-b"><button type="button" class="btn sm" data-a="cam">${ico('shot')} صوّر بالكاميرا</button><label class="btn sm file">${ico('image')} اختار صورة<input type="file" accept="image/*" hidden></label>${cur?'<button type="button" class="btn sm danger" data-a="del">شيل الصورة</button>':''}</div>${m?`<div class="pay-hint bad">${m}</div>`:''}`;
  box.querySelector('[data-a=cam]').onclick=()=>shotDlg(set);const del=box.querySelector('[data-a=del]');if(del)del.onclick=()=>set('');
  box.querySelector('input').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{set(await picFile(f))}catch(x){draw('ما قدرنا نفتح هالملف كصورة. جرب صورة ثانية (JPG أو PNG).')}}};
 const set=s=>{cur=s;draw();onSet(s)};draw();return draw}
function imgDlg(p){const b=openDlg('صورة: '+p.name,'<div class="picctl"></div><div class="uhint">صوّر العلبة نفسها من قدّام، عشان الكاشير يعرفها بسرعة.</div>');
 picCtl(b.querySelector('.picctl'),{url:picUrl(p.id),type:()=>p.type,onSet:s=>{savePic(p.id,s);closeDlg();render();toast(s?'انحفظت الصورة':'انشالت الصورة')}})}
