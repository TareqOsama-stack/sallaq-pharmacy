/* الأصناف والمخزون، المشتريات، الموردين */
'use strict';
// ================= الأصناف والمخزون =================
function stockRows(){
 const q=st.sq.trim();const S=settings();let rows=all('product');
 if(st.sf!=='archived')rows=rows.filter(p=>p.active!==false);else rows=rows.filter(p=>p.active===false);
 if(q)rows=rows.filter(p=>p.name.includes(q)||p.barcode===q||p.barcode.includes(q)||p.type.includes(q)||(p.shelf||'').includes(q));
 const f=st.sf;
 if(f==='low')rows=rows.filter(p=>stockOf(p.id)<=p.min);
 else if(f==='out')rows=rows.filter(p=>stockOf(p.id)<=0);
 else if(f==='nopic')rows=rows.filter(p=>!imgRec(p.id));
 else if(f==='neg')rows=rows.filter(needCount);
 else if(f==='exp')rows=rows.filter(p=>{const e=nearExp(p.id);return e&&daysTo(e)<=(S.expDays||90)});
 else if(f==='expired')rows=rows.filter(p=>liveBatches(p.id).some(b=>daysTo(b.exp)<=0));
 else if(f.startsWith('t:'))rows=rows.filter(p=>p.type===f.slice(2));
 else if(f.startsWith('c:'))rows=rows.filter(p=>p.cat===+f.slice(2));
 else if(f.startsWith('s:'))rows=rows.filter(p=>p.sup===f.slice(2));
 return rows.sort((a,b)=>a.name.localeCompare(b.name,'ar'));
}
VIEW.stock={html(){
 const ps=products();const rows=stockRows();const cst=can('cost');
 const val=ps.reduce((a,p)=>a+Math.max(0,stockOf(p.id))*cpb(p),0),sv=ps.reduce((a,p)=>a+Math.max(0,stockOf(p.id))/p.units[0].q*p.units[0].price,0);
 const {low,exp}=alerts(),neg=ps.filter(needCount);const types=[...new Set(ps.map(p=>p.type))];
 return `<header class="top"><div><h1>الأصناف والمخزون</h1><div class="sub">المخزون محسوب بأصغر وحدة، والبيع بيسحب من الدفعة الأقرب انتهاءً أول</div></div><div class="acts"><button class="btn" id="expCsv">تصدير</button><button class="btn navy" id="addP">+ صنف جديد</button></div></header>
 <div class="grid mini4"><div class="card"><span>عدد الأصناف</span><b>${num(ps.length)}</b></div>${cst?`<div class="card"><span>قيمة المخزون بسعر الشراء</span><b>${money(val)}</b></div>`:''}<div class="card"><span>قيمته بسعر البيع</span><b>${money(sv)}</b></div><div class="card"><span>نواقص • قرب الانتهاء</span><b><span class="red">${num(low.length)}</span> • <span class="orange">${num(exp.length)}</span></b></div></div>
 ${neg.length?`<div class="card warn-card"><b>${num(neg.length)} ${neg.length>2&&neg.length<11?'أصناف كميتها':'صنف كميته'} بالسالب من بيع سابق.</b> عدّها على الرف وصلّحها من زر «جرد».${st.sf==='neg'?'':'<button class="btn sm" id="showNeg">شوفها</button>'}</div>`:''}
 <div class="toolbar"><input id="sq" placeholder="ابحث بالاسم أو الباركود أو النوع أو الرف…" value="${esc(st.sq)}">${camBtn('sqCam')}<select id="sf">
  ${[['all','كل الأصناف'],['low','النواقص'],['out','نفد من المخزون'],['neg','لازم تنجرد (كمية غلط)'],['nopic','بدون صورة'],['exp','قرب انتهاء الصلاحية'],['expired','فيها دفعات منتهية'],['archived','الأصناف المؤرشفة']].map(([v,l])=>`<option value="${v}" ${st.sf===v?'selected':''}>${l}</option>`).join('')}
  <optgroup label="حسب النوع">${types.map(t=>`<option value="t:${esc(t)}" ${st.sf==='t:'+t?'selected':''}>${esc(t)}</option>`).join('')}</optgroup>
  <optgroup label="حسب التصنيف">${CATS.map((c,i)=>`<option value="c:${i}" ${st.sf==='c:'+i?'selected':''}>${c}</option>`).join('')}</optgroup>
  <optgroup label="حسب المورد">${all('supplier').map(s=>`<option value="s:${s.id}" ${st.sf==='s:'+s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</optgroup></select></div>
 <div class="card"><div class="scroll"><table class="stack"><thead><tr><th>الصنف</th><th>الكمية</th><th>أسعار البيع</th><th>أقرب صلاحية</th></tr></thead><tbody>
 ${rows.slice(0,300).map(p=>{const s=stockOf(p.id),e=nearExp(p.id),d=e?daysTo(e):null;return `<tr class="click" data-p="${p.id}"><td><div class="nm"><button class="picbtn" data-pic="${p.id}" title="صورة الصنف" aria-label="صورة ${esc(p.name)}">${pic(p)}</button><div><b>${esc(p.name)}</b><small>${esc(p.type)}${p.shelf?' • '+esc(p.shelf):''}${p.rx?' • بوصفة':''}</small></div></div></td>
  <td><span class="tag ${s<=0?'t-bad':s<=p.min?'t-warn':'t-ok'}">${needCount(p)?'لازم جرد • ':''}${breakdown(p,s)}</span></td>
  <td><div class="prices">${sellUnits(p).map(u=>`<span>${esc(u.n)} ${money(u.price)}</span>`).join('')}</div></td>
  <td>${e?`<span class="tag ${d<=30?'t-bad':d<=90?'t-warn':'t-ok'}">${fmtDate(e)}</span>`:'—'}</td></tr>`}).join('')}
 </tbody></table></div>${rows.length?(rows.length>300?`<div class="note">ظاهر أول ٣٠٠ صنف من ${num(rows.length)}، استخدم البحث</div>`:''):'<div class="empty">ما في أصناف بهالبحث</div>'}</div>`},
 after(m){m.querySelector('#sq').oninput=e=>{st.sq=e.target.value;render()};
  m.querySelector('#sqCam').onclick=()=>{let next=null;scanDlg({title:'دوّر على صنف بالباركود',onClose:()=>{if(next)setTimeout(next,0)},onCode:code=>{const p=findByCode(code);
   if(p){next=()=>productView(p.id);return {ok:true,text:p.name}}
   if(!can('stock'))return {ok:false,text:`الباركود ${code} مش مسجّل لأي صنف`};
   next=()=>productDlg(null,{barcode:code});return {ok:true,text:'صنف جديد بهالباركود'}}})};m.querySelector('#sf').onchange=e=>{st.sf=e.target.value;render()};
  m.querySelector('#showNeg')?.addEventListener('click',()=>{st.sf='neg';st.sq='';render()});
  m.querySelector('#addP').onclick=()=>productDlg(null);m.querySelectorAll('[data-p]').forEach(r=>r.onclick=e=>{const x=e.target.closest('[data-pic]');x?imgDlg(get(x.dataset.pic)):productView(r.dataset.p)});
  m.querySelector('#expCsv').onclick=()=>download('مخزون-'+isoDay(Date.now())+'.csv',csv([['الصنف','النوع','التصنيف','الباركود','الكمية بأصغر وحدة','الكمية','سعر البيع','سعر الشراء','أقرب صلاحية','المورد'],...stockRows().map(p=>[p.name,p.type,CATS[p.cat],p.barcode,stockOf(p.id),breakdown(p,stockOf(p.id)),p.units[0].price,can('cost')?p.cost:'',nearExp(p.id)?isoDay(nearExp(p.id)):'',get(p.sup)?.name||''])]))}
};
const WHY={open:'رصيد أول المدة',purchase:'شراء',bonus:'بونص من المورد',sale:'بيع',return:'مرتجع زبون',adjust:'جرد وتعديل',expire:'إتلاف منتهي','sup-return':'مرتجع للمورد'};
function productView(id){
 const p=get(id);const bs=batchesOf(id);const mvs=all('mv').filter(m=>m.pid===id).sort((a,b)=>b.t-a.t).slice(0,25);const cst=can('cost');
 const b=openDlg(p.name,`<div class="uhint nm"><button class="picbtn" id="pvPic" title="صورة الصنف" aria-label="صورة الصنف">${pic(p,'lg')}</button><div>${esc(p.type)} • ${CATS[p.cat]} • باركود ${esc(p.barcode)}${p.shelf?' • '+esc(p.shelf):''}${p.rx?' • بوصفة طبية':''}${get(p.sup)?' • المورد: '+esc(get(p.sup).name):''}</div></div>
 <div class="grid mini4" style="margin:0"><div class="card"><span>بالمخزون</span><b>${breakdown(p,stockOf(id))}</b></div><div class="card"><span>حد الطلب</span><b>${breakdown(p,p.min)}</b></div></div>
 <h2>الوحدات والأسعار</h2><div class="prices big">${p.units.map(u=>`<span>${esc(u.n)}${u.q>1?' ('+num(u.q)+')':''}: ${u.sell?money(u.price):'ما بنبيعها'}</span>`).join('')}${cst?`<span>سعر الشراء: ${money(p.cost)} لل${esc(p.units[0].n)}</span><span>الربح ${num(Math.round((p.units[0].price-p.cost)/(p.units[0].price||1)*100))}٪</span>`:''}</div>
 <h2>الدفعات</h2><table><thead><tr><th>رقم الدفعة</th><th>الانتهاء</th><th>الكمية</th><th></th></tr></thead><tbody>${bs.map(x=>{const q=batchQty(x.id);const d=daysTo(x.exp);return `<tr><td>${esc(x.no)}</td><td><span class="tag ${d<=0?'t-bad':d<=90?'t-warn':'t-ok'}">${fmtDate(x.exp)}</span></td><td>${breakdown(p,q)}</td><td>${can('stock')?`<button class="btn sm" data-adj="${x.id}">جرد</button>${q>0&&d<=0?` <button class="btn sm danger" data-kill="${x.id}">إتلاف</button>`:''}`:''}</td></tr>`}).join('')||'<tr><td colspan="4">ما في دفعات</td></tr>'}</tbody></table>
 <h2>آخر الحركات</h2><div class="list">${mvs.map(m=>`<div class="li"><span class="n">${WHY[m.why]||m.why}${m.ref&&m.why==='adjust'?' • '+esc(m.ref):''}<small>${fmtDT(m.t)}${m.user&&get(m.user)?' • '+esc(get(m.user).name):''}</small></span><b class="num ${m.qty<0?'red':'green'}">${m.qty>0?'+':'−'}${breakdown(p,Math.abs(m.qty))}</b></div>`).join('')||'<div class="empty">ما في حركات</div>'}</div>
 ${can('stock')?`<div class="row3"><button class="btn navy" id="edit">تعديل الصنف</button><button class="btn" id="addB">+ دفعة جديدة</button><button class="btn" id="arch">${p.active===false?'رجّعه من الأرشيف':'أرشفة'}</button></div>`:''}`,{wide:true});
 b.querySelector('#pvPic').onclick=()=>{if(can('stock'))imgDlg(p)};
 b.querySelector('#edit')?.addEventListener('click',()=>productDlg(p));
 b.querySelector('#arch')?.addEventListener('click',async()=>{if(p.active!==false&&!(await confirmDlg((stockOf(p.id)>0?`لسا في منه بالمخزون ${breakdown(p,stockOf(p.id))}. `:'')+'الصنف بيختفي من الكاشير والقوائم، وبتقدر ترجعه من فلتر الأصناف المؤرشفة. أكمل؟','أرشفة')))return;p.active=p.active===false;put(p);closeDlg();render()});
 b.querySelector('#addB')?.addEventListener('click',()=>batchDlg(p));
 b.querySelectorAll('[data-adj]').forEach(x=>x.onclick=()=>countDlg(p,x.dataset.adj));
 b.querySelectorAll('[data-kill]').forEach(x=>x.onclick=async()=>{const q=batchQty(x.dataset.kill);if(await confirmDlg(`نتلف ${breakdown(p,q)} من دفعة منتهية ونشيلها من المخزون؟`,'إتلاف',true)){put({kind:'mv',pid:p.id,bid:x.dataset.kill,qty:-q,why:'expire',t:Date.now(),user:CUR.user?.id});productView(p.id);render()}});
}
function unitInputs(p,id){return `<label class="f">الكمية<div class="qrow">${p.units.map((u,i)=>`<label class="qbox"><input type="text" inputmode="numeric" autocomplete="off" min="0" value="0" data-${id}="${i}"><span>${esc(u.n)}</span></label>`).join('')}</div></label>`}
const readUnits=(b,p,id)=>[...b.querySelectorAll(`[data-${id}]`)].reduce((a,x)=>a+(+x.value||0)*p.units[+x.dataset[id]].q,0);
function countDlg(p,bid){const cur=batchQty(bid);
 const b=openDlg('جرد: '+p.name,`<div class="uhint">بالبرنامج: ${breakdown(p,cur)}. اكتب الكمية اللي فعلياً على الرف.</div>${unitInputs(p,'cq')}<label class="f">ملاحظة<input id="cn" placeholder="مثلاً: جرد آخر الشهر"></label><button class="btn main" id="cOk">حفظ الجرد</button>`);
 b.querySelector('#cOk').onclick=async()=>{const real=readUnits(b,p,'cq');const now=batchQty(bid),d=real-now;if(d&&!(await confirmDlg(`الكمية بالبرنامج ${breakdown(p,now)}، وبعد الجرد بتصير ${real?breakdown(p,real):'صفر'}. أكمل؟`,'حفظ الجرد')))return;if(d)adjustStock(p.id,bid,d,b.querySelector('#cn').value||'جرد');toast(d?`اتعدّلت الكمية ${d>0?'+':'−'}${breakdown(p,Math.abs(d))}`:'الكمية مطابقة');productView(p.id);render()};
}
function batchDlg(p){
 const b=openDlg('دفعة جديدة: '+p.name,`${unitInputs(p,'bq')}<div class="row2"><label class="f">تاريخ الانتهاء<input type="date" id="bx" required></label><label class="f">رقم الدفعة<input id="bn"></label></div><div class="uhint">للشراء من مورد استخدم صفحة المشتريات عشان تنحسب على المورد.</div><button class="btn main" id="bOk">إضافة</button>`);
 b.querySelector('#bOk').onclick=()=>{const q=readUnits(b,p,'bq');const x=b.querySelector('#bx').value;if(!q||!x){toast('اكتب الكمية وتاريخ الانتهاء',true);return}if(parseDay(x)<=+today0()){toast('تاريخ الانتهاء لازم يكون بعد اليوم',true);return}
  addBatch(p.id,{no:b.querySelector('#bn').value,exp:parseDay(x),qty:q,cost:p.cost,why:'adjust'});productView(p.id);render()};
}
// ---- إضافة وتعديل صنف ----
const PF={type:'',units:[]};
function pfReset(){const t=TYPES[tIdx(PF.type)];PF.units=t.u.map((n,i)=>({n,c:i?t.c[i-1]:1,price:'',sell:true}))}
function pfQs(){const q=[];let m=1;for(let i=PF.units.length-1;i>=0;i--){q[i]=m;m*=+PF.units[i].c||1}return q}
function pfSuggest(i,cost){const q=pfQs();const s0=cost?Math.ceil(cost*1.35*2)/2:'';if(!i)return s0;const big=+PF.units[0].price||+s0||0;return big?Math.ceil(big/q[0]*q[i]*1.1*2)/2:''}
function pfUnitsHtml(cost){const q=pfQs();const last=PF.units[PF.units.length-1].n;
 return PF.units.map((u,i)=>`<div class="ulv"><label class="f">${i?'وحدة أصغر':'الوحدة الكبيرة'}<input data-u="${i}" data-k="n" value="${esc(u.n)}"></label>
  ${i?`<label class="f">كم ${esc(u.n)} بال${esc(PF.units[i-1].n)}<input data-u="${i}" data-k="c" type="text" inputmode="numeric" autocomplete="off" min="1" value="${esc(u.c)}"></label>`:'<div></div>'}
  <label class="f">سعر ال${esc(u.n)}<input data-u="${i}" data-k="price" type="text" inputmode="decimal" autocomplete="off" step="0.01" min="0" value="${esc(u.price)}" placeholder="${pfSuggest(i,cost)}"></label>
  <label class="ck"><input type="checkbox" data-u="${i}" data-k="sell" ${u.sell?'checked':''}>بنبيعها</label></div>`).join('')+
 (PF.units.length>1?`<div class="uhint">ال${esc(PF.units[0].n)} فيها ${num(q[0])} ${esc(last)}. السعر الفاضي بيتعبّى بالسعر المقترح.</div>`:'')+
 `<div class="row2"><button type="button" class="btn sm" id="uAdd">+ وحدة أصغر</button>${PF.units.length>1?'<button type="button" class="btn sm" id="uDel">− شيل آخر وحدة</button>':''}</div>`}
function productDlg(p,preset={}){
 const isNew=!p;p=p||{name:preset.name||'',type:'حبوب وأقراص',cat:0,sup:'',barcode:preset.barcode||'',shelf:'',rx:false,web:true,cost:'',min:0,units:null};
 PF.type=p.type;if(p.units){const u=p.units;PF.units=u.map((x,i)=>({n:x.n,c:i?u[i-1].q/x.q:1,price:x.price,sell:x.sell}))}else pfReset();
 const b=openDlg(isNew?'صنف جديد':'تعديل: '+p.name,`<form id="pf" class="form">
  <label class="f">اسم الصنف<input name="name" required value="${esc(p.name)}" autofocus></label>
  <div class="picctl" id="pfPic"></div>
  <div class="row2"><label class="f">نوع الصنف<select id="ptype">${TYPES.map(t=>`<option ${t.n===PF.type?'selected':''}>${esc(t.n)}</option>`).join('')}</select></label>
   <label class="f">التصنيف<select name="cat">${CATS.map((c,i)=>`<option value="${i}" ${p.cat===i?'selected':''}>${c}</option>`).join('')}</select></label></div>
  <div class="row2"><label class="f">الباركود<span class="inl"><input name="barcode" inputmode="numeric" value="${esc(p.barcode)}" placeholder="امسحه بالقارئ أو اتركه فاضي">${camBtn('pbCam')}<button type="button" class="btn sm" id="genB">توليد</button></span></label>
   <label class="f"><span>سعر شراء ال<b id="bigN">${esc(PF.units[0].n)}</b></span><input name="cost" type="text" inputmode="decimal" autocomplete="off" step="0.01" min="0" required value="${esc(p.cost)}"></label></div>
  <h2>وحدات البيع وأسعارها</h2><div id="ubox" class="ubox">${pfUnitsHtml(+p.cost||0)}</div>
  ${!isNew&&stockOf(p.id)?'<div class="uhint">إذا غيّرت عدد الأشرطة أو الحبات، الكمية الموجودة بتنحسب بأصغر وحدة زي ما هي.</div>':''}
  ${isNew?`<h2>الكمية الموجودة هلأ (اختياري)</h2><div class="row2"><label class="f"><span>عدد ال<b class="bigN2">${esc(PF.units[0].n)}</b></span><input name="qty" type="text" inputmode="numeric" autocomplete="off" min="0" value="0"></label><label class="f">تاريخ الانتهاء<input name="exp" type="date"></label></div>`:''}
  <details class="more"><summary>تفاصيل إضافية: المورد، مكانه، تنبيه النقص، الوصفة، الموقع</summary>
   <div class="row2"><label class="f">المورد<select name="sup"><option value="">بدون</option>${all('supplier').map(s=>`<option value="${s.id}" ${p.sup===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
    <label class="f">مكانه بالصيدلية<input name="shelf" value="${esc(p.shelf||'')}" placeholder="مثلاً: رف ٣"></label></div>
   <label class="f"><span>نبّهني لما يضل أقل من (عدد ال<b class="bigN2">${esc(PF.units[0].n)}</b>)</span><input name="min" type="text" inputmode="decimal" autocomplete="off" min="0" step="any" value="${p.units?r2(p.min/p.units[0].q):3}"></label>
   <div class="row2"><label class="ck"><input type="checkbox" name="rx" ${p.rx?'checked':''}> بوصفة طبية</label><label class="ck"><input type="checkbox" name="web" ${p.web!==false?'checked':''}> يظهر على الموقع</label></div>
   <label class="f">جملة قصيرة عنه للموقع (اختياري)<input name="webNote" maxlength="90" value="${esc(p.webNote||'')}" placeholder="مثلاً: مسكّن للألم وخافض للحرارة"></label>
  </details>
  <button class="btn main">حفظ الصنف</button></form>`,{wide:true});
 let newPic=null;const drawPic=picCtl(b.querySelector('#pfPic'),{url:isNew?'':picUrl(p.id),type:()=>PF.type,onSet:s=>{newPic=s}});
 const ub=b.querySelector('#ubox');const cost=()=>+b.querySelector('[name=cost]').value||0;
 const redraw=()=>{const f=document.activeElement;const key=f?.dataset?.u!=null?[f.dataset.u,f.dataset.k]:null;let cp=null;try{cp=f.selectionStart}catch(e){}
  ub.innerHTML=pfUnitsHtml(cost());b.querySelector('#bigN').textContent=PF.units[0].n;b.querySelectorAll('.bigN2').forEach(x=>x.textContent=PF.units[0].n);
  if(key){const el=ub.querySelector(`[data-u="${key[0]}"][data-k="${key[1]}"]`);el?.focus();try{if(cp!=null)el.setSelectionRange(cp,cp)}catch(e){}}};
 b.querySelector('#ptype').onchange=e=>{PF.type=e.target.value;pfReset();redraw();drawPic()};
 ub.oninput=e=>{const d=e.target.dataset;if(d.u==null)return;const u=PF.units[+d.u];if(d.k==='sell')u.sell=e.target.checked;else u[d.k]=e.target.value;
  if(d.k!=='price'&&d.k!=='sell')redraw();else ub.querySelectorAll('[data-k=price]').forEach((el,i)=>el.placeholder=pfSuggest(i,cost()))};
 ub.onclick=e=>{if(e.target.id==='uAdd'){PF.units.push({n:'حبة',c:10,price:'',sell:true});redraw()}else if(e.target.id==='uDel'){PF.units.pop();redraw()}};
 b.querySelector('[name=cost]').oninput=()=>ub.querySelectorAll('[data-k=price]').forEach((el,i)=>el.placeholder=pfSuggest(i,cost()));
 b.querySelector('#pbCam').onclick=()=>scanDlg({title:'امسح باركود الصنف',onCode:code=>{const ex=findByCode(code);
  if(ex&&ex.id!==p.id)return {ok:false,text:`هالباركود مسجّل لصنف «${ex.name}»`};b.querySelector('[name=barcode]').value=code;return {ok:true,text:code}}});
 b.querySelector('#genB').onclick=()=>{b.querySelector('[name=barcode]').value=ean13('2'+String(Date.now()).slice(-11))};
 b.querySelector('#pf').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
  if(!PF.units.some(u=>u.sell)){toast('اختار وحدة وحدة على الأقل للبيع',true);return}
  const nm=f.get('name').trim();if(!nm){toast('اكتب اسم الصنف',true);return}
  const uns=PF.units.map(u=>(u.n||'').trim());if(uns.some(x=>!x)){toast('في وحدة بدون اسم',true);return}if(new Set(uns).size!==uns.length){toast('في وحدتين بنفس الاسم، غيّر اسم وحدة منهم',true);return}
  if(PF.units.some((u,i)=>i&&!(+u.c>=1))){toast('عدد الوحدات الصغيرة لازم يكون ١ أو أكثر',true);return}
  {const q0=pfQs(),c0=+f.get('cost')||0;const pr=PF.units.map((u,i)=>+u.price||+pfSuggest(i,c0)||0);
   const zero=PF.units.findIndex((u,i)=>u.sell&&!pr[i]);if(zero>=0){toast(`اكتب سعر ال${uns[zero]}`,true);return}
   const loss=PF.units.findIndex((u,i)=>u.sell&&c0&&pr[i]<c0/q0[0]*q0[i]-0.001);
   if(loss>=0&&!(await confirmDlg(`سعر بيع ال${esc(uns[loss])} (${money(pr[loss])}) أقل من سعر شرائها (${money(r2(c0/q0[0]*q0[loss]))}). يعني بتخسر فيها. أكمل؟`,'أكمل على كل حال')))return;
   if(products().some(x=>x.id!==p.id&&x.name.trim()===nm)&&!(await confirmDlg(`في صنف اسمه «${esc(nm)}» من قبل. بدك تضيف صنف ثاني بنفس الاسم؟`,'أضفه')))return;
   if(isNew&&+f.get('qty')>0){const ex=f.get('exp');if(!ex){toast('اكتب تاريخ انتهاء الكمية الموجودة',true);return}if(parseDay(ex)<=+today0()){toast('تاريخ الانتهاء لازم يكون بعد اليوم',true);return}}}
  const bc=(f.get('barcode')||'').trim();if(bc&&products().some(x=>x.barcode===bc&&x.id!==p.id)){toast('هالباركود مستخدم لصنف ثاني',true);return}
  const q=pfQs(),c=+f.get('cost')||0;
  const rec={...(isNew?{kind:'product',active:true}:p),name:nm,type:PF.type,cat:+f.get('cat'),sup:f.get('sup')||'',barcode:bc||ean13('2'+String(Date.now()).slice(-11)),shelf:f.get('shelf'),rx:!!f.get('rx'),web:!!f.get('web'),webNote:(f.get('webNote')||'').trim(),cost:c,
   units:PF.units.map((u,i)=>({n:(u.n||'قطعة').trim(),q:q[i],sell:u.sell,price:+u.price||+pfSuggest(i,c)||0})),min:Math.round((+f.get('min')||0)*q[0])};
  put(rec);if(newPic!==null)savePic(rec.id,newPic);
  if(isNew&&+f.get('qty'))addBatch(rec.id,{exp:f.get('exp')?parseDay(f.get('exp')):null,qty:+f.get('qty')*q[0],cost:c,why:'open'});
  closeDlg();render();toast('انحفظ الصنف');
 };
}

// ================= المشتريات =================
VIEW.purchases={html(){
 const ps=all('purchase').sort((a,b)=>b.t-a.t);const m0=+new Date(new Date().getFullYear(),new Date().getMonth(),1);
 const month=ps.filter(p=>p.t>=m0);
 return `<header class="top"><div><h1>المشتريات</h1><div class="sub">فاتورة الشراء بتزيد المخزون بدفعاتها وتواريخ صلاحيتها، وبتنحسب على المورد</div></div><div class="acts"><button class="btn" id="sugg">طلبية مقترحة</button><button class="btn navy" id="newPur">+ فاتورة شراء</button></div></header>
 <div class="grid mini4"><div class="card"><span>مشتريات هذا الشهر</span><b>${money(month.reduce((a,p)=>a+p.total,0))}</b></div><div class="card"><span>عدد الفواتير</span><b>${num(month.length)}</b></div><div class="card"><span>المدفوع منها</span><b>${money(month.reduce((a,p)=>a+(p.paid||0),0))}</b></div><div class="card"><span>علينا للموردين</span><b class="orange">${money(all('supplier').reduce((a,s)=>a+supBalance(s.id),0))}</b></div></div>
 <div class="card"><div class="scroll"><table class="stack"><thead><tr><th>التاريخ</th><th>المورد</th><th>رقم فاتورته</th><th>الأصناف</th><th>المبلغ</th><th>الباقي</th></tr></thead><tbody>
 ${ps.slice(0,200).map(p=>`<tr class="click" data-pur="${p.id}"><td>${fmtDate(p.t)}</td><td>${esc(get(p.sup)?.name||'')}</td><td>${esc(p.no||'—')}</td><td>${num(p.lines.length)}</td><td class="num">${money(p.total)}</td><td>${p.total-(p.paid||0)>0?`<span class="tag t-or">${money(p.total-(p.paid||0))}</span>`:'<span class="tag t-ok">مدفوعة</span>'}</td></tr>`).join('')}
 </tbody></table></div>${ps.length?'':'<div class="empty">ما في فواتير شراء لسا</div>'}</div>`},
 after(m){m.querySelector('#newPur').onclick=()=>purchaseDlg();m.querySelector('#sugg').onclick=()=>suggestDlg();m.querySelectorAll('[data-pur]').forEach(r=>r.onclick=()=>purView(get(r.dataset.pur)))}
};
function purView(p){const s=get(p.sup);
 openDlg('فاتورة شراء '+(p.no||''),`<div class="uhint">${esc(s?.name||'')} • ${fmtDate(p.t)}${p.note?' • '+esc(p.note):''}</div>
 <table><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الانتهاء</th><th>المجموع</th></tr></thead><tbody>${p.lines.map(l=>`<tr><td>${esc(l.name)}</td><td>${num(l.qty)} ${esc(l.unit)}${l.bonus?` <small>+ ${num(l.bonus)} بونص</small>`:''}</td><td>${money(l.cost)}</td><td>${l.exp?fmtDate(l.exp):'—'}</td><td>${money(l.total)}</td></tr>`).join('')}</tbody></table>
 <div class="sum total"><span>الإجمالي</span><span>${money(p.total)}</span></div><div class="sum"><span>المدفوع وقت الشراء</span><span>${money(p.paid||0)}</span></div>`,{wide:true});
}
function purchaseDlg(sid){
 const lines=[];const ps=products();
 const b=openDlg('فاتورة شراء جديدة',`<div class="row3"><label class="f">المورد<select id="ps">${all('supplier').map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label><label class="f">رقم فاتورة المورد<input id="pno"></label><label class="f">التاريخ<input type="date" id="pd" value="${isoDay(Date.now())}"></label></div>
 <h2>الأصناف</h2><div class="padd"><input id="pq" list="plist" placeholder="اكتب اسم الصنف أو امسح الباركود">${camBtn('pqCam','<span>بالكاميرا</span>')}<datalist id="plist">${ps.map(p=>`<option value="${esc(p.name)}">`).join('')}</datalist><button class="btn sm" id="pnew" type="button">+ صنف مش موجود</button></div>
 <div id="pl"></div>
 <div class="sum total"><span>الإجمالي</span><span id="ptot">₪ ٠</span></div>
 <div class="row3"><label class="f">دفعنا هلأ<input id="ppaid" type="text" inputmode="decimal" autocomplete="off" min="0" step="0.01" value="0"></label><label class="f">من وين<select id="pm"><option value="cash">نقدي من الدرج</option><option value="bank">تحويل بنكي</option></select></label><label class="f">ملاحظة<input id="pnote"></label></div>
 <button class="btn main" id="psave">حفظ الفاتورة</button>`,{wide:true});
 const draw=()=>{b.querySelector('#pl').innerHTML=lines.map((l,i)=>{const p=get(l.pid);return `<div class="pline"><b>${esc(p.name)}</b>
   <label class="f">الوحدة<select data-i="${i}" data-k="unit">${p.units.map(u=>`<option ${u.n===l.unit?'selected':''}>${esc(u.n)}</option>`).join('')}</select></label>
   <label class="f">الكمية<input data-i="${i}" data-k="qty" type="text" inputmode="numeric" autocomplete="off" min="0" value="${l.qty}"></label><label class="f">بونص<input data-i="${i}" data-k="bonus" type="text" inputmode="numeric" autocomplete="off" min="0" value="${l.bonus}"></label>
   <label class="f">سعر الوحدة<input data-i="${i}" data-k="cost" type="text" inputmode="decimal" autocomplete="off" min="0" step="0.01" value="${l.cost}"></label><label class="f">الانتهاء<input data-i="${i}" data-k="exp" type="date" value="${l.exp}"></label>
   <button class="btn sm" data-del="${i}" aria-label="حذف">×</button></div>`}).join('')||'<div class="empty">ضيف أصناف من فوق</div>';
  b.querySelector('#ptot').textContent=money(lines.reduce((a,l)=>a+l.cost*l.qty,0))};
 const add=p=>{if(!p)return;const ex=lines.find(l=>l.pid===p.id);if(ex){ex.qty++;draw();return}lines.push({pid:p.id,unit:p.units[0].n,qty:1,bonus:0,cost:p.cost,exp:'',batchNo:''});draw()};
 const pq=b.querySelector('#pq');
 b.querySelector('#pqCam').onclick=()=>scanDlg({title:'مسح أصناف فاتورة الشراء',many:true,onCode:code=>{const p=findByCode(code);
  if(!p)return {ok:false,text:`الباركود ${code} مش مسجّل، ضيفه كصنف جديد أول`};add(p);const l=lines.find(x=>x.pid===p.id);return {ok:true,text:`${p.name} • الكمية ${num(l.qty)} ${l.unit}`}}});
 pq.onchange=pq.onkeydown=e=>{if(e.type==='keydown'&&e.key!=='Enter')return;e.preventDefault?.();const v=pq.value.trim();if(!v)return;const p=ps.find(x=>x.barcode===v)||ps.find(x=>x.name===v)||ps.find(x=>x.name.includes(v));if(p){add(p);pq.value=''}else toast('الصنف مش موجود، أضفه كصنف جديد',true)};
 b.querySelector('#pl').oninput=e=>{const d=e.target.dataset;if(d.i==null)return;const l=lines[+d.i];l[d.k]=['qty','bonus','cost'].includes(d.k)?+e.target.value:e.target.value;
  if(d.k==='unit'){const p=get(l.pid);const u=p.units.find(x=>x.n===l.unit);l.cost=r2(p.cost/p.units[0].q*u.q);draw()}else b.querySelector('#ptot').textContent=money(lines.reduce((a,l)=>a+l.cost*l.qty,0))};
 b.querySelector('#pl').onclick=e=>{const d=e.target.dataset.del;if(d!=null){lines.splice(+d,1);draw()}};
 b.querySelector('#pnew').onclick=()=>{toast('ضيف الصنف وبعدين افتح فاتورة الشراء من جديد');productDlg(null,{name:pq.value})};
 b.querySelector('#psave').onclick=()=>{if(!lines.length){toast('ضيف صنف واحد على الأقل',true);return}
  const sup=b.querySelector('#ps').value;if(!sup){toast('ما في مورد، ضيف المورد من صفحة الموردين أول',true);return}
  const nm=i=>get(lines[i].pid).name;let k;
  if((k=lines.findIndex(l=>!(l.qty>0)))>=0){toast(`${nm(k)}: الكمية لازم تكون أكثر من صفر`,true);return}
  if((k=lines.findIndex(l=>!(l.cost>0)))>=0){toast(`${nm(k)}: اكتب سعر الشراء. إذا جاي ببلاش حطه ببونص`,true);return}
  if((k=lines.findIndex(l=>!l.exp))>=0){toast(`${nm(k)}: اكتب تاريخ الانتهاء`,true);return}
  if((k=lines.findIndex(l=>parseDay(l.exp)<=+today0()))>=0){toast(`${nm(k)}: تاريخ الانتهاء لازم يكون بعد اليوم`,true);return}
  const pd=b.querySelector('#pd').value;if(!pd){toast('اكتب تاريخ الفاتورة',true);return}if(parseDay(pd)>+today0()){toast('تاريخ الفاتورة ما بصير يكون بالمستقبل',true);return}
  const tot=r2(lines.reduce((a,l)=>a+l.cost*l.qty,0)),pdPaid=+b.querySelector('#ppaid').value||0;if(pdPaid>tot){toast(`المدفوع (${money(pdPaid)}) أكثر من الفاتورة (${money(tot)})`,true);return}
  const pur=makePurchase({sup,no:b.querySelector('#pno').value,t:pd===isoDay(Date.now())?Date.now():parseDay(pd)+12*36e5,
   lines:lines.map(l=>({...l,exp:parseDay(l.exp)})),paid:+b.querySelector('#ppaid').value||0,method:b.querySelector('#pm').value,note:b.querySelector('#pnote').value});
  closeDlg();render();toast('انحفظت الفاتورة وزاد المخزون • '+money(pur.total))};
 draw();
}
function suggestDlg(){
 const low=alerts().low;const by={};for(const p of low)(by[p.sup||'']=by[p.sup||'']||[]).push(p);
 const text=sid=>{const s=get(sid);return `طلبية ${settings().name}${s?' من '+s.name:''}:\n`+by[sid].map(p=>`- ${p.name}: ${num(Math.max(1,Math.ceil((p.min*2-Math.max(0,stockOf(p.id)))/p.units[0].q)))} ${p.units[0].n}`).join('\n')};
 const b=openDlg('طلبية مقترحة',`<p class="sub" style="margin:0">الأصناف اللي وصلت لحد الطلب، مقسمة على الموردين. الكمية المقترحة بترجع المخزون لضعف حد الطلب.</p>${Object.keys(by).map(sid=>`<div class="card"><div class="hd"><h2>${esc(get(sid)?.name||'بدون مورد')}</h2><button class="btn sm" data-cp="${sid}">نسخ الطلبية</button></div><pre class="pre">${esc(text(sid))}</pre></div>`).join('')||'<div class="empty">ما في نواقص هلأ</div>'}`,{wide:true});
 b.querySelectorAll('[data-cp]').forEach(x=>x.onclick=async()=>{try{await navigator.clipboard.writeText(text(x.dataset.cp));toast('انسخت، الصقها بواتساب المورد')}catch(e){toast('ظلّل النص وانسخه',true)}});
}

// ================= الموردين =================
VIEW.sup={html(){
 const ss=all('supplier');const owed=ss.reduce((a,s)=>a+supBalance(s.id),0);const q=(st.supQ||'').trim();
 const list=ss.filter(s=>!q||s.name.includes(q)||(s.spec||'').includes(q)||(s.phone||'').includes(q));
 return `<header class="top"><div><h1>الموردين</h1><div class="sub">مين بيورّد إيش، أرقامهم، فواتيرهم وشو باقي إلهم</div></div><button class="btn navy" id="addS">+ مورد جديد</button></header>
 <div class="grid mini4"><div class="card"><span>عدد الموردين</span><b>${num(ss.length)}</b></div><div class="card"><span>علينا إلهم</span><b class="orange">${money(owed)}</b></div><div class="card"><span>فواتير هذا الشهر</span><b>${num(all('purchase').filter(p=>p.t>=+new Date(new Date().getFullYear(),new Date().getMonth(),1)).length)}</b></div><div class="card"><span>أصناف مربوطة بموردين</span><b>${num(products().filter(p=>p.sup).length)}</b></div></div>
 <div class="toolbar"><input id="supQ" placeholder="ابحث بالاسم أو الرقم أو شو بيبيع…" value="${esc(st.supQ||'')}"></div>
 <div class="sups">${list.map(s=>{const bal=supBalance(s.id);const np=products().filter(p=>p.sup===s.id).length;return `<div class="card sup" tabindex="0" data-s="${s.id}"><h3>${esc(s.name)}</h3><div class="ph">${esc(s.phone||'')}</div>
  <div class="tags">${(s.cats||[]).map(c=>`<span class="tag t-or">${CATS[c]}</span>`).join('')}</div><div class="sub">${esc(s.spec||'')}</div>
  <div class="bal"><span>${num(np)} صنف</span><span>${bal>0?`باقي له <b class="orange">${money(bal)}</b>`:'<b class="green">مسدد</b>'}</span></div></div>`}).join('')}</div>`},
 after(m){m.querySelector('#addS').onclick=()=>supDlg(null);m.querySelector('#supQ').oninput=e=>{st.supQ=e.target.value;render()};
  m.querySelectorAll('[data-s]').forEach(x=>{x.onclick=()=>supView(x.dataset.s);x.onkeydown=e=>{if(e.key==='Enter')supView(x.dataset.s)}})}
};
function supView(id){const s=get(id);
 const ev=[...all('purchase').filter(p=>p.sup===id).map(p=>({t:p.t,l:'فاتورة '+(p.no||''),d:p.total,c:p.paid||0,pur:p.id})),...all('spay').filter(x=>x.sup===id).map(x=>({t:x.t,l:'دفعة'+(x.note?' • '+x.note:''),d:0,c:x.amount}))].sort((a,b)=>a.t-b.t);
 let run=0;ev.forEach(e=>{run+=e.d-e.c;e.run=run});
 const b=openDlg(s.name,`<div class="row2"><div><small class="sub">الهاتف</small><div dir="ltr" style="text-align:end">${esc(s.phone||'—')}</div></div><div><small class="sub">الشخص المسؤول</small><div>${esc(s.contact||'—')}</div></div></div>
 <div><small class="sub">شو بيبيع</small><div>${esc(s.spec||'—')}</div></div>${s.note?`<div><small class="sub">ملاحظات</small><div>${esc(s.note)}</div></div>`:''}
 <div class="grid mini4" style="margin:0"><div class="card"><span>مجموع المشتريات</span><b>${money(ev.reduce((a,e)=>a+e.d,0))}</b></div><div class="card"><span>باقي له</span><b class="orange">${money(supBalance(id))}</b></div></div>
 <h2>كشف الحساب</h2><div class="scroll"><table><thead><tr><th>التاريخ</th><th>البيان</th><th>عليه</th><th>دفعنا</th><th>الرصيد</th></tr></thead><tbody>${ev.slice().reverse().map(e=>`<tr><td>${fmtDate(e.t)}</td><td>${esc(e.l)}</td><td>${e.d?money(e.d):''}</td><td>${e.c?money(e.c):''}</td><td>${money(e.run)}</td></tr>`).join('')||'<tr><td colspan="5">ما في حركات</td></tr>'}</tbody></table></div>
 <h2>الأصناف اللي بيورّدها</h2><div class="list">${products().filter(p=>p.sup===id).map(p=>`<div class="li"><span class="n">${esc(p.name)}<small>${esc(p.type)}</small></span><span class="tag ${stockOf(p.id)<=p.min?'t-bad':'t-ok'}">${breakdown(p,stockOf(p.id))}</span></div>`).join('')||'<div class="empty">ما في أصناف</div>'}</div>
 <div class="row3"><button class="btn navy" id="pay">تسجيل دفعة</button><button class="btn" id="pur">فاتورة شراء منه</button><button class="btn" id="ed">تعديل</button></div>`,{wide:true});
 b.querySelector('#ed').onclick=()=>supDlg(s);b.querySelector('#pur').onclick=()=>purchaseDlg(id);
 b.querySelector('#pay').onclick=()=>{const b2=openDlg('دفعة لـ '+s.name,`<div class="uhint">الباقي له: ${money(supBalance(id))}</div><div class="row2"><label class="f">المبلغ<input id="am" type="text" inputmode="decimal" autocomplete="off" min="0" step="0.01" autofocus></label><label class="f">من وين<select id="mt"><option value="cash">نقدي من الدرج</option><option value="bank">تحويل بنكي</option></select></label></div><label class="f">ملاحظة<input id="nt"></label><button class="btn main" id="ok">حفظ</button>`);
  b2.querySelector('#ok').onclick=async()=>{const a=+b2.querySelector('#am').value;if(!a){toast('اكتب المبلغ',true);return}const bal=supBalance(id);if(a>bal&&!(await confirmDlg(bal>0?`الباقي للمورد ${money(bal)} بس، والدفعة ${money(a)}. الزيادة ${money(r2(a-bal))} بتصير رصيد إلنا عنده. أكمل؟`:`ما إله إشي علينا هلأ. الدفعة كلها بتصير رصيد إلنا عنده. أكمل؟`,'سجّل الدفعة')))return;put({kind:'spay',sup:id,amount:a,t:Date.now(),method:b2.querySelector('#mt').value,note:b2.querySelector('#nt').value,user:CUR.user?.id});render();supView(id);toast('انسجلت الدفعة')}};
}
function supDlg(s){const isNew=!s;s=s||{name:'',phone:'',contact:'',spec:'',note:'',cats:[]};
 const b=openDlg(isNew?'مورد جديد':'تعديل '+s.name,`<form id="sf" class="form"><label class="f">اسم المورد أو الشركة<input name="name" required value="${esc(s.name)}" autofocus></label>
 <div class="row2"><label class="f">رقم الهاتف<input name="phone" type="tel" dir="ltr" value="${esc(s.phone)}"></label><label class="f">الشخص المسؤول<input name="contact" value="${esc(s.contact)}"></label></div>
 <label class="f">شو بيبيع (التخصص)<input name="spec" value="${esc(s.spec)}" placeholder="مثلاً: حليب أطفال وحفاضات"></label>
 <div class="f">التصنيفات اللي بيورّدها<div class="chips">${CATS.map((c,i)=>`<label class="chip"><input type="checkbox" name="cats" value="${i}" ${(s.cats||[]).includes(i)?'checked':''}> ${c}</label>`).join('')}</div></div>
 <label class="f">ملاحظات<input name="note" value="${esc(s.note)}" placeholder="مواعيد التوصيل، طريقة الدفع…"></label><button class="btn main">حفظ المورد</button></form>`);
 b.querySelector('#sf').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const nm=f.get('name').trim();if(!nm){toast('اكتب اسم المورد',true);return}
  if(all('supplier').some(x=>x.id!==s.id&&x.name.trim()===nm)&&!(await confirmDlg(`في مورد اسمه «${esc(nm)}» من قبل. بدك تضيفه مرة ثانية؟`,'أضفه')))return;
  put({...(isNew?{kind:'supplier'}:s),name:nm,phone:f.get('phone'),contact:f.get('contact'),spec:f.get('spec'),note:f.get('note'),cats:f.getAll('cats').map(Number)});closeDlg();render();toast('انحفظ المورد')};
}
