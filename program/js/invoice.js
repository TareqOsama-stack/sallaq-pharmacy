/* الفاتورة الرسمية: طباعة، حفظ صورة، حفظ ملف PDF، وإرسالها للزبون */
'use strict';
// تنسيق الفاتورة: ألوان ثابتة عشان تطلع نفسها بالطباعة والصورة
const INV_CSS=`.inv{background:#fff;color:#14233a;font-family:"Cairo",Tahoma,Arial,sans-serif;direction:rtl;width:620px;padding:28px 30px 22px;box-sizing:border-box;font-size:13px;line-height:1.5}
.inv *{box-sizing:border-box}
.inv-top{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:3px solid #0C406A;padding-bottom:14px}
.inv-brand{display:flex;align-items:center;gap:12px}
.inv-logo{width:64px;height:64px;flex:none}.inv-logo svg{width:100%;height:100%;display:block}
.inv-name{font-size:22px;font-weight:700;color:#0C406A;margin:0;line-height:1.2}
.inv-sub{color:#5b6b7e;font-size:12px}
.inv-kind{text-align:left;direction:rtl}
.inv-kind b{display:block;font-size:18px;color:#F67624}
.inv-meta{display:flex;flex-wrap:wrap;gap:6px 18px;margin:12px 0;padding:10px 12px;background:#F4F6F9;border-radius:10px;font-size:12px}
.inv-meta b{color:#0C406A}
.inv table{width:100%;border-collapse:collapse;margin-top:6px}
.inv th{background:#0C406A;color:#fff;font-weight:600;font-size:12px;padding:7px 6px;text-align:right}
.inv th:first-child{border-radius:0 8px 8px 0}.inv th:last-child{border-radius:8px 0 0 8px}
.inv td{padding:7px 6px;border-bottom:1px solid #e3e8ee;font-size:12.5px}
.inv td.n,.inv th.n{text-align:left;white-space:nowrap}
.inv-tot{margin-top:10px;margin-right:auto;width:260px}
.inv-tot div{display:flex;justify-content:space-between;padding:3px 0}
.inv-tot .g{font-size:17px;font-weight:700;color:#0C406A;border-top:2px solid #0C406A;margin-top:4px;padding-top:6px}
.inv-pay{margin-top:12px;padding:10px 12px;border:1px dashed #F67624;border-radius:10px;font-size:12px}
.inv-foot{margin-top:16px;padding-top:10px;border-top:1px solid #e3e8ee;text-align:center;color:#5b6b7e;font-size:12px}
.inv-foot b{color:#0C406A}
.inv.small{width:300px;padding:12px}.inv.small .inv-top{flex-direction:column;text-align:center}.inv.small .inv-brand{flex-direction:column}.inv.small .inv-kind{text-align:center}.inv.small .inv-tot{width:100%}.inv.small .inv-name{font-size:18px}`;
(function(){const s=document.createElement('style');s.textContent=INV_CSS;document.head.appendChild(s)})();

