/* الزبائن والديون، المصاريف، إغلاق الصندوق، التقارير، الإعدادات */
'use strict';
// ================= الزبائن والديون =================
VIEW.cust={html(){
 const q=st.custQ.trim();const cs=all('customer').filter(c=>!q||c.name.includes(q)||(c.phone||'').includes(q)).map(c=>({c,b:custBalance(c.id)})).sort((a,b)=>b.b-a.b);
 const tot=cs.reduce((a,x)=>a+Math.max(0,x.b),0);
 return `<header class="top"><div><h1>الزبائن والديون</h1><div class="sub">البيع بالدين بيتسجل على الزبون، وبتسجل دفعاته لما يسدد</div></div><div class="acts">${cs.some(x=>x.b>0)?'<button class="btn" id="remAll">تذكير كل اللي عليهم</button>':''}<button class="btn navy" id="addC">+ زبون جديد</button></div></header>
 <div class="grid mini4"><div class="card"><span>عدد الزبائن</span><b>${num(cs.length)}</b></div><div class="card"><span>مجموع الديون</span><b class="orange">${money(tot)}</b></div><div class="card"><span>زبائن عليهم دين</span><b>${num(cs.filter(x=>x.b>0).length)}</b></div></div>
 <div class="toolbar"><input id="custQ" placeholder="ابحث بالاسم أو الرقم…" value="${esc(st.custQ)}"></div>
 <div class="card"><div class="scroll"><table class="stack"><thead><tr><th>الزبون</th><th>الهاتف</th><th>آخر شراء</th><th>عليه</th><th></th></tr></thead><tbody>
 ${cs.map(({c,b})=>{const last=all('sale').filter(s=>s.customer===c.id).sort((a,b)=>b.t-a.t)[0];return `<tr class="click" data-c="${c.id}"><td><b>${esc(c.name)}</b>${c.note?`<small>${esc(c.note)}</small>`:''}</td><td dir="ltr" style="text-align:end">${esc(c.phone||'')}</td><td>${last?fmtDate(last.t):'—'}</td><td>${b>0?`<span class="tag t-or">${money(b)}</span>`:b<0?`<span class="tag t-ok">إله ${money(-b)}</span>`:'<span class="tag t-ok">ما عليه</span>'}${c.lastRemind?`<small>آخر تذكير ${fmtDate(c.lastRemind)}</small>`:''}</td><td>${b>0?`<button class="btn sm" data-rem="${c.id}">تذكير</button>`:''}</td></tr>`}).join('')}
 </tbody></table></div>${cs.length?'':'<div class="empty">ما في زبائن</div>'}</div>`},
 after(m){m.querySelector('#addC').onclick=()=>custDlg(null);m.querySelector('#custQ').oninput=e=>{st.custQ=e.target.value;render()};m.querySelectorAll('[data-c]').forEach(r=>r.onclick=e=>{if(e.target.closest('[data-rem]'))return;custView(r.dataset.c)});
  m.querySelectorAll('[data-rem]').forEach(b=>b.onclick=()=>remindDlg(get(b.dataset.rem)));
  m.querySelector('#remAll')?.addEventListener('click',()=>{const ds=all('customer').map(c=>({c,b:custBalance(c.id)})).filter(x=>x.b>0).sort((a,b)=>b.b-a.b);
   const b=openDlg('تذكير الزبائن اللي عليهم دين',`<div class="uhint">اضغط على كل واحد وابعتله، كل رسالة بتفتح جاهزة باسمه ومبلغه.</div><div class="list">${ds.map(x=>`<div class="li"><span class="n">${esc(x.c.name)}<small dir="ltr" style="text-align:end">${esc(x.c.phone||'ما في رقم')}</small></span><b class="num">${money(x.b)}</b><button class="btn sm" data-r1="${x.c.id}">تذكير</button></div>`).join('')}</div>`,{wide:true});
   b.querySelectorAll('[data-r1]').forEach(x=>x.onclick=()=>remindDlg(get(x.dataset.r1)))})}
};
function custDlg(c,done){const isNew=!c;c=c||{name:'',phone:'',note:''};
 const b=openDlg(isNew?'زبون جديد':'تعديل '+c.name,`<form id="cf" class="form"><label class="f">الاسم<input name="name" required value="${esc(c.name)}" autofocus></label><label class="f">رقم الجوال<input name="phone" type="tel" dir="ltr" required value="${esc(c.phone)}" placeholder="059xxxxxxx"></label><label class="f">ملاحظة<input name="note" value="${esc(c.note)}"></label><button class="btn main">حفظ</button></form>`);
 b.querySelector('#cf').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const nm=f.get('name').trim(),ph=(f.get('phone')||'').trim();if(!nm){toast('اكتب اسم الزبون',true);return}
  if(ph.replace(/\D/g,'').length<9){toast('رقم الجوال ناقص، لازم يكون ٩ أرقام أو أكثر',true);return}
  const dup=all('customer').find(x=>x.id!==c.id&&(x.phone||'').replace(/\D/g,'').slice(-9)===ph.replace(/\D/g,'').slice(-9));if(dup&&!(await confirmDlg(`هالرقم مسجّل للزبون «${esc(dup.name)}». بدك تسجّله لزبون ثاني كمان؟`,'سجّله')))return;
  const r=put({...(isNew?{kind:'customer'}:c),name:nm,phone:ph,note:f.get('note')});closeDlg();if(done)done(r);else render();toast('انحفظ الزبون')};
}
function custView(id){const c=get(id);
 const ev=[...all('sale').filter(s=>s.customer===id).map(s=>({t:s.t,l:'فاتورة '+num(s.no)+(s.pay!=='debt'?' ('+PAY[s.pay]+')':''),d:s.total-(s.paid||0),total:s.total})),...all('cpay').filter(x=>x.customer===id).map(x=>({t:x.t,l:'دفعة • '+payLabel(x)+(x.note?' • '+x.note:''),d:-x.amount})),...all('ret').filter(r=>r.customer===id&&r.method==='debt').map(r=>({t:r.t,l:'مرتجع',d:-r.total}))].sort((a,b)=>a.t-b.t);
 let run=0;ev.forEach(e=>{run+=e.d;e.run=run});
 const b=openDlg(c.name,`<div class="uhint">${esc(c.phone||'بدون رقم')}${c.note?' • '+esc(c.note):''}</div><div class="grid mini4" style="margin:0"><div class="card">${custBalance(id)<0?`<span>إله رصيد</span><b class="green">${money(-custBalance(id))}</b>`:`<span>عليه هلأ</span><b class="orange">${money(custBalance(id))}</b>`}</div><div class="card"><span>مجموع مشترياته</span><b>${money(ev.reduce((a,e)=>a+(e.total||0),0))}</b></div></div>
 <h2>كشف الحساب</h2><div class="scroll"><table><thead><tr><th>التاريخ</th><th>البيان</th><th>الحركة</th><th>الرصيد</th></tr></thead><tbody>${ev.slice().reverse().map(e=>`<tr><td>${fmtDate(e.t)}</td><td>${esc(e.l)}</td><td class="${e.d<0?'green':''}">${e.d?money(e.d):'—'}</td><td>${money(e.run)}</td></tr>`).join('')||'<tr><td colspan="4">ما في حركات</td></tr>'}</tbody></table></div>
 <div class="row3"><button class="btn navy" id="pay">تسجيل دفعة</button>${custBalance(id)>0?'<button class="btn wa" id="rem">تذكير واتساب أو رسالة</button>':''}<button class="btn" id="ed">تعديل</button></div>`,{wide:true});
 b.querySelector('#ed').onclick=()=>custDlg(c);b.querySelector('#rem')?.addEventListener('click',()=>remindDlg(c));
 b.querySelector('#pay').onclick=()=>{const b2=openDlg('دفعة من '+c.name,`<div class="uhint">عليه: ${money(custBalance(id))}</div><div class="row2"><label class="f">المبلغ<input id="am" type="text" inputmode="decimal" autocomplete="off" min="0" step="0.01" autofocus></label><label class="f">الطريقة<select id="mt"><option value="cash">نقدي</option>${Object.entries(BANKS).map(([k,v])=>`<option value="bank:${k}">${v}</option>`).join('')}</select></label></div><button class="btn main" id="ok">حفظ</button>`);
  b2.querySelector('#ok').onclick=async()=>{const a=+b2.querySelector('#am').value;if(!a){toast('اكتب المبلغ',true);return}const bal=custBalance(id);if(a>bal&&!(await confirmDlg(bal>0?`عليه ${money(bal)} بس، والدفعة ${money(a)}. الزيادة ${money(r2(a-bal))} بتصير رصيد إله. أكمل؟`:`ما عليه إشي هلأ. الدفعة كلها بتصير رصيد إله. أكمل؟`,'سجّل الدفعة')))return;const [mt,app]=b2.querySelector('#mt').value.split(':');put({kind:'cpay',customer:id,amount:a,t:Date.now(),method:mt,app:app||'',user:CUR.user?.id});render();custView(id);toast('انسجلت الدفعة')}};
}

