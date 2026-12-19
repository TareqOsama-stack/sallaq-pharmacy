/* الرئيسية، الكاشير، الفواتير والمرتجعات */
'use strict';
const pct=(a,b)=>b?Math.round((a-b)/b*100):(a?100:0);
const chg=(a,b)=>{const v=pct(a,b);return `<span class="chg ${v>=0?'up':'down'}">${v>=0?'▲':'▼'} ${num(Math.abs(v))}٪</span>`};
const bars=(vals,labels,hiLast)=>{const mx=Math.max(...vals,1);return `<div class="bars">${vals.map((v,i)=>`<div class="bar ${hiLast&&i===vals.length-1?'t':''}" title="${esc(labels[i].t||'')}: ${money(v)}"><i style="height:${Math.max(2,v/mx*100)}%"></i><span>${labels[i].l}</span></div>`).join('')}</div>`};

// ================= الرئيسية =================
VIEW.home={html(){
 const ps=periods();const {low,exp}=alerts();const S=settings();const cst=can('cost');
 const owed=all('supplier').reduce((a,s)=>a+supBalance(s.id),0);const debts=all('customer').reduce((a,c)=>a+Math.max(0,custBalance(c.id)),0);
 const r=st.range;const days=[];for(let i=r-1;i>=0;i--){const d=addDays(today0(),-i);days.push({v:agg(+d,+addDays(d,1)).net,l:{l:(r<=14||i%3===0)?d.getDate():'',t:fmtDate(d)}})}
 const top=Object.entries(ps[2].cur.byP).sort((a,b)=>b[1]-a[1]).slice(0,6);
 const hours=ps[1].cur.byHour.slice(9,21);const cash=cashOfDay(+today0());
 const hr=new Date().getHours();const greet=hr<12?'صباح الخير':'مسا الخير';
 return `<header class="top"><div><h1>${greet} ${esc(CUR.user?.name||'')}، كيف ماشي البيع؟</h1><div class="sub">${fmtDate(Date.now())} • الدوام من ${esc(S.hours)}${S.sample?' • <b class="orange">بيانات تجريبية</b>':''}</div></div>
  <div class="acts"><button class="btn navy" data-go="pos">${ico('pos')} بيع جديد</button>${can('purchases')?`<button class="btn" data-go="purchases">${ico('cart')} فاتورة شراء</button>`:''}</div></header>
 <div class="grid kpis">${ps.map(p=>`<div class="card kpi ${p.k==='today'?'today':''}"><h3>${p.t}</h3><div class="big">${money(p.cur.net)}</div>
  <div class="row"><span>${p.vs}</span>${chg(p.cur.net,p.prev.net)}</div>
  <div class="row">${cst?`<span>الربح <b>${money(p.cur.gp)}</b> ${chg(p.cur.gp,p.prev.gp)}</span>`:''}<span>الفواتير <b>${num(p.cur.n)}</b></span></div></div>`).join('')}</div>
 <div class="grid mini4"><div class="card"><span>بالدرج اليوم (نقدي)</span><b>${money(cash.net)}</b></div><div class="card"><span>متوسط الفاتورة اليوم</span><b>${money(ps[0].cur.avg)}</b></div><div class="card"><span>ديون الزبائن</span><b class="orange">${money(debts)}</b></div>${cst?`<div class="card"><span>علينا للموردين</span><b class="orange">${money(owed)}</b></div>`:`<div class="card"><span>مرتجعات اليوم</span><b>${money(ps[0].cur.ret)}</b></div>`}</div>
 <div class="grid two"><div class="card"><div class="hd"><h2>المبيعات اليومية</h2><div class="seg">${[7,14,30].map(n=>`<button data-range="${n}" class="${r===n?'on':''}">${num(n)} يوم</button>`).join('')}</div></div>
  ${bars(days.map(x=>x.v),days.map(x=>x.l),true)}<div class="note">العمود البرتقالي هو اليوم</div></div>
  <div class="card"><h2>الأكثر بيعاً هذا الشهر</h2><div class="list">${top.map(([id,v],i)=>{const p=get(id);return p?`<div class="li"><span class="rk">${num(i+1)}</span><span class="n">${esc(p.name)}<small>${esc(p.type)}</small></span><b class="num">${money(v)}</b></div>`:''}).join('')||'<div class="empty">ما في مبيعات لسا</div>'}</div></div></div>
 <div class="grid two">
  <div class="card"><div class="hd"><h2>نواقص لازم تنطلب</h2><span class="tag t-bad">${num(low.length)}</span></div><div class="list">${low.slice(0,6).map(p=>`<div class="li"><span class="n">${esc(p.name)}<small>${esc(get(p.sup)?.name||'')}</small></span><span class="tag t-bad">باقي ${breakdown(p,stockOf(p.id))}</span></div>`).join('')||'<div class="empty">ما في نواقص</div>'}</div>${low.length?'<button class="btn sm" data-go="stock" data-f="low">كل النواقص</button>':''}</div>
  <div class="card"><div class="hd"><h2>قرب انتهاء الصلاحية</h2><span class="tag t-warn">${num(exp.length)}</span></div><div class="list">${exp.sort((a,b)=>nearExp(a.id)-nearExp(b.id)).slice(0,6).map(p=>{const d=daysTo(nearExp(p.id));return `<div class="li"><span class="n">${esc(p.name)}<small>${fmtDate(nearExp(p.id))}</small></span><span class="tag ${d<=30?'t-bad':'t-warn'}">${d<=0?'منتهي':'بعد '+num(d)+' يوم'}</span></div>`}).join('')||'<div class="empty">كله تمام</div>'}</div></div>
 </div>`},
 after(m){m.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{st.range=+b.dataset.range;render()});
  m.querySelectorAll('[data-f]').forEach(b=>b.addEventListener('click',()=>{st.sf=b.dataset.f}))}
};