function invoiceHtml(s,isRet){
 const S=settings();const cust=s.customer?get(s.customer):null;const u=get(s.user);const small=S.paper==='80mm';
 const rows=s.lines.map((l,i)=>`<tr><td>${num(i+1)}</td><td>${esc(l.name)}</td><td>${esc(l.unit)}</td><td class="n">${num(l.qty)}</td><td class="n">${money(l.price)}</td><td class="n">${money(isRet?l.amt:l.price*l.qty)}</td></tr>`).join('');
 const nums=S.payNums||{};const anyNum=Object.keys(BANKS).some(k=>nums[k]);
 const owed=!isRet&&s.pay==='debt'?r2(s.total-(s.paid||0)):0;
 return `<div class="inv${small?' small':''}">
 <div class="inv-top"><div class="inv-brand"><div class="inv-logo">${LOGO_NAVY}</div><div><p class="inv-name">${esc(S.name)}</p><div class="inv-sub">${esc(S.address)}</div>${S.phone?`<div class="inv-sub">هاتف: <span dir="ltr">${esc(S.phone)}</span></div>`:''}</div></div>
  <div class="inv-kind"><b>${isRet?'فاتورة مرتجع':'فاتورة مبيعات'}</b><div>رقم ${num(s.no)}</div></div></div>
 <div class="inv-meta"><span>التاريخ: <b>${fmtDate(s.t)}</b></span><span>الوقت: <b>${fmtTime(s.t)}</b></span>${u?`<span>الموظف: <b>${esc(u.name)}</b></span>`:''}${isRet?`<span>من فاتورة: <b>${num(s.saleNo)}</b></span>`:''}${cust?`<span>الزبون: <b>${esc(cust.name)}</b></span>${cust.phone?`<span>جواله: <b dir="ltr">${esc(cust.phone)}</b></span>`:''}`:''}</div>
 <table><thead><tr><th>#</th><th>الصنف</th><th>الوحدة</th><th class="n">الكمية</th><th class="n">السعر</th><th class="n">المجموع</th></tr></thead><tbody>${rows}</tbody></table>
 <div class="inv-tot">${!isRet?`<div><span>المجموع</span><span>${money(s.sub)}</span></div>${s.disc?`<div><span>الخصم</span><span>− ${money(s.disc)}</span></div>`:''}`:''}
  <div class="g"><span>${isRet?'المبلغ المرجّع':'الإجمالي'}</span><span>${money(s.total)}</span></div>
  ${isRet?`<div><span>طريقة الإرجاع</span><span>${payLabel(s)}</span></div>`:`<div><span>طريقة الدفع</span><span>${payLabel(s)}</span></div>
  ${s.pay==='cash'&&s.given?`<div><span>المدفوع</span><span>${money(s.given)}</span></div>${s.credit>0?`<div><span>انضاف لرصيد الزبون</span><span>${money(s.credit)}</span></div>`:`<div><span>الباقي للزبون</span><span>${money(s.change!=null?s.change:Math.max(0,s.given-s.total))}</span></div>`}`:''}
  ${s.pay==='bank'&&s.ref?`<div><span>رقم العملية</span><span>${esc(s.ref)}</span></div>`:''}
  ${s.pay==='debt'?`<div><span>المدفوع</span><span>${money(s.paid||0)}</span></div><div><span>المتبقي دين</span><span>${money(owed)}</span></div>`:''}`}</div>
 ${owed>0&&anyNum?`<div class="inv-pay">للدفع بالتحويل: ${Object.entries(BANKS).filter(([k])=>nums[k]).map(([k,v])=>`${v} <b dir="ltr">${esc(nums[k])}</b>`).join(' • ')}</div>`:''}
 <div class="inv-foot">${esc(S.footer)}${S.taxNo?`<br>رقم المشتغل المرخص: ${esc(S.taxNo)}`:''}</div></div>`;
}
// الطباعة: الفاتورة لحالها بصفحة مستقلة، على ورقة A5 أو A4 أو ورق كاشير ٨٠ ملم
function invoiceDoc(s,isRet){const S=settings();const p=S.paper||'a5';
 return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc((isRet?'مرتجع ':'فاتورة ')+s.no)}</title>
 <link rel="stylesheet" href="css/fonts.css">
 <style>${INV_CSS}
 @page{size:${p==='80mm'?'80mm 297mm':p==='a4'?'A4':'A5'};margin:${p==='80mm'?'3mm':'9mm'}}
 html,body{margin:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
 .inv,.inv.small{width:100%!important;padding:0!important;box-shadow:none}
 .inv tr{break-inside:avoid}</style></head><body>${invoiceHtml(s,isRet)}</body></html>`}
function printInvoice(s,isRet){
 if(IN_ANDROID){printHtml(`<style>${INV_CSS}</style>`+invoiceHtml(s,isRet),(isRet?'مرتجع ':'فاتورة ')+s.no);return}
 document.getElementById('prFrame')?.remove();
 const f=document.createElement('iframe');f.id='prFrame';f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;left:0;bottom:0;width:1px;height:1px;border:0;opacity:0';document.body.appendChild(f);
 const d=f.contentDocument;d.open();d.write(invoiceDoc(s,isRet));d.close();
 const go=()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('الطباعة مسكّرة جوا المعاينة، بتشتغل لما تفتح البرنامج على جهازك',true)}};
 (d.fonts?.ready||Promise.resolve()).then(()=>setTimeout(go,150));
}
// تحويل الفاتورة لصورة بدون مكتبات: المتصفح بيرسمها بنفسه فالعربي بيطلع صح
// الخط جوا الصورة لازم يكون مضمّن فيها
let fontCssP=null;
function fontCss(){return fontCssP||(fontCssP=(async()=>{const fs=[['arabic',400],['arabic',700],['latin',400],['latin',700]];let css='';
 for(const [sub,w] of fs){try{const r=await fetch(`fonts/cairo-${sub}-${w}-normal.woff2`);if(!r.ok)continue;const blob=await r.blob();
  const url=await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(blob)});
  css+=`@font-face{font-family:"Cairo";font-weight:${w};src:url(${url}) format("woff2");unicode-range:${sub==='arabic'?'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC':'U+0000-00FF,U+2000-206F'}}`}catch(e){}}
 return css})())}
async function invoiceCanvas(s,isRet){
 const box=document.createElement('div');box.style.cssText='position:fixed;left:-9999px;top:0';box.innerHTML=invoiceHtml(s,isRet);document.body.appendChild(box);
 const el=box.firstElementChild;const w=el.offsetWidth||620,h=el.offsetHeight||900;
 const xml=new XMLSerializer().serializeToString(el);box.remove();
 const fcss=await fontCss();
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" dir="rtl"><style>${(fcss+INV_CSS).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</style>${xml}</div></foreignObject></svg>`;
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 await new Promise((ok,bad)=>{img.onload=ok;img.onerror=bad});
 const k=2,c=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.scale(k,k);g.drawImage(img,0,0);
 return {c,w,h};
}
function saveBlob(name,blob){if(nativeSave(name,blob))return true;try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return true}catch(e){return false}}
const invName=(s,isRet)=>(isRet?'مرتجع':'فاتورة')+'-'+s.no+'-'+isoDay(s.t);
async function saveInvoiceImage(s,isRet){
 try{const {c}=await invoiceCanvas(s,isRet);const url=c.toDataURL('image/png');
  c.toBlob(b=>b&&saveBlob(invName(s,isRet)+'.png',b),'image/png');
  showSaved(url,'الصورة نزلت على الجهاز. إذا ما نزلت، اضغط على الصورة كليك يمين أو مطولاً واختار حفظ.');
 }catch(e){toast('ما زبط تحويل الفاتورة لصورة على هالمتصفح، جرّب الطباعة',true)}
}
let jspdfP=null;
const loadJsPDF=()=>jspdfP||(jspdfP=new Promise((ok,bad)=>{if(window.jspdf)return ok();const sc=document.createElement('script');sc.src='js/vendor/jspdf.umd.min.js';sc.onload=ok;sc.onerror=()=>{jspdfP=null;bad()};document.head.appendChild(sc)}));
async function saveInvoicePdf(s,isRet){
 try{const {c,w,h}=await invoiceCanvas(s,isRet);
  try{await loadJsPDF()}catch(e){toast('ملف الـ PDF بده نت أول مرة. من الطباعة اختار حفظ كملف PDF',true);printInvoice(s,isRet);return}
  const mmW=148,mmH=Math.max(210,h*mmW/w);const pdf=new window.jspdf.jsPDF({unit:'mm',format:[mmW,mmH]});
  pdf.addImage(c.toDataURL('image/jpeg',.95),'JPEG',0,0,mmW,h*mmW/w);
  const ok=saveBlob(invName(s,isRet)+'.pdf',pdf.output('blob'));
  toast(ok?'نزل ملف الـ PDF':'التحميل مسكّر هون، بيشتغل على جهازك');
 }catch(e){toast('ما زبط الملف، من الطباعة اختار حفظ كملف PDF',true)}
}
function showSaved(url,msg){openDlg('صورة الفاتورة',`<p class="sub" style="margin:0">${esc(msg)}</p><img src="${url}" alt="صورة الفاتورة" style="width:100%;border:1px solid var(--line);border-radius:10px">`,{wide:true})}
// رسالة الفاتورة للزبون على واتساب
function invoiceText(s,isRet){const S=settings();
 return `${S.name}\n${isRet?'فاتورة مرتجع':'فاتورة'} رقم ${s.no} • ${fmtDate(s.t)}\n`+s.lines.map(l=>`- ${l.name} (${l.unit}) × ${l.qty} = ${r2(isRet?l.amt:l.price*l.qty)} ₪`).join('\n')+
  `\n${s.disc?'الخصم: '+s.disc+' ₪\n':''}الإجمالي: ${s.total} ₪ • ${payLabel(s)}${s.pay==='debt'?'\nالمتبقي دين: '+r2(s.total-(s.paid||0))+' ₪':''}\n${S.footer}`}
