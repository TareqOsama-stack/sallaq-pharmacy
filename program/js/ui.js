/* الواجهة: القائمة، النوافذ، التنبيهات، والتنقل بين الأقسام */
'use strict';
const ICONS={cam:'<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8M10 8v8M13 8v8M17 8v8"/>',
 shot:'<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M4 18l5-5 4 4 3-3 4 4"/><circle cx="9" cy="9" r="1.5"/>',
 home:'<path d="M3 12l9-8 9 8M5 10v10h14V10"/>',
 pos:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 20h10M12 16v4"/>',
 ret:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',
 box:'<path d="M3 8v8l9 5 9-5V8"/><path d="M21 8l-9-5-9 5 9 5 9-5z"/>',
 cart:'<path d="M3 3h2l2 12h12l2-8H6"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
 truck:'<path d="M1 5h13v11H1zM14 9h5l3 3v4h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.5 3.5-5 7-5s6.2 1.5 7 5"/><path d="M16 4.5a3.5 3.5 0 010 7M19 15c1.6.8 2.6 2.4 3 5"/>',
 wallet:'<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M16 13h2M2 10h20M6 6l10-3 1 3"/>',
 cash:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
 chart:'<path d="M22 20H2M4 20V10M16 20v-7"/><path d="M10 20V4"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'
};
const ico=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
// القائمة: بس الشغل اليومي، والباقي تحت «إعدادات متقدمة»
const NAV=[['home','الرئيسية والتقارير','chart'],['pos','الكاشير','pos'],['stock','الأصناف والمخزون','box'],['purchases','المشتريات والموردين','truck'],['cust','الزبائن والديون','users'],['settings','إعدادات متقدمة','gear']];
// صفحات بتنعرض كتبويب تحت نفس الزر بالقائمة
const GROUPS=[[['home','ملخص اليوم'],['reports','التقارير']],[['pos','الكاشير'],['returns','الفواتير والمرتجعات']],[['purchases','فواتير الشراء'],['sup','الموردين']],[['settings','الإعدادات'],['close','إغلاق الصندوق'],['expenses','المصاريف']]];
const groupOf=v=>GROUPS.find(g=>g.some(([k])=>k===v));
function subTabs(v){const g=groupOf(v);if(!g||v==='pos')return '';const ok=g.filter(([k])=>can(k));if(ok.length<2)return '';return `<div class="seg subtabs">${ok.map(([k,l])=>`<button data-go="${k}" class="${k===v?'on':''}">${l}</button>`).join('')}</div>`}
const VIEW={};
const ICO_USER='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/><circle cx="12" cy="8" r="4"/></svg>';
const st={view:'home',cart:[],held:[],q:'',cat:-1,discount:'',paid:'',pay:'cash',app:'jawwal',ref:'',customer:'',sq:'',sf:'all',range:14,rFrom:'',rTo:'',rTab:'sum',retQ:'',custQ:''};

function toast(m,bad){const t=document.getElementById('toast');t.textContent=m;t.className='toast show'+(bad?' bad':'');clearTimeout(toast.h);toast.h=setTimeout(()=>t.className='toast',2200)}
const dlg=()=>document.getElementById('dlg');
function openDlg(title,html,opt={}){const d=dlg();d.className=opt.wide?'wide':'';document.getElementById('dlgT').textContent=title;const b=document.getElementById('dlgB');b.innerHTML=html;if(!d.open){try{d.showModal()}catch(e){d.setAttribute('open','')}}
 setTimeout(()=>{const f=b.querySelector('[autofocus],input:not([type=hidden]),select,button');f?.focus()},0);return b}
function closeDlg(){const d=dlg();try{d.close()}catch(e){d.removeAttribute('open')}}
// نافذة التأكيد بتطلع فوق النافذة المفتوحة وما بتمسحها
function confirmDlg(text,ok='تمام',danger){return new Promise(res=>{let d=document.getElementById('cfm');
 if(!d){d=document.createElement('dialog');d.id='cfm';d.className='cfm';document.body.appendChild(d)}
 d.innerHTML=`<div class="dh"><h2>تأكيد</h2></div><div class="db"><p style="margin:0">${text}</p><div class="row2"><button class="btn ${danger?'danger':'main'}" id="cfY">${esc(ok)}</button><button class="btn" id="cfN">رجوع</button></div></div>`;
 const done=v=>{d.onclose=null;try{d.close()}catch(e){d.removeAttribute('open')}res(v)};
 d.querySelector('#cfY').onclick=()=>done(true);d.querySelector('#cfN').onclick=()=>done(false);d.onclose=()=>res(false);
 try{d.showModal()}catch(e){d.setAttribute('open','')}setTimeout(()=>d.querySelector('#cfY').focus(),0)})}