// ================= الكاشير =================
const cartTotals=()=>{const sub=st.cart.reduce((a,c)=>a+c.price*c.qty,0);let d=String(st.discount||'').trim();let disc=/%$/.test(d)?sub*parseFloat(d)/100:+d||0;disc=Math.min(Math.max(0,disc),sub);return {sub:r2(sub),disc:r2(disc),total:r2(sub-disc)}};
const inCart=pid=>st.cart.filter(c=>c.pid===pid).reduce((a,c)=>a+c.uq*c.qty,0);
async function addUnit(pid,un,n=1){const p=get(pid);const u=p.units.find(x=>x.n===un);if(!u)return false;
 const left=stockOf(pid)-inCart(pid);
 if(u.q*n>left&&!(await confirmDlg(`المخزون بيقول باقي ${breakdown(p,Math.max(0,left))} من ${esc(p.name)}. بدك تبيع على كل حال؟ بيتسجل نقص بالمخزون بتصلحه بالجرد.`,'بيع على كل حال')))return false;
 const c=st.cart.find(c=>c.pid===pid&&c.unit===u.n);if(c)c.qty+=n;else{st.cart.push({pid,name:p.name,unit:u.n,uq:u.q,price:u.price,qty:n,rx:p.rx});st.cartEnd=true}return true}