// نافذة الفاتورة مع كل الأزرار
function invoiceDlg(s,isRet,extra=''){
 const cust=s.customer?get(s.customer):null;const ph=intlPhone(cust?.phone);
 const b=openDlg((isRet?'مرتجع':'فاتورة')+' رقم '+num(s.no),`<div class="invwrap">${invoiceHtml(s,isRet)}</div>
 <div class="invbtns"><button class="btn navy" id="iPrint">طباعة</button><button class="btn" id="iImg">حفظ صورة</button><button class="btn" id="iPdf">حفظ ملف PDF</button>
 ${ph?`<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(invoiceText(s,isRet))}">إرسالها للزبون واتساب</a>`:''}</div>${extra}`,{wide:true});
 b.querySelector('#iPrint').onclick=()=>printInvoice(s,isRet);b.querySelector('#iImg').onclick=()=>saveInvoiceImage(s,isRet);b.querySelector('#iPdf').onclick=()=>saveInvoicePdf(s,isRet);
 return b;
}
// رسالة تذكير بالدين
function debtText(c){const S=settings();const bal=custBalance(c.id);const nums=S.payNums||{};
 const ways=Object.entries(BANKS).filter(([k])=>nums[k]).map(([k,v])=>`${v}: ${nums[k]}`);
 return `مرحبا ${c.name}، معك ${S.name}.\nبنذكّرك بلطف إنه عليك مبلغ ${bal} شيكل.\n`+(ways.length?`بتقدر تحوله على أي رقم من هدول:\n${ways.join('\n')}\n`:'')+`أو بتدفعه بالصيدلية بأي وقت. شكراً إلك.`}