// ================= المصاريف =================
VIEW.expenses={html(){
 const d=new Date();const m0=+new Date(d.getFullYear(),d.getMonth(),1),pm0=+new Date(d.getFullYear(),d.getMonth()-1,1);
 const es=all('expense').sort((a,b)=>b.t-a.t);const cur=es.filter(e=>e.t>=m0),prev=es.filter(e=>e.t>=pm0&&e.t<m0);
 const by={};cur.forEach(e=>by[e.cat]=(by[e.cat]||0)+e.amount);const mx=Math.max(1,...Object.values(by));
 const sum=a=>a.reduce((x,e)=>x+e.amount,0);
 return `<header class="top"><div><h1>المصاريف</h1><div class="sub">الإيجار والكهرباء والمولد والرواتب وغيرها، عشان تعرف الربح الصافي</div></div><button class="btn navy" id="addE">+ مصروف</button></header>
 <div class="grid mini4"><div class="card"><span>مصاريف هذا الشهر</span><b>${money(sum(cur))}</b></div><div class="card"><span>الشهر الماضي</span><b>${money(sum(prev))}</b></div></div>
 <div class="grid two"><div class="card"><div class="scroll"><table class="stack"><thead><tr><th>التاريخ</th><th>البند</th><th>ملاحظة</th><th>الطريقة</th><th>المبلغ</th><th></th></tr></thead><tbody>
 ${es.slice(0,150).map(e=>`<tr><td>${fmtDate(e.t)}</td><td>${esc(e.cat)}</td><td>${esc(e.note||'')}</td><td>${e.method==='bank'?'بنكي':'نقدي'}</td><td class="num">${money(e.amount)}</td><td><button class="btn sm" data-de="${e.id}" aria-label="حذف">حذف</button></td></tr>`).join('')}
 </tbody></table></div>${es.length?'':'<div class="empty">ما في مصاريف مسجلة</div>'}</div>
 <div class="card"><h2>هذا الشهر حسب البند</h2>${Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="hbar"><span>${esc(k)}</span><i style="width:${v/mx*100}%"></i><b>${money(v)}</b></div>`).join('')||'<div class="empty">ما في</div>'}</div></div>`},
 after(m){m.querySelector('#addE').onclick=expDlg;m.querySelectorAll('[data-de]').forEach(b=>b.onclick=async()=>{if(await confirmDlg('نحذف هالمصروف؟','حذف',true)){remove(b.dataset.de);render()}})}
};
function expDlg(){const b=openDlg('مصروف جديد',`<div class="row2"><label class="f">البند<select id="ec">${EXP_CATS.map(c=>`<option>${c}</option>`).join('')}</select></label><label class="f">المبلغ<input id="ea" type="text" inputmode="decimal" autocomplete="off" min="0" step="0.01" autofocus></label></div>
 <div class="row2"><label class="f">التاريخ<input type="date" id="ed" value="${isoDay(Date.now())}"></label><label class="f">من وين<select id="em"><option value="cash">نقدي من الدرج</option><option value="bank">بنكي</option></select></label></div><label class="f">ملاحظة<input id="en"></label><button class="btn main" id="ok">حفظ</button>`);
 b.querySelector('#ok').onclick=()=>{const a=+b.querySelector('#ea').value;if(!a){toast('اكتب المبلغ',true);return}const dd=b.querySelector('#ed').value;if(!dd){toast('اكتب التاريخ',true);return}if(parseDay(dd)>+today0()){toast('تاريخ المصروف ما بصير يكون بالمستقبل',true);return}const t=dd===isoDay(Date.now())?Date.now():parseDay(dd)+12*36e5;
  put({kind:'expense',cat:b.querySelector('#ec').value,amount:a,t,method:b.querySelector('#em').value,note:b.querySelector('#en').value,user:CUR.user?.id});closeDlg();render();toast('انسجل المصروف')};
}

// ================= إغلاق الصندوق =================
VIEW.close={html(){
 const t0=+today0();const c=cashOfDay(t0);const done=all('close').find(x=>x.day===isoDay(t0));const hist=all('close').sort((a,b)=>b.t-a.t).slice(0,14);
 const prev=hist.find(x=>x.day!==isoDay(t0));const opening=st.cOpen!==undefined?st.cOpen:(prev?prev.counted-(prev.taken||0):0);
 const exp=r2(+opening+c.net);const counted=st.cCount;const diff=counted===''||counted==null?null:r2(+counted-exp);
 const ag=agg(t0,Date.now()+1);
 return `<header class="top"><div><h1>إغلاق الصندوق</h1><div class="sub">آخر الدوام: عدّ المصاري بالدرج وقارنها مع اللي لازم يكون</div></div></header>
 ${done?`<div class="card ok-card">تسكّر صندوق اليوم الساعة ${fmtTime(done.t)} • ${done.diff===0?'مطابق':'الفرق '+money(done.diff)}</div>`:''}
 <div class="grid two"><div class="card"><h2>صندوق اليوم</h2>
  <div class="sum"><span>رصيد أول الدوام</span><b>${money(opening)}</b></div>
  <div class="sum"><span>+ مبيعات نقدية</span><b>${money(c.sales)}</b></div>
  <div class="sum"><span>+ دفعات زبائن نقدي</span><b>${money(c.cp)}</b></div>
  <div class="sum"><span>− مرتجعات نقدي</span><b>${money(c.ret)}</b></div>
  <div class="sum"><span>− مصاريف من الدرج</span><b>${money(c.exp)}</b></div>
  <div class="sum"><span>− دفعات للموردين من الدرج</span><b>${money(c.sp)}</b></div>
  <div class="sum total"><span>لازم يكون بالدرج</span><span>${money(exp)}</span></div>
  <div class="row2"><label class="f">رصيد أول الدوام<input id="cOpen" type="text" inputmode="decimal" autocomplete="off" step="0.01" value="${esc(opening)}"></label><label class="f">المبلغ اللي عدّيته فعلياً<input id="cCount" type="text" inputmode="decimal" autocomplete="off" step="0.01" value="${esc(counted??'')}" placeholder="عدّ الدرج واكتبه"></label></div>
  ${diff!=null?`<div class="sum total"><span>الفرق</span><span class="${diff<0?'red':diff>0?'green':''}">${diff===0?'مطابق':money(diff)}</span></div>`:''}
  <div class="row2"><label class="f">سحبنا من الدرج (للبيت أو البنك)<input id="cTake" type="text" inputmode="decimal" autocomplete="off" min="0" step="0.01" value="${esc(st.cTake||'')}" placeholder="0"></label><label class="f">ملاحظة<input id="cNote" value="${esc(st.cNote||'')}"></label></div>
  <button class="btn main" id="cSave" ${counted===''||counted==null?'disabled':''}>تسكير الصندوق</button></div>
 <div class="card"><h2>ملخص اليوم</h2><div class="sum"><span>عدد الفواتير</span><b>${num(ag.n)}</b></div><div class="sum"><span>كل المبيعات</span><b>${money(ag.s)}</b></div>
  <div class="sum"><span>نقدي</span><b>${money(ag.byPay.cash||0)}</b></div>${Object.entries(BANKS).map(([k,v])=>`<div class="sum"><span>${v}</span><b>${money(ag.byPay['app:'+k]||0)}</b></div>`).join('')}<div class="sum"><span>دين على زبائن</span><b>${money(ag.byPay.debt||0)}</b></div><div class="sum"><span>خصومات</span><b>${money(ag.disc)}</b></div>${can('cost')?`<div class="sum"><span>الربح</span><b>${money(ag.gp)}</b></div>`:''}
  <h2>إغلاقات سابقة</h2><div class="list">${hist.map(h=>`<div class="li"><span class="n">${fmtDate(parseDay(h.day))}<small>${esc(get(h.user)?.name||'')}${h.note?' • '+esc(h.note):''}</small></span><span class="tag ${h.diff===0?'t-ok':h.diff<0?'t-bad':'t-warn'}">${h.diff===0?'مطابق':money(h.diff)}</span></div>`).join('')||'<div class="empty">ما في</div>'}</div></div></div>`},
 after(m){const on=(id,k)=>{const el=m.querySelector('#'+id);el.oninput=()=>{st[k]=el.value;if(k!=='cNote'&&k!=='cTake')render()}};on('cOpen','cOpen');on('cCount','cCount');on('cTake','cTake');on('cNote','cNote');
  m.querySelector('#cSave').onclick=async()=>{const t0=+today0();const c=cashOfDay(t0);const opening=+m.querySelector('#cOpen').value||0;const cRaw=m.querySelector('#cCount').value.trim();if(cRaw===''){toast('اكتب المبلغ اللي عدّيته بالدرج',true);return}const counted=+cRaw;const expd=r2(opening+c.net);
   if((+st.cTake||0)>counted){toast(`ما بتقدر تسحب ${money(+st.cTake)} والدرج فيه ${money(counted)}`,true);return}
   if(all('close').some(x=>x.day===isoDay(t0))&&!(await confirmDlg('الصندوق متسكّر اليوم من قبل. بدك تسكّره من جديد بالأرقام الجديدة؟','سكّره من جديد')))return;
   const old=all('close').find(x=>x.day===isoDay(t0));
   put({...(old||{kind:'close'}),day:isoDay(t0),t:Date.now(),opening,expected:expd,counted,diff:r2(counted-expd),taken:+st.cTake||0,note:st.cNote||'',user:CUR.user?.id,...c});
   st.cCount='';st.cTake='';st.cNote='';delete st.cOpen;render();toast('تسكّر الصندوق')}}
};

// ================= التقارير =================
const PRESETS=[['today','اليوم'],['yday','أمس'],['week','هذا الأسبوع'],['lweek','الأسبوع الماضي'],['month','هذا الشهر'],['lmonth','الشهر الماضي'],['d30','آخر ٣٠ يوم'],['year','هذه السنة'],['custom','فترة مخصصة']];
function rangeOf(k){const t0=today0(),d=new Date(t0),dow=(d.getDay()+1)%7,w0=addDays(t0,-dow);
 switch(k){case 'today':return [+t0,+addDays(t0,1)];case 'yday':return [+addDays(t0,-1),+t0];case 'week':return [+w0,+addDays(t0,1)];case 'lweek':return [+addDays(w0,-7),+w0];
  case 'month':return [+new Date(d.getFullYear(),d.getMonth(),1),+addDays(t0,1)];case 'lmonth':return [+new Date(d.getFullYear(),d.getMonth()-1,1),+new Date(d.getFullYear(),d.getMonth(),1)];
  case 'd30':return [+addDays(t0,-29),+addDays(t0,1)];case 'year':return [+new Date(d.getFullYear(),0,1),+addDays(t0,1)];
  default:return [st.rFrom?parseDay(st.rFrom):+addDays(t0,-6),st.rTo?parseDay(st.rTo)+864e5:+addDays(t0,1)]}}
const RT_ALL=[['sum','الملخص'],['prod','الأصناف'],['time','الأيام والساعات'],['stock','المخزون والراكد'],['staff','الموظفين']];
// تبويب الموظفين بس إذا في أكثر من حدا بيبيع
const RT=()=>RT_ALL.filter(([v])=>v!=='staff'||new Set(all('sale').slice(-500).map(s=>s.user)).size>1);
VIEW.reports={html(){
 const k=st.rp||'month';const [a,b]=rangeOf(k);const len=b-a;const A=agg(a,b),B=agg(a-len,a);const tab=RT().some(([v])=>v===st.rTab)?st.rTab:'sum';
 let body='';
 if(tab==='sum'){
  const rows=[['المبيعات',A.s,B.s],['المرتجعات',A.ret,B.ret],['صافي المبيعات',A.net,B.net],['تكلفة البضاعة المباعة',A.cost,B.cost],['إجمالي الربح',A.gp,B.gp],['المصاريف',A.exp,B.exp],['صافي الربح',A.np,B.np],['الخصومات',A.disc,B.disc],['متوسط الفاتورة',A.avg,B.avg]];
  body=`<div class="grid kpis"><div class="card kpi today"><h3>صافي المبيعات</h3><div class="big">${money(A.net)}</div><div class="row"><span>مقابل الفترة اللي قبلها</span>${chg(A.net,B.net)}</div></div><div class="card kpi"><h3>إجمالي الربح</h3><div class="big">${money(A.gp)}</div><div class="row"><span>هامش ${num(A.net?Math.round(A.gp/A.net*100):0)}٪</span>${chg(A.gp,B.gp)}</div></div><div class="card kpi"><h3>صافي الربح بعد المصاريف</h3><div class="big ${A.np<0?'red':''}">${money(A.np)}</div><div class="row"><span>الفواتير ${num(A.n)}</span>${chg(A.np,B.np)}</div></div></div>
  <div class="card" style="margin-top:14px"><table class="stack"><thead><tr><th>البند</th><th>هذه الفترة</th><th>الفترة اللي قبلها</th><th>التغير</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td class="num"><b>${money(r[1])}</b></td><td class="num">${money(r[2])}</td><td>${chg(r[1],r[2])}</td></tr>`).join('')}<tr><td>عدد الفواتير</td><td><b>${num(A.n)}</b></td><td>${num(B.n)}</td><td>${chg(A.n,B.n)}</td></tr></tbody></table></div>
  <div class="card" style="margin-top:14px"><h2>طرق الدفع</h2>${[['cash','نقدي'],...Object.entries(BANKS).map(([k2,v])=>['app:'+k2,v]),['debt','دين على زبائن']].map(([k2,v])=>`<div class="hbar"><span>${v}</span><i style="width:${(A.byPay[k2]||0)/Math.max(1,A.s)*100}%"></i><b>${money(A.byPay[k2]||0)}</b></div>`).join('')}</div>`;
 }else if(tab==='prod'){
  const rows=Object.keys(A.byP).map(id=>{const p=get(id);let q=0,c=0;for(const s of all('sale'))if(s.t>=a&&s.t<b)for(const l of s.lines)if(l.pid===id){c+=l.cost*l.qty}q=A.byQ[id];return {p,v:A.byP[id],q,c}}).filter(x=>x.p).sort((x,y)=>y.v-x.v);
  body=`<div class="card"><div class="hd"><h2>مبيعات الأصناف</h2><button class="btn sm" id="rcsv">تصدير</button></div><div class="scroll"><table class="stack"><thead><tr><th>الصنف</th><th>الكمية</th><th>المبيعات</th><th>الربح</th><th>الهامش</th></tr></thead><tbody>${rows.slice(0,200).map(x=>`<tr><td><b>${esc(x.p.name)}</b><small>${esc(x.p.type)}</small></td><td>${breakdown(x.p,x.q)}</td><td class="num">${money(x.v)}</td><td class="num">${money(x.v-x.c)}</td><td>${num(x.v?Math.round((x.v-x.c)/x.v*100):0)}٪</td></tr>`).join('')}</tbody></table></div></div>`;
  st._csv=[['الصنف','النوع','الكمية بأصغر وحدة','المبيعات','الربح'],...rows.map(x=>[x.p.name,x.p.type,x.q,r2(x.v),r2(x.v-x.c)])];
 }else if(tab==='cat'){
  const mk=(o,lab)=>{const e=Object.entries(o).sort((x,y)=>y[1]-x[1]);const mx=Math.max(1,...e.map(x=>x[1]));return e.map(([k2,v])=>`<div class="hbar"><span>${esc(lab(k2))}</span><i style="width:${v/mx*100}%"></i><b>${money(v)}</b></div>`).join('')||'<div class="empty">ما في</div>'};
  body=`<div class="grid two"><div class="card"><h2>حسب التصنيف</h2>${mk(A.byCat,k2=>CATS[k2]||k2)}</div><div class="card"><h2>حسب نوع الصنف</h2>${mk(A.byType,x=>x)}</div></div>`;
 }else if(tab==='time'){
  const days=[];for(let t=a;t<b&&days.length<62;t=+addDays(new Date(t),1))days.push({v:agg(t,+addDays(new Date(t),1)).net,l:{l:new Date(t).getDate(),t:fmtDate(t)}});
  const wd=Array(7).fill(0),wn=Array(7).fill(0);days.forEach((d,i)=>{const w=new Date(+addDays(new Date(a),i)).getDay();wd[w]+=d.v;wn[w]++});
  const names=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];const order=[6,0,1,2,3,4,5];
  body=`<div class="card"><h2>المبيعات يوم بيوم</h2>${bars(days.map(d=>d.v),days.map(d=>d.l))}</div>
  <div class="grid two"><div class="card"><h2>متوسط كل يوم بالأسبوع</h2>${order.map(i=>`<div class="hbar"><span>${names[i]}</span><i style="width:${wn[i]?(wd[i]/wn[i])/Math.max(1,...wd.map((v,j)=>wn[j]?v/wn[j]:0))*100:0}%"></i><b>${money(wn[i]?wd[i]/wn[i]:0)}</b></div>`).join('')}</div>
  <div class="card"><h2>حسب الساعة</h2>${bars(A.byHour.slice(8,22),A.byHour.slice(8,22).map((v,i)=>({l:num(((i+7)%12)+1),t:'الساعة '+(8+i)})))}</div></div>`;
 }else if(tab==='staff'){
  const by={};for(const s of all('sale'))if(s.t>=a&&s.t<b){const k2=s.user||'-';by[k2]=by[k2]||{n:0,v:0};by[k2].n++;by[k2].v+=s.total}
  body=`<div class="card"><table class="stack"><thead><tr><th>الموظف</th><th>الفواتير</th><th>المبيعات</th><th>متوسط الفاتورة</th></tr></thead><tbody>${Object.entries(by).sort((x,y)=>y[1].v-x[1].v).map(([u,x])=>`<tr><td>${esc(get(u)?.name||'غير معروف')}</td><td>${num(x.n)}</td><td class="num">${money(x.v)}</td><td class="num">${money(x.v/x.n)}</td></tr>`).join('')}</tbody></table></div>`;
 }else if(tab==='stock'){
  const ps=products();const byT={};let tv=0,ts=0;ps.forEach(p=>{const s=Math.max(0,stockOf(p.id));const v=s*cpb(p);tv+=v;ts+=s/p.units[0].q*p.units[0].price;byT[p.type]=(byT[p.type]||0)+v});
  const exps=[];ps.forEach(p=>liveBatches(p.id).forEach(bt=>{const d=daysTo(bt.exp);if(d<=180)exps.push({p,bt,d,q:batchQty(bt.id)})}));exps.sort((x,y)=>x.d-y.d);
  body=`<div class="grid mini4"><div class="card"><span>قيمة المخزون بسعر الشراء</span><b>${money(tv)}</b></div><div class="card"><span>قيمته بسعر البيع</span><b>${money(ts)}</b></div><div class="card"><span>الربح المتوقع منه</span><b>${money(ts-tv)}</b></div></div>
  <div class="grid two"><div class="card"><h2>قيمة المخزون حسب النوع</h2>${Object.entries(byT).sort((x,y)=>y[1]-x[1]).map(([k2,v])=>`<div class="hbar"><span>${esc(k2)}</span><i style="width:${v/Math.max(1,...Object.values(byT))*100}%"></i><b>${money(v)}</b></div>`).join('')}</div>
  <div class="card"><div class="hd"><h2>صلاحيات خلال ٦ شهور</h2><button class="btn sm" id="rcsv">تصدير</button></div><div class="list">${exps.slice(0,40).map(x=>`<div class="li"><span class="n">${esc(x.p.name)}<small>دفعة ${esc(x.bt.no)} • ${breakdown(x.p,x.q)}</small></span><span class="tag ${x.d<=0?'t-bad':x.d<=90?'t-warn':'t-ok'}">${fmtDate(x.bt.exp)}</span></div>`).join('')||'<div class="empty">ما في</div>'}</div></div></div>`;
  st._csv=[['الصنف','الدفعة','الكمية','تاريخ الانتهاء','باقي أيام'],...exps.map(x=>[x.p.name,x.bt.no,breakdown(x.p,x.q),isoDay(x.bt.exp),x.d])];
 }
 if(tab==='stock'){
  const lastSale={};for(const s of all('sale'))for(const l of s.lines)lastSale[l.pid]=Math.max(lastSale[l.pid]||0,s.t);
  const rows=products().filter(p=>stockOf(p.id)>0&&(!lastSale[p.id]||lastSale[p.id]<Date.now()-30*864e5)).map(p=>({p,l:lastSale[p.id]||0,v:stockOf(p.id)*cpb(p)})).sort((x,y)=>y.v-x.v);
  body+=`<div class="card" style="margin-top:14px"><h2>أصناف عليها مخزون وما انباعت من ٣٠ يوم أو أكثر</h2><div class="scroll"><table class="stack"><thead><tr><th>الصنف</th><th>بالمخزون</th><th>آخر بيع</th><th>قيمتها</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.p.name)}</td><td>${breakdown(x.p,stockOf(x.p.id))}</td><td>${x.l?fmtDate(x.l):'ما انباع أبداً'}</td><td class="num">${money(x.v)}</td></tr>`).join('')}</tbody></table></div>${rows.length?'':'<div class="empty">كل الأصناف عم تتحرك</div>'}</div>`;
 }
 return `<header class="top"><div><h1>التقارير</h1><div class="sub">${fmtDate(a)} لـ ${fmtDate(b-1)} • المقارنة مع نفس المدة اللي قبلها</div></div></header>
 <div class="toolbar"><select id="rp">${PRESETS.map(([v,l])=>`<option value="${v}" ${k===v?'selected':''}>${l}</option>`).join('')}</select>${k==='custom'?`<input type="date" id="rFrom" value="${esc(st.rFrom||isoDay(a))}"><input type="date" id="rTo" value="${esc(st.rTo||isoDay(b-1))}">`:''}</div>
 <div class="seg tabs">${RT().map(([v,l])=>`<button data-rt="${v}" class="${tab===v?'on':''}">${l}</button>`).join('')}</div>
 <div style="margin-top:14px">${body}</div>`},
 after(m){m.querySelector('#rp').onchange=e=>{st.rp=e.target.value;render()};m.querySelectorAll('[data-rt]').forEach(b=>b.onclick=()=>{st.rTab=b.dataset.rt;render()});
  m.querySelector('#rFrom')?.addEventListener('change',e=>{st.rFrom=e.target.value;render()});m.querySelector('#rTo')?.addEventListener('change',e=>{st.rTo=e.target.value;render()});
  m.querySelector('#rcsv')?.addEventListener('click',()=>download('تقرير-'+st.rTab+'-'+isoDay(Date.now())+'.csv',csv(st._csv)))}
};

// ================= الإعدادات =================
VIEW.settings={html(){
 const S=settings();const sy=syncCfg();const us=all('user');
 return `<header class="top"><div><h1>الإعدادات</h1><div class="sub">بيانات الصيدلية، المستخدمين، الربط بين الأجهزة، والنسخ الاحتياطي</div></div></header>
 ${S.sample?`<div class="card warn-card"><b>البرنامج شغّال ببيانات تجريبية.</b> لما تكون جاهز تبدأ فعلياً، امسحها من هون وابدأ بأصنافك الحقيقية. <button class="btn danger sm" id="clearSample">امسح التجريبي وابدأ نظيف</button></div>`:''}
 <div class="grid two"><div class="card"><h2>بيانات الصيدلية (بتطلع على الفاتورة)</h2><form id="sf" class="form">
  <label class="f">اسم الصيدلية<input name="name" value="${esc(S.name)}"></label><label class="f">العنوان<input name="address" value="${esc(S.address)}"></label>
  <div class="row2"><label class="f">الهاتف<input name="phone" type="tel" dir="ltr" value="${esc(S.phone)}"></label><label class="f">الدوام<input name="hours" value="${esc(S.hours)}"></label></div>
  <label class="f">آخر سطر بالفاتورة<input name="footer" value="${esc(S.footer)}"></label>
  <div class="row2"><label class="f">حجم ورق الطباعة<select name="paper">${[['a5','A5 (نص ورقة)'],['a4','A4'],['80mm','ورق كاشير ٨٠ ملم']].map(([v,l])=>`<option value="${v}" ${S.paper===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="f">رقم المشتغل المرخص (اختياري)<input name="taxNo" value="${esc(S.taxNo||'')}"></label></div>
  <details class="more"><summary>أرقام التحويل وإعدادات ثانية</summary><h2>أرقام استقبال التحويلات (بتطلع بالفاتورة ورسائل التذكير)</h2>
  <div class="row3">${Object.entries(BANKS).map(([k,v])=>`<label class="f">${v}<input name="pn_${k}" dir="ltr" ${k==='bop'?'':'inputmode="numeric"'} value="${esc((S.payNums||{})[k]||'')}" placeholder="${k==='bop'?'رقم الحساب أو الجوال':'رقم الجوال'}"></label>`).join('')}</div>
  <label class="f">مفتاح الدولة لأرقام الجوال<input name="cc" dir="ltr" value="${esc(S.cc||'970')}" inputmode="numeric"></label>
  <div class="row2"><label class="f">نبّهني قبل انتهاء الصلاحية بـ (يوم)<input name="expDays" type="text" inputmode="numeric" autocomplete="off" min="7" value="${esc(S.expDays||90)}"></label></div></details>
  <button class="btn main">حفظ</button></form></div>
 <div class="card"><div class="hd"><h2>المستخدمين والصلاحيات</h2><button class="btn sm" id="addU">+ مستخدم</button></div>
  <div class="list">${us.map(u=>`<div class="li"><span class="av">${esc(u.name[0]||'؟')}</span><span class="n">${esc(u.name)}<small>${ROLES[u.role]}${u.pin?' • برقم سري':''}</small></span><button class="btn sm" data-eu="${u.id}">تعديل</button></div>`).join('')}</div>
  <div class="uhint"><b>المدير واحد بس</b> وإله رقم سري: بيضيف الأصناف والمخزون والأسعار والمشتريات وبيشوف التقارير. <b>الكاشير:</b> بيفتحله البرنامج على شاشة البيع مباشرة، وما بيشوف تقارير ولا مبيعات اليوم ولا مخزون ولا أسعار شراء. المرتجعات ودفعات الزبائن وإغلاق الصندوق عند المدير.<br>كل جهاز بيتذكّر المستخدم اللي دخل عليه. للتبديل اضغط على اسمك.</div></div></div>
 <div class="grid two"><div class="card"><h2>الربط بين الأجهزة والموقع</h2>
  <p class="sub">لما تربط البرنامج بقاعدة بيانات سوبابيس، كل الأجهزة بتشوف نفس الأصناف والمبيعات، والموقع بياخد الأصناف والأسعار منها. كل جهاز بيضل شغّال لو قطع النت وبيزامن لما يرجع.</p>
  <div id="syncPill2" class="pill">${SYNC.state==='ok'?'متصل ومتزامن':syncReady()?'مربوط':'مش مربوط لسا'}${SYNC.err?' • '+esc(SYNC.err):''}</div>
  <form id="syf" class="form"><div class="uhint">رابط قاعدة البيانات جاهز. اكتب بس إيميل حساب الصيدلية وكلمة السر واضغط «ربط».</div><details class="more"><summary>رابط قاعدة البيانات والمفتاح</summary><label class="f">رابط المشروع<input name="url" dir="ltr" placeholder="https://xxxx.supabase.co" value="${esc(sy.url||SB_DEFAULT.url)}"></label><label class="f">المفتاح العام (anon key)<input name="key" dir="ltr" value="${esc(sy.key||SB_DEFAULT.key)}"></label></details>
  <div class="row2"><label class="f">إيميل حساب الصيدلية<input name="email" type="email" dir="ltr" value="${esc(sy.email||'')}"></label><label class="f">كلمة السر<input name="pw" type="password" autocomplete="off"></label></div>
  <div class="row2"><button class="btn navy">ربط</button>${syncReady()?'<button type="button" class="btn" id="syncNow">زامن هلأ</button>':''}</div></form>
  <div class="uhint">كلمة السر ما بتنحفظ على الجهاز، بنحتاجها مرة وحدة بس عشان نربط.</div></div>
 <div class="card"><h2>النسخ الاحتياطي</h2><p class="sub">نزّل نسخة كاملة من كل البيانات بملف، واحفظه على فلاشة أو بالإيميل. بتقدر ترجّعه على أي جهاز.</p>
  <div class="row2"><button class="btn navy" id="bk">تنزيل نسخة احتياطية</button><label class="btn file">استرجاع من ملف<input type="file" id="rs" accept=".json,application/json" hidden></label></div>
  <div class="sub">آخر نسخة: ${DB.meta.lastBackup?fmtDT(DB.meta.lastBackup):'ما في'} • عدد السجلات ${num(DB.recs.size)}</div></div></div>`},
 after(m){
  m.querySelector('#sf').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const S=settings();put({...S,name:f.get('name'),address:f.get('address'),phone:f.get('phone'),hours:f.get('hours'),footer:f.get('footer'),paper:f.get('paper'),taxNo:f.get('taxNo'),cc:(f.get('cc')||'970').replace(/\D/g,''),payNums:Object.fromEntries(Object.keys(BANKS).map(k=>[k,(f.get('pn_'+k)||'').trim()])),expDays:+f.get('expDays')||90});document.getElementById('brandName').textContent=f.get('name');toast('انحفظت الإعدادات');render()};
  m.querySelector('#addU').onclick=()=>userDlg(null);m.querySelectorAll('[data-eu]').forEach(b=>b.onclick=()=>userDlg(get(b.dataset.eu)));
  m.querySelector('#clearSample')?.addEventListener('click',async()=>{if(!(await confirmDlg('بنمسح كل البيانات التجريبية (أصناف، مبيعات، موردين، زبائن) وبيضل اسم الصيدلية والمستخدمين. ما بترجع. أكمل؟','امسح وابدأ نظيف',true)))return;
   if(syncReady()){for(const r of [...DB.recs.values()])if(!r.del&&r.kind!=='settings'&&r.kind!=='user')put({...r,del:true},true);rebuildIndex();const s=settings();s.sample=false;put(s);saveNow()}else{const keep=[settings(),...all('user')];wipe();keep.forEach(r=>put({...r,sample:false},true));const s=settings();s.sample=false;put(s);rebuildIndex();saveNow()}toast('صار البرنامج نظيف، ابدأ بإضافة أصنافك');go('stock')});
  m.querySelector('#syf').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const url=f.get('url').trim(),key=f.get('key').trim();
   if(!url||!key||!f.get('email').trim()||!f.get('pw')){toast('عبّي الرابط والمفتاح والإيميل وكلمة السر',true);return}
   const sample=!!settings().sample,first=!syncReady();
   if(first&&sample&&!(await confirmDlg('على هالجهاز في بيانات تجريبية. بنمسحها من هالجهاز بس وبنجيب بيانات الصيدلية الحقيقية من قاعدة البيانات، عشان التجريبي ما يوصل للأجهزة الثانية والموقع. أكمل؟','امسح التجريبي واربط',true)))return;
   try{const j=await sbLogin(url,key,f.get('email').trim(),f.get('pw'));
    DB.meta.sync={url,key,email:f.get('email').trim(),refresh:j.refresh_token};TOKEN={v:j.access_token,exp:Date.now()+j.expires_in*1000};
    if(first){
     delete DB.meta.cursor;
     if(sample){// بنمسح التجريبي وبنجيب الحقيقي، وإذا قاعدة البيانات فاضية بنضل على المستخدمين واسم الصيدلية
      const keepU=all('user'),keepS={...settings(),sample:false};const me=CUR.user?.id;wipe();
      const cu=CUR.user;CUR.user=null;await syncNow();CUR.user=cu;if(SYNC.state==='error')throw new Error(SYNC.err);
      if(!all('user').length)keepU.forEach(u=>put({...u},true));
      if(!get('settings'))put(keepS,true);
      CUR.user=get(me)||all('user').find(u=>u.role==='admin')||all('user')[0]||null;rememberUser(CUR.user);renderNav();
     }else for(const id of DB.recs.keys())dirty.add(id); // بيانات حقيقية على هالجهاز: بتنبعت كلها
    }
    await saveNow();startSync();toast('انربط البرنامج');render()}catch(err){toast(err instanceof TypeError?'ما قدرنا نوصل لقاعدة البيانات، تأكد إن النت شغّال وجرب مرة ثانية':(err.message||'ما زبط الربط'),true)}};
  m.querySelector('#syncNow')?.addEventListener('click',()=>syncNow().then(render));
  m.querySelector('#bk').onclick=()=>{DB.meta.lastBackup=Date.now();saveNow();const data=JSON.stringify({app:'sallaq-pos',v:3,at:Date.now(),meta:DB.meta,recs:[...DB.recs.values()]});download('نسخة-صيدلية-السلاق-'+isoDay(Date.now())+'.json',data,'application/json')};
  m.querySelector('#rs').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const j=JSON.parse(await file.text());if(j.app!=='sallaq-pos'||!Array.isArray(j.recs))throw 0;
   if(!(await confirmDlg(`الملف فيه ${num(j.recs.length)} سجل من تاريخ ${fmtDT(j.at)}. بنستبدل فيه كل البيانات اللي على هالجهاز. أكمل؟`,'استرجاع',true)))return;
   wipe();DB.meta=j.meta||{};for(const r of j.recs){DB.recs.set(r.id,r);IDX[r.kind]?.set(r.id,r);dirty.add(r.id)}rebuildIndex();const me=get(CUR.user?.id)||all('user').find(u=>u.role==='admin');rememberUser(me||null);await saveNow();toast('رجعت البيانات');if(me)go('home');else askUser()}catch(err){toast('هالملف مش نسخة احتياطية من البرنامج',true)}};
 }
};
function userDlg(u){const isNew=!u;u=u||{name:'',role:'cashier',pin:''};
 const b=openDlg(isNew?'مستخدم جديد':'تعديل '+u.name,`<form id="uf" class="form"><label class="f">الاسم<input name="name" required value="${esc(u.name)}" autofocus></label>
 <label class="f">الدور<select name="role">${Object.entries(ROLES).filter(([k])=>k==='cashier'||k===u.role||(k==='admin'&&!all('user').some(x=>x.role==='admin'&&x.id!==u.id))).map(([k,v])=>`<option value="${k}" ${u.role===k?'selected':''}>${v}</option>`).join('')}</select></label>
 <label class="f">رقم سري ${u.pin?'(فاضي يعني ما بيتغير)':'(اختياري)'}<input name="pin" type="password" inputmode="numeric" autocomplete="new-password"></label>
 ${u.pin?'<label class="ck"><input type="checkbox" name="nopin"> شيل الرقم السري</label>':''}
 <div class="row2"><button class="btn main">حفظ</button>${!isNew&&u.id!==CUR.user?.id?'<button type="button" class="btn danger" id="delU">حذف</button>':''}</div></form>`);
 b.querySelector('#uf').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
  if(!isNew&&u.role==='admin'&&f.get('role')!=='admin'&&all('user').filter(x=>x.role==='admin').length<2){toast('لازم يضل مدير واحد على الأقل',true);return}
  const role=f.get('role'),pin=f.get('pin'),others=all('user').filter(x=>x.id!==u.id);
  if(role==='admin'&&others.some(x=>x.role==='admin')){toast('في مدير واحد بس، وهو موجود',true);return}
  const adm=role==='admin'?null:others.find(x=>x.role==='admin');
  if(adm&&!adm.pin){toast('حط رقم سري للمدير أول، عشان ما حدا غيره يقدر يدخل كمدير',true);return}
  if(role==='admin'&&(f.get('nopin')||(!pin&&!u.pin))&&others.length){toast('المدير لازم يكون إله رقم سري، لأنه في مستخدمين ثانيين',true);return}
  put({...(isNew?{kind:'user'}:u),name:f.get('name').trim(),role,pin:f.get('nopin')?'':pin?hashPin(pin):u.pin});closeDlg();renderNav();render();toast('انحفظ المستخدم')};
 b.querySelector('#delU')?.addEventListener('click',async()=>{if(u.role==='admin'&&all('user').filter(x=>x.role==='admin').length<2){toast('لازم يضل مدير واحد على الأقل',true);return}if(await confirmDlg('نحذف '+esc(u.name)+'؟ فواتيره القديمة بتضل.','حذف',true)){remove(u.id);closeDlg();render()}});
}