function pickUnit(pid){const p=get(pid);const su=sellUnits(p);
 if(su.length===1){addUnit(pid,su[0].n).then(ok=>{if(ok){render();focusPos()}});return}
 const left=stockOf(pid)-inCart(pid);const small=p.units[p.units.length-1].n;
 const b=openDlg(p.name,`<div class="uhint">بالمخزون: ${breakdown(p,stockOf(pid))}${p.shelf?' • '+esc(p.shelf):''}${p.rx?' • <b>بوصفة طبية</b>':''}</div><div class="upick">${su.map(u=>`<button data-pick="${esc(u.n)}" class="${left<u.q?'low':''}"><span><b>${esc(u.n)}</b><small>${u.q>1?'فيها '+num(u.q)+' '+esc(small):'أصغر وحدة'}</small></span><span class="pr">${money(u.price)}</span></button>`).join('')}</div>`);
 b.querySelectorAll('[data-pick]').forEach(x=>x.onclick=async()=>{closeDlg();if(await addUnit(pid,x.dataset.pick)){render()}focusPos()});
}
// حالة الدفع: بتتحدث مع كل حرف بخانة المبلغ، وبتمنع البيع لما المبلغ مش مزبوط
function payInfo(){const t=cartTotals();const raw=String(st.paid??'').trim();const g=raw===''?null:r2(+raw);const T=t.total;
 const dRaw=String(st.discount||'').trim();const dVal=/%$/.test(dRaw)?parseFloat(dRaw):+dRaw||0;
 const warn=st.cart.length&&(/%$/.test(dRaw)?dVal>100:dVal>t.sub)?'الخصم أكبر من المجموع، انحسب بقيمة المجموع كله':'';
 const r={label:'الباقي للزبون',val:0,cls:'',ok:!!st.cart.length,msg:warn,toDebt:false};
 if(!st.cart.length)return r;
 if(st.pay==='cash'){if(g==null)return r;
  if(g<T)return {...r,label:'ناقص',val:r2(T-g),cls:'bad',ok:false,msg:`الزبون دفع أقل من المطلوب بـ ${money(r2(T-g))}. كمّل المبلغ، أو سجّل الناقص دين على زبون.`,toDebt:true};
  return {...r,val:r2(g-T)}}
 if(st.pay==='bank'){r.label='المحوّل';r.val=g??T;if(g==null||g===T)return r;
  return g>T?{...r,label:'زيادة',val:r2(g-T),cls:'bad',ok:false,msg:`المبلغ المحوّل أكثر من المطلوب بـ ${money(r2(g-T))}. صلّح المبلغ.`}
   :{...r,label:'ناقص',val:r2(T-g),cls:'bad',ok:false,msg:`المبلغ المحوّل أقل من المطلوب بـ ${money(r2(T-g))}. صلّح المبلغ، أو سجّل الناقص دين على زبون.`,toDebt:true}}
 // دين
 const left=r2(T-(g||0));const o={...r,label:'بيصير دين',val:Math.max(0,left)};
 if(g!=null&&g>=T)return {...o,cls:'bad',ok:false,msg:g>T?`الدفعة أكثر من المطلوب بـ ${money(r2(g-T))}. صلّحها.`:'الزبون دفع المبلغ كامل، اختار «نقدي» بدل الدين.'};
 if(!st.customer)return {...o,ok:false,msg:'اختار الزبون اللي عليه الدين، أو ضيفه.'};
 const c=get(st.customer);if(!c?.phone)return {...o,ok:false,msg:'الزبون اللي عليه دين لازم يكون إله رقم جوال، عدّله من الزبائن.'};
 return o}
function payBox(){const i=payInfo();return `<div class="chg-box ${i.cls}" id="chgBox"><span id="chgL">${i.label}</span><b id="chgV">${money(i.val)}</b></div>`}
function payHint(){const i=payInfo();return i.msg?`<div class="pay-hint ${i.ok?'':'bad'}" id="payHint"><span>${i.msg}</span>${i.toDebt?'<button class="btn sm" id="toDebt" type="button">سجّل الناقص دين</button>':''}</div>`:'<div id="payHint" hidden></div>'}
function refreshPay(m){const i=payInfo();const box=m.querySelector('#chgBox');if(!box)return;box.className='chg-box '+i.cls;m.querySelector('#chgL').textContent=i.label;m.querySelector('#chgV').textContent=money(i.val);
 m.querySelector('#payHint').outerHTML=payHint();m.querySelector('#sell').disabled=!i.ok;bindToDebt(m)}