function remindDlg(c){
 const ph=intlPhone(c.phone);const nums=settings().payNums||{};const has=Object.values(nums).some(Boolean);
 const b=openDlg('تذكير '+c.name,`<div class="uhint">عليه ${money(custBalance(c.id))} • جواله <span dir="ltr">${esc(c.phone||'ما في رقم')}</span>${has?'':' • <b>ما حطيت أرقام التحويل لسا، حطها من الإعدادات عشان تطلع بالرسالة</b>'}</div>
 <label class="f">الرسالة (بتقدر تعدّلها)<textarea id="rmTxt" rows="7">${esc(debtText(c))}</textarea></label>
 ${ph?`<div class="row2"><a class="btn wa" id="rmWa" target="_blank" rel="noopener">إرسال واتساب</a><a class="btn navy" id="rmSms" target="_blank" rel="noopener">إرسال رسالة SMS</a></div>
 <div class="uhint">كل زر بيفتح الرسالة جاهزة على الرقم، وبتضغط إرسال من واتساب أو من الرسائل. الإرسال التلقائي بدون ما تضغط بده خدمة رسائل مدفوعة.</div>`:'<div class="uhint">ضيف رقم جوال للزبون عشان تبعتله.</div>'}
 <button class="btn sm" id="rmCopy">نسخ الرسالة</button>`);
 const upd=()=>{const t=b.querySelector('#rmTxt').value;const wa=b.querySelector('#rmWa'),sm=b.querySelector('#rmSms');if(wa)wa.href=`https://wa.me/${ph}?text=${encodeURIComponent(t)}`;if(sm)sm.href=`sms:+${ph}?body=${encodeURIComponent(t)}`};
 upd();b.querySelector('#rmTxt').oninput=upd;
 const mark=()=>{const r=get(c.id);put({...r,lastRemind:Date.now()});};
 b.querySelector('#rmWa')?.addEventListener('click',mark);b.querySelector('#rmSms')?.addEventListener('click',mark);
 b.querySelector('#rmCopy').onclick=async()=>{try{await navigator.clipboard.writeText(b.querySelector('#rmTxt').value);toast('انسخت الرسالة')}catch(e){b.querySelector('#rmTxt').select();toast('ظلّل النص وانسخه')}};
}