// تنزيل ملف، ولو المتصفح منعه بنعرض النص للنسخ
// داخل تطبيق أندرويد: الحفظ والطباعة بيمروا من التطبيق نفسه
const IN_ANDROID=!!window.AndroidBridge,IN_DESKTOP=/SallaqDesktop/.test(navigator.userAgent);
function nativeSave(name,blob){if(!IN_ANDROID)return false;const r=new FileReader();r.onload=()=>{try{AndroidBridge.saveFile(String(r.result).split(',')[1],name,blob.type||'application/octet-stream')}catch(e){toast('ما زبط الحفظ',true)}};r.readAsDataURL(blob);return true}
function nativePrint(title){if(!IN_ANDROID)return false;setTimeout(()=>{try{AndroidBridge.print(title||document.title)}catch(e){toast('ما زبطت الطباعة',true)}},250);return true}
function download(name,text,type='text/csv'){
 if(nativeSave(name,new Blob(['\ufeff'+text],{type:type+';charset=utf-8'})))return;
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:type+';charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();a.remove()}catch(e){}
 const b=openDlg('الملف جاهز',`<p class="sub" style="margin:0">إذا ما نزل الملف تلقائياً، انسخ المحتوى من هون.</p><textarea readonly style="width:100%;height:200px;direction:ltr">${esc(text)}</textarea><button class="btn main" id="cpy">نسخ</button>`);
 b.querySelector('#cpy').onclick=async()=>{try{await navigator.clipboard.writeText(text);toast('انسخ')}catch(e){b.querySelector('textarea').select();toast('ظلّل النص وانسخه')}};
}
const csv=rows=>rows.map(r=>r.map(c=>{c=String(c??'');return /[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(',')).join('\n');

// ---------- الطباعة ----------
function receiptHtml(s,isRet){const S=settings();
 return `<div class="rc"><div class="rc-h"><b>${esc(S.name)}</b><small>${esc(S.address)}</small>${S.phone?`<small dir="ltr">${esc(S.phone)}</small>`:''}<small>${isRet?'مرتجع':'فاتورة'} رقم ${num(s.no)} • ${fmtDT(s.t)}</small></div><hr>
 ${s.lines.map(l=>`<div class="l"><span>${esc(l.name)} <small>(${esc(l.unit)}) × ${num(l.qty)}</small></span><span>${money((isRet?l.price:l.price)*l.qty)}</span></div>`).join('')}<hr>
 ${!isRet&&s.disc?`<div class="l"><span>خصم</span><span>− ${money(s.disc)}</span></div>`:''}
 <div class="l"><b>${isRet?'المبلغ المرجّع':'الإجمالي'}</b><b>${money(s.total)}</b></div>
 ${isRet?`<div class="l"><span>طريقة الإرجاع</span><span>${PAY[s.method]||''}</span></div>`:`<div class="l"><span>الدفع</span><span>${PAY[s.pay]}</span></div>${s.pay==='cash'&&s.given?`<div class="l"><span>المدفوع</span><span>${money(s.given)}</span></div><div class="l"><span>الباقي</span><span>${money(Math.max(0,s.given-s.total))}</span></div>`:''}${s.customer?`<div class="l"><span>الزبون</span><span>${esc(get(s.customer)?.name)}</span></div>`:''}`}
 <hr><div class="rc-f">${esc(S.footer)}</div></div>`}
function printHtml(html,title){const a=document.getElementById('printArea');a.innerHTML=html;if(nativePrint(title))return;try{window.print()}catch(e){toast('الطباعة مش متاحة هون، بتشتغل بالبرنامج على الجهاز',true)}}

// ---------- التنقل ----------
function renderNav(){
 const SOLO={home:'الرئيسية',reports:'التقارير',pos:'الكاشير',returns:'الفواتير والمرتجعات',purchases:'المشتريات',sup:'الموردين',settings:'الإعدادات',close:'إغلاق الصندوق',expenses:'المصاريف'};
 const items=NAV.map(n=>{const g=groupOf(n[0]);if(!g)return n;const ok=g.filter(([k])=>can(k));if(ok.length===g.length)return n;if(ok.length>1)return [ok[0][0],n[1],n[2]];return ok.length?[ok[0][0],SOLO[ok[0][0]],n[2]]:n}).filter(([k])=>can(k));const isOn=k=>st.view===k||(groupOf(k)||[]).some(([x])=>x===st.view);
 document.getElementById('nav').innerHTML=items.map(([k,l,i])=>`<button data-go="${k}" class="${isOn(k)?'on':''}">${ico(i)}<span>${l}</span>${k==='stock'&&alerts().n?`<em>${num(alerts().n)}</em>`:''}</button>`).join('');
 // الكاشير عنده شاشة وحدة: بدون قائمة، بس شريط صغير فوق
 document.body.classList.toggle('solo',!!CUR.user&&items.length<2);
 document.getElementById('mobnav').innerHTML=items.map(([k,l])=>`<button data-go="${k}" class="${isOn(k)?'on':''}">${l}</button>`).join('')+(CUR.user?`<button id="mobWho" aria-label="تبديل المستخدم">${ICO_USER} ${esc(CUR.user.name)}</button>`:'');
 document.getElementById('mobWho')?.addEventListener('click',()=>switchUser(false));
 const u=CUR.user;document.getElementById('who').innerHTML=u?`<span class="av">${esc(u.name[0]||'؟')}</span><span>${esc(u.name)}<small>${ROLES[u.role]}</small></span>`:'';
}
function alerts(){const ps=products();const S=settings();
 const low=ps.filter(p=>stockOf(p.id)<=p.min);const exp=ps.filter(p=>{const e=nearExp(p.id);return e&&daysTo(e)<=(S.expDays||90)});return {low,exp,n:low.length+exp.length}}
function go(v){if(!CUR.user){switchUser(true);return}if(!can(v))v=can('home')?'home':'pos';st.view=v;try{history.replaceState(null,'','#'+v)}catch(e){}renderNav();render();try{scrollTo(0,0)}catch(e){}}
function render(){
 const m=document.getElementById('main');const V=VIEW[st.view];if(!V)return;
 const ae=document.activeElement;const fid=m.contains(ae)?ae.id:null;let pos=null;try{pos=ae.selectionStart}catch(e){}
 const keep={};m.querySelectorAll('[data-sk]').forEach(e=>keep[e.dataset.sk]=e.scrollTop);
 m.classList.toggle('posmode',st.view==='pos');
 {let h=V.html();const t=subTabs(st.view);if(t)h=h.includes('</header>')?h.replace('</header>','</header>'+t):t+h;m.innerHTML=h}V.after?.(m);
 m.querySelectorAll('[data-sk]').forEach(e=>{if(keep[e.dataset.sk])e.scrollTop=keep[e.dataset.sk]});
 if(st.cartEnd){const c=m.querySelector('[data-sk=cart]');const it=m.querySelector('.cart-items');if(c&&it)c.scrollTop=Math.max(0,it.offsetHeight-c.clientHeight+10);st.cartEnd=false}
 if(fid){const el=document.getElementById(fid);if(el){el.focus();try{if(pos!=null)el.setSelectionRange(pos,pos)}catch(e){}}}
 syncUI();
}
onChange=()=>{syncUI()};

// ---------- المستخدمين ----------
function switchUser(force){
 const us=all('user');
 const b=openDlg(force?'مين بيشتغل هلأ؟':'تبديل المستخدم',`<div class="upick">${us.map(u=>`<button data-u="${u.id}"><span><b>${esc(u.name)}</b><small>${ROLES[u.role]}</small></span>${u.pin?'<span class="sub">برقم سري</span>':''}</button>`).join('')}</div>`);
 b.querySelectorAll('[data-u]').forEach(x=>x.onclick=()=>{const u=get(x.dataset.u);
  if(!u.pin){login(u);return}
  const b2=openDlg(u.name,`<label class="f">الرقم السري<input id="pin" type="password" inputmode="numeric" autocomplete="off" autofocus></label><button class="btn main" id="pinOk">دخول</button>`);
  const ok=()=>{if(hashPin(b2.querySelector('#pin').value)===u.pin)login(u);else toast('الرقم السري غلط',true)};
  b2.querySelector('#pinOk').onclick=ok;b2.querySelector('#pin').onkeydown=e=>{if(e.key==='Enter')ok()}});
}
// المستخدم بينحفظ على الجهاز، وبيضل داخل لحد ما حدا يبدّله من زر المستخدم
function rememberUser(u){CUR.user=u;DB.meta.user=u?.id||null;try{if(u)localStorage.setItem('sallaq-user',u.id);else localStorage.removeItem('sallaq-user')}catch(e){}saveNow()}
function savedUser(){let id=null;try{id=localStorage.getItem('sallaq-user')}catch(e){}const ok=x=>{const r=x&&get(x);return r&&r.kind==='user'?r:null};return ok(id)||ok(DB.meta.user)}
// لو المدير عدّل المستخدم أو حذفه من جهاز ثاني
function refreshUser(){if(!CUR.user)return;const u=get(CUR.user.id);if(!u){rememberUser(null);askUser();return}CUR.user=u;if(!can(st.view))st.view=can('home')?'home':'pos';renderNav()}
function askUser(){renderNav();document.getElementById('main').innerHTML='<div class="empty">اختار المستخدم مرة وحدة، والبرنامج بيتذكّره على هالجهاز<br><button class="btn navy" data-go="pos" style="margin-top:12px">اختار المستخدم</button></div>';switchUser(true)}
function login(u){rememberUser(u);closeDlg();renderNav();go(can(st.view)?st.view:(can('home')?'home':'pos'))}

// ---------- الأحداث العامة ----------
// خانات الأرقام بتقبل أرقام بس، والأرقام العربية بتتحول لحالها
const AR_D='٠١٢٣٤٥٦٧٨٩',FA_D='۰۱۲۳۴۵۶۷۸۹';
function cleanNum(v,mode){
 v=v.replace(/[٠-٩]/g,d=>AR_D.indexOf(d)).replace(/[۰-۹]/g,d=>FA_D.indexOf(d)).replace(/[٫,،]/g,'.').replace(/٪/g,'%');
 if(mode==='tel')return v.replace(/[^\d+]/g,'').replace(/(?!^)\+/g,'');
 if(mode==='pct'){const pc=/%/.test(v);v=v.replace(/[^\d.]/g,'');const i=v.indexOf('.');if(i>=0)v=v.slice(0,i+1)+v.slice(i+1).replace(/\./g,'');return v+(pc&&v?'%':'')}
 if(mode==='decimal'){v=v.replace(/[^\d.]/g,'');const i=v.indexOf('.');if(i>=0)v=v.slice(0,i+1)+v.slice(i+1).replace(/\./g,'');return v}
 return v.replace(/\D/g,'');
}
document.addEventListener('input',e=>{const el=e.target;if(!(el instanceof HTMLInputElement))return;
 const mode=el.id==='disc'?'pct':el.type==='tel'?'tel':el.inputMode==='decimal'?'decimal':el.inputMode==='numeric'?'numeric':null;if(!mode)return;
 const old=el.value,nv=cleanNum(old,mode);if(nv===old)return;
 let pos=null;try{pos=el.selectionStart}catch(x){}const cut=old.length-nv.length;el.value=nv;try{if(pos!=null)el.setSelectionRange(Math.max(0,pos-cut),Math.max(0,pos-cut))}catch(x){}
 if(/[^\d٠-٩۰-۹.,٫،%٪+]/.test(old))toast(mode==='tel'?'رقم الجوال بيقبل أرقام بس':'هالخانة بتقبل أرقام بس',true);
},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){e.preventDefault();go(b.dataset.go)}});
document.addEventListener('keydown',e=>{
 if(e.key==='F2'){e.preventDefault();go('pos');setTimeout(()=>document.getElementById('posq')?.focus(),0)}
 if(e.key==='F9'&&st.view==='pos'){e.preventDefault();document.getElementById('sell')?.click()}
});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(VIEW[h]&&h!==st.view)go(h)});

async function boot(){
 const has=await loadDB();
 if(!has)buildSample();
 document.getElementById('dlgX').onclick=closeDlg;
 document.getElementById('who').onclick=()=>switchUser(false);
 const S=settings();document.getElementById('brandName').textContent=S.name;
 const us=all('user');let u=savedUser();
 if(!us.length){u=put({kind:'user',name:'المدير',role:'admin',pin:''})}
 if(!u){const a=all('user').find(x=>x.role==='admin'&&!x.pin);if(a)u=a}
 const h=location.hash.slice(1);if(VIEW[h])st.view=h;
 if(!u)askUser();
 else{rememberUser(u);go(st.view)}
 startSync();
 try{if(!IN_ANDROID&&!IN_DESKTOP&&'serviceWorker' in navigator&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname)))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
}