function bindToDebt(m){const b=m.querySelector('#toDebt');if(b)b.onclick=()=>{st.pay='debt';render();setTimeout(()=>document.getElementById('cust')?.focus(),0)}}
const focusPos=()=>setTimeout(()=>document.getElementById('posq')?.focus(),0);
VIEW.pos={html(){
 const q=st.q.trim();const ps=products();
 const items=ps.filter(p=>(st.cat<0||p.cat===st.cat)&&(!q||p.name.includes(q)||p.barcode===q||p.barcode.includes(q)||p.type.includes(q))).slice(0,120);
 const t=cartTotals();const given=st.paid===''?null:+st.paid;const custs=all('customer');
 const paidLabel={cash:'المبلغ اللي دفعه الزبون',bank:'المبلغ المحوّل',debt:'دفع هلأ (والباقي دين)'}[st.pay];
 const change=st.pay==='cash'?Math.max(0,(given??t.total)-t.total):0;const left=st.pay==='debt'?Math.max(0,t.total-(given||0)):0;
 return `<header class="top"><div><h1>الكاشير</h1><div class="sub">امسح الباركود أو اكتب الاسم واضغط إدخال • F2 للبحث • F9 لإتمام البيع</div></div><div class="acts"><button class="btn sm" data-go="returns">الفواتير السابقة</button>${st.held.length?`<button class="btn sm" id="heldBtn">فواتير معلقة <em class="badge">${num(st.held.length)}</em></button>`:''}<span class="pill">فاتورة رقم ${num(nextNo('sale'))}</span></div></header>
 <div class="pos"><div class="pos-left">
  <div class="search"><input id="posq" placeholder="باركود أو اسم الصنف…" value="${esc(st.q)}" autocomplete="off" autofocus></div>
  <div class="chips one"><button class="chip ${st.cat<0?'on':''}" data-cat="-1">الكل</button>${CATS.map((c,i)=>ps.some(p=>p.cat===i)?`<button class="chip ${st.cat===i?'on':''}" data-cat="${i}">${c}</button>`:'').join('')}</div>
  <div class="tiles" data-sk="tiles">${items.map(p=>{const s=stockOf(p.id),su=sellUnits(p);return `<button class="tile ${s>0?'':'out'}" data-add="${p.id}"><span class="typ">${esc(p.type)}${p.rx?' • بوصفة':''}</span><b>${esc(p.name)}</b><small>${s>0?'متوفر '+breakdown(p,s):'نفد من المخزون'}</small><span class="pr">${money(su[0]?.price)}${su.length>1?` <small>/ ${esc(su[0].n)}</small>`:''}</span></button>`}).join('')||`<div class="empty">ما لقينا صنف بهالاسم${can('stock')?' • <button class="btn sm" id="quickAdd">أضفه كصنف جديد</button>':''}</div>`}</div>
 </div>
 <div class="card cart"><div class="hd"><h2>الفاتورة ${st.cart.length?`<small class="sub">(${num(st.cart.length)} أصناف)</small>`:''}</h2><div class="acts">${st.cart.length?'<button class="btn sm" id="hold">تعليق</button><button class="btn sm" id="clr">تفريغ</button>':''}</div></div>
  <div class="cart-body" data-sk="cart">
   <div class="cart-items">${st.cart.map((c,i)=>{const p=get(c.pid);const su=p?sellUnits(p):[];return `<div class="ci"><div>${esc(c.name)}${c.rx?' <span class="tag t-or">بوصفة</span>':''}<small>${money(c.price)} لل${esc(c.unit)}</small>${su.length>1?`<select data-us="${i}" aria-label="وحدة البيع">${su.map(u=>`<option ${u.n===c.unit?'selected':''}>${esc(u.n)}</option>`).join('')}</select>`:''}</div><div class="qty"><button data-dec="${i}" aria-label="نقص">−</button><span>${num(c.qty)}</span><button data-inc="${i}" aria-label="زيد">+</button></div><b class="num">${money(c.price*c.qty)}</b></div>`}).join('')||'<div class="empty">ابدأ بإضافة أصناف من اليمين</div>'}</div>
   <div class="row2"><label class="f">طريقة الدفع<select id="pay">${Object.entries(PAY).map(([k,v])=>`<option value="${k}" ${st.pay===k?'selected':''}>${v}</option>`).join('')}</select></label>
    <label class="f">خصم (مبلغ أو ١٠٪)<input id="disc" value="${esc(st.discount)}" inputmode="decimal" placeholder="0"></label></div>
   ${st.pay==='bank'?`<div class="seg apps">${Object.entries(BANKS).map(([k,v])=>`<button data-app="${k}" class="${st.app===k?'on':''}">${v}</button>`).join('')}</div><label class="f">رقم العملية (اختياري)<input id="ref" value="${esc(st.ref||'')}" inputmode="numeric"></label>`:''}
   ${st.pay==='debt'?`<div class="inl"><select id="cust" aria-label="الزبون"><option value="">اختار الزبون اللي عليه الدين</option>${custs.map(c=>`<option value="${c.id}" ${st.customer===c.id?'selected':''}>${esc(c.name)}${c.phone?' • '+esc(c.phone):''}</option>`).join('')}</select><button class="btn sm" id="newCust">+ زبون</button></div>`:''}
  </div>
  <div class="cart-foot">
   ${t.disc?`<div class="sum"><span>المجموع ${money(t.sub)} • خصم</span><span>− ${money(t.disc)}</span></div>`:''}
   <div class="sum total"><span>المطلوب</span><span id="totV">${money(t.total)}</span></div>
   <div class="paid-row"><label class="f">${paidLabel}<input id="paid" inputmode="decimal" value="${esc(st.paid)}" placeholder="${r2(st.pay==='debt'?0:t.total)||''}"></label>
    ${payBox()}</div>
   ${payHint()}
   <button class="btn main" id="sell" ${payInfo().ok?'':'disabled'}>إتمام البيع</button>
  </div>
 </div></div>
 <div class="mob-pay"><span>المطلوب <b>${money(t.total)}</b></span><button class="btn main" id="toCart" ${st.cart.length?'':'disabled'}>الفاتورة (${num(st.cart.length)})</button></div>`},
 after(m){
  const q=m.querySelector('#posq');
  q.oninput=()=>{st.q=q.value;render()};
  q.onkeydown=e=>{if(e.key!=='Enter')return;const v=st.q.trim();if(!v)return;
   const ex=products().find(p=>p.barcode===v);
   if(ex){st.q='';addUnit(ex.id,sellUnits(ex)[0].n).then(()=>{render();focusPos()});return}
   const p=products().find(p=>p.name.includes(v));if(p){st.q='';render();pickUnit(p.id)}else toast('ما لقينا الصنف',true)};
  m.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{st.cat=+b.dataset.cat;render()});
  m.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>pickUnit(b.dataset.add));
  m.querySelectorAll('[data-inc]').forEach(b=>b.onclick=async()=>{const c=st.cart[+b.dataset.inc];if(await addUnit(c.pid,c.unit))render()});
  m.querySelectorAll('[data-dec]').forEach(b=>b.onclick=()=>{const i=+b.dataset.dec;st.cart[i].qty--;if(!st.cart[i].qty)st.cart.splice(i,1);render()});
  m.querySelectorAll('[data-us]').forEach(s=>s.onchange=async()=>{const i=+s.dataset.us,c=st.cart[i],p=get(c.pid),u=p.units.find(x=>x.n===s.value);
   const need=inCart(c.pid)-c.uq*c.qty+u.q*c.qty,have=stockOf(c.pid);if(need>have&&!(await confirmDlg(`المخزون بيقول باقي ${breakdown(p,Math.max(0,have))} من ${esc(p.name)}، وهيك بدك ${breakdown(p,need)}. بدك تبيع على كل حال؟`,'بيع على كل حال'))){render();return}
   const same=st.cart.find((x,j)=>j!==i&&x.pid===c.pid&&x.unit===u.n);if(same){same.qty+=c.qty;st.cart.splice(i,1)}else Object.assign(c,{unit:u.n,uq:u.q,price:u.price});render()});
  const on=(id,ev,fn)=>{const el=m.querySelector('#'+id);if(el)el[ev]=fn};
  on('disc','oninput',e=>{st.discount=e.target.value;render()});
  on('paid','oninput',e=>{st.paid=e.target.value;refreshPay(m)});
  on('pay','onchange',e=>{st.pay=e.target.value;st.paid='';if(st.pay!=='debt')st.customer='';render()});
  on('cust','onchange',e=>{st.customer=e.target.value;refreshPay(m)});bindToDebt(m);
  on('ref','oninput',e=>{st.ref=e.target.value});
  m.querySelectorAll('[data-app]').forEach(b=>b.onclick=()=>{st.app=b.dataset.app;render()});
  on('newCust','onclick',()=>custDlg(null,c=>{st.customer=c.id;render()},true));
  on('clr','onclick',()=>{st.cart=[];st.discount='';st.paid='';render()});
  on('hold','onclick',()=>{st.held.push({cart:st.cart,discount:st.discount,pay:st.pay,customer:st.customer,t:Date.now()});st.cart=[];st.discount='';st.paid='';st.customer='';toast('تعلّقت الفاتورة');render()});
  on('heldBtn','onclick',()=>{const b=openDlg('فواتير معلقة',`<div class="upick">${st.held.map((h,i)=>`<button data-h="${i}"><span><b>${num(h.cart.length)} أصناف</b><small>${fmtTime(h.t)} • ${esc(h.cart.map(c=>c.name).join('، ').slice(0,60))}</small></span><span class="pr">${money(h.cart.reduce((a,c)=>a+c.price*c.qty,0))}</span></button>`).join('')}</div>`);
   b.querySelectorAll('[data-h]').forEach(x=>x.onclick=()=>{const h=st.held.splice(+x.dataset.h,1)[0];if(st.cart.length)st.held.push({cart:st.cart,discount:st.discount,pay:st.pay,customer:st.customer,t:Date.now()});Object.assign(st,{cart:h.cart,discount:h.discount,pay:h.pay,customer:h.customer});closeDlg();render()})});
  on('quickAdd','onclick',()=>productDlg(null,{name:st.q}));
  on('sell','onclick',doSell);
  on('toCart','onclick',()=>m.querySelector('.cart').scrollIntoView({behavior:'smooth',block:'start'}));
 }
};
function doSell(){
 if(!st.cart.length)return;const t=cartTotals();
 const raw=String(st.paid??'').trim();const paid=raw===''?null:r2(+raw);
 if(raw!==''&&isNaN(+raw)){toast('اكتب المبلغ المدفوع أرقام بس',true);return}
 if(st.pay==='cash'){
  const given=paid??t.total;
  if(given<t.total){toast(`المدفوع ${money(given)} أقل من المطلوب ${money(t.total)}. إذا الباقي دين اختار «دين على زبون»`,true);return}
  if(given>t.total){overpayDlg(t,given);return}
  return finishSale({paid:t.total,given});
 }
 if(st.pay==='bank'){
  if(paid!=null&&paid!==t.total){toast(paid>t.total?`المبلغ المحوّل أكثر من المطلوب ${money(t.total)}. صلّحه قبل ما تكمّل`:`المبلغ المحوّل أقل من المطلوب. إذا الباقي دين اختار «دين على زبون»`,true);return}
  return finishSale({paid:t.total});
 }
 // دين
 if(!st.customer){toast('اختار الزبون اللي عليه الدين',true);return}
 const c=get(st.customer);if(!c?.phone){toast('الزبون اللي عليه دين لازم يكون إله رقم جوال، عدّله من الزبائن',true);return}
 if(paid!=null&&paid>=t.total){toast(paid>t.total?`الدفعة أكثر من المطلوب ${money(t.total)}. صلّحها`:'الزبون دفع المبلغ كامل، اختار «نقدي» بدل الدين',true);return}
 finishSale({paid:paid||0});
}
// الزبون دفع أكثر من المطلوب: يا بنرجعله الباقي، يا بنضيفه لرصيده
function overpayDlg(t,given){
 const extra=r2(given-t.total);const custs=all('customer');
 const b=openDlg('الزبون دفع أكثر من المطلوب',`<div class="uhint">المطلوب <b>${money(t.total)}</b> • الزبون دفع <b>${money(given)}</b> • الزيادة <b class="orange">${money(extra)}</b></div>
 <button class="btn navy" id="opBack" autofocus>رجّعتله ${money(extra)} نقدي</button>
 <div class="card" style="padding:12px;display:grid;gap:8px"><b>أو ضيف ${money(extra)} لرصيد زبون</b>
  <div class="inl"><select id="opCust" aria-label="الزبون"><option value="">اختار الزبون</option>${custs.map(c=>`<option value="${c.id}" ${st.customer===c.id?'selected':''}>${esc(c.name)}${c.phone?' • '+esc(c.phone):''}</option>`).join('')}</select><button class="btn sm" id="opNew">+ زبون جديد</button></div>
  <button class="btn" id="opCredit" ${st.customer?'':'disabled'}>ضيفه لرصيد الزبون</button>
  <div class="sub" id="opNote">${st.customer?'':'لازم تختار الزبون أو تضيفه أول.'}</div></div>
 <button class="btn sm" id="opEdit">رجوع وتعديل المبلغ</button>`);
 const sel=b.querySelector('#opCust'),btn=b.querySelector('#opCredit');
 const upd=()=>{btn.disabled=!sel.value;b.querySelector('#opNote').textContent=sel.value?'':'لازم تختار الزبون أو تضيفه أول.'};
 sel.onchange=upd;
 b.querySelector('#opNew').onclick=()=>custDlg(null,c=>{st.customer=c.id;overpayDlg(t,given)});
 b.querySelector('#opBack').onclick=()=>{closeDlg();finishSale({paid:t.total,given,change:extra})};
 b.querySelector('#opEdit').onclick=()=>{closeDlg();setTimeout(()=>document.getElementById('paid')?.focus(),0)};
 btn.onclick=()=>{if(!sel.value)return;st.customer=sel.value;closeDlg();finishSale({paid:t.total,given,credit:extra})};
}
function finishSale({paid,given=null,change=0,credit=0}){
 const t=cartTotals();
 const s=makeSale({lines:st.cart,disc:t.disc,pay:st.pay,app:st.app,ref:st.ref||'',customer:st.customer||null,paid});
 if(given!=null){s.given=r2(given);s.change=r2(change);s.credit=r2(credit);put(s)}
 if(credit>0)put({kind:'cpay',customer:s.customer,amount:r2(credit),t:s.t,method:'cash',note:'زيادة من فاتورة '+s.no,sale:s.id,user:CUR.user?.id});
 st.cart=[];st.discount='';st.paid='';st.customer='';st.pay='cash';st.ref='';render();
 const b=invoiceDlg(s,false,`<button class="btn main" id="newSale" autofocus>فاتورة جديدة</button>`);
 b.querySelector('#newSale').onclick=()=>{closeDlg();focusPos()};setTimeout(()=>b.querySelector('#newSale').focus(),0);
 if(credit>0)toast(`انضاف ${money(credit)} لرصيد ${get(s.customer)?.name||'الزبون'}`);
}

// ================= الفواتير والمرتجعات =================
VIEW.returns={html(){
 const q=st.retQ.trim();const day=st.retDay||isoDay(Date.now());
 let sales=all('sale');
 if(q)sales=sales.filter(s=>String(s.no)===q.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))||s.lines.some(l=>l.name.includes(q)));
 else{const t0=parseDay(day);sales=sales.filter(s=>s.t>=t0&&s.t<t0+864e5)}
 sales.sort((a,b)=>b.t-a.t);const rets=all('ret').sort((a,b)=>b.t-a.t).slice(0,8);
 return `<header class="top"><div><h1>الفواتير والمرتجعات</h1><div class="sub">دوّر على أي فاتورة، اطبعها مرة ثانية، أو رجّع منها أصناف</div></div></header>
 <div class="toolbar"><input id="retQ" placeholder="رقم الفاتورة أو اسم صنف…" value="${esc(st.retQ)}"><input type="date" id="retDay" value="${day}" ${q?'disabled':''}></div>
 <div class="grid two"><div class="card"><div class="scroll"><table class="stack"><thead><tr><th>رقم</th><th>الوقت</th><th>الأصناف</th><th>الدفع</th><th>المبلغ</th><th></th></tr></thead><tbody>
  ${sales.slice(0,150).map(s=>{const rq=returnedQty(s.id);const hasRet=Object.keys(rq).length;return `<tr><td>${num(s.no)}</td><td>${q?fmtDT(s.t):fmtTime(s.t)}</td><td>${esc(s.lines.map(l=>l.name).join('، ').slice(0,50))}</td><td>${payLabel(s)}${s.customer?`<small>${esc(get(s.customer)?.name)}</small>`:''}</td><td class="num">${money(s.total)}${hasRet?' <span class="tag t-warn">فيها مرتجع</span>':''}</td><td><button class="btn sm" data-sale="${s.id}">فتح</button></td></tr>`}).join('')}
 </tbody></table></div>${sales.length?'':'<div class="empty">ما في فواتير</div>'}</div>
 <div class="card"><h2>آخر المرتجعات</h2><div class="list">${rets.map(r=>`<div class="li"><span class="n">مرتجع من فاتورة ${num(r.saleNo)}<small>${fmtDT(r.t)} • ${esc(r.lines.map(l=>l.name).join('، ').slice(0,40))}${r.note?' • '+esc(r.note):''}</small></span><b class="num">${money(r.total)}</b></div>`).join('')||'<div class="empty">ما في مرتجعات</div>'}</div></div></div>`},
 after(m){m.querySelector('#retQ').oninput=e=>{st.retQ=e.target.value;render()};m.querySelector('#retDay').onchange=e=>{st.retDay=e.target.value;render()};
  m.querySelectorAll('[data-sale]').forEach(b=>b.onclick=()=>saleDlg(get(b.dataset.sale)))}
};
function saleDlg(s){
 const rq=returnedQty(s.id);
 const b=invoiceDlg(s,false,`<h2 style="margin:8px 0 0">إرجاع أصناف</h2>
  ${s.lines.map((l,i)=>{const left=l.qty-(rq[i]||0);return `<div class="li"><span class="n">${esc(l.name)}<small>${esc(l.unit)} • انباع ${num(l.qty)}${rq[i]?' • رجع '+num(rq[i]):''}</small></span>${left?`<input class="qin" type="text" inputmode="numeric" autocomplete="off" min="0" max="${left}" value="0" data-ri="${i}" aria-label="كمية الإرجاع">`:'<span class="tag t-ok">رجع كله</span>'}</div>`}).join('')}
  <div class="row2"><label class="f">نرجّع المبلغ<select id="rm"><option value="cash" ${s.pay==='cash'?'selected':''}>نقدي من الدرج</option>${Object.entries(BANKS).map(([k,v])=>`<option value="bank:${k}" ${s.pay==='bank'&&s.app===k?'selected':''}>${v}</option>`).join('')}${s.customer?`<option value="debt" ${s.pay==='debt'?'selected':''}>ينخصم من حساب الزبون</option>`:''}</select></label><label class="f">السبب<input id="rn" placeholder="اختياري"></label></div>
  <button class="btn danger" id="doRet">إرجاع المحدد</button>`);
 b.querySelector('#doRet').onclick=async()=>{const ins=[...b.querySelectorAll('[data-ri]')];
  const over=ins.find(x=>(+x.value||0)>+x.max);if(over){toast(`${s.lines[+over.dataset.ri].name}: أكثر إشي بترجعه ${num(+over.max)} ${s.lines[+over.dataset.ri].unit}`,true);over.focus();return}
  const items=ins.map(x=>({i:+x.dataset.ri,qty:Math.floor(+x.value||0)})).filter(x=>x.qty>0);
  if(!items.length){toast('حدد الكمية اللي بدك ترجعها',true);return}
  const [method,app]=b.querySelector('#rm').value.split(':'),note=b.querySelector('#rn').value;
  const amt=r2(items.reduce((a,x)=>a+(s.lines[x.i].net??s.lines[x.i].price)*x.qty,0));
  if(s.pay==='debt'&&method!=='debt'){const paidBack=all('ret').filter(r=>r.sale===s.id&&r.method!=='debt').reduce((a,r)=>a+r.total,0);const canBack=r2((s.paid||0)-paidBack);
   if(amt>canBack){toast(canBack>0?`الزبون دفع ${money(canBack)} بس من هالفاتورة. رجّعله هالمبلغ نقدي والباقي اختار «ينخصم من حساب الزبون»`:'هالفاتورة دين وما دفع منها إشي، اختار «ينخصم من حساب الزبون»',true);return}}
  if(!(await confirmDlg(`نرجّع ${money(amt)} ${method==='debt'?'من حساب الزبون':method==='bank'?'على '+(BANKS[app]||'التطبيق'):'نقدي من الدرج'} ونرجّع الكمية للمخزون؟`,'إرجاع')))return;
  const r=makeReturn(s,items,method,note,app||'');render();
  const b2=invoiceDlg(r,true,'<button class="btn main" id="ok">تمام</button>');b2.querySelector('#ok').onclick=closeDlg;
  toast('رجع المبلغ '+money(r.total)+' والكمية رجعت للمخزون')};
}
