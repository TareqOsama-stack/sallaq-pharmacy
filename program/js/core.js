/* صيدلية السلاق — النواة: أدوات، قاعدة البيانات المحلية، وعمليات البيع والمخزون */
'use strict';

// ---------- أدوات عامة ----------
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=n=>Math.round((+n||0)*100)/100;
const money=n=>'₪ '+r2(n).toLocaleString('ar-EG',{minimumFractionDigits:r2(n)%1?2:0,maximumFractionDigits:2});
const num=n=>Number(n||0).toLocaleString('ar-EG');
const startOfDay=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const fmtDate=t=>new Date(t).toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'});
const fmtTime=t=>new Date(t).toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'});
const fmtDT=t=>fmtDate(t)+' • '+fmtTime(t);
const isoDay=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const parseDay=s=>{const [y,m,d]=s.split('-').map(Number);return +new Date(y,m-1,d)};
// رقم التحقق لباركود EAN-13 (١٢ رقم + رقم التحقق)
const ean13=d=>{d=String(d).slice(0,12);let t=0;for(let i=0;i<12;i++)t+=(+d[i])*(i%2?3:1);return d+((10-t%10)%10)};
const today0=()=>startOfDay(new Date());
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8)+(DEVICE||'').slice(0,3);
const hashPin=p=>{let h=5381;for(const c of String(p))h=((h<<5)+h+c.charCodeAt(0))|0;return 'h'+(h>>>0).toString(36)};
let DEVICE='';try{DEVICE=localStorage.getItem('sallaq-device')||'';if(!DEVICE){DEVICE='d'+Math.random().toString(36).slice(2,8);localStorage.setItem('sallaq-device',DEVICE)}}catch(e){DEVICE='d'+Math.random().toString(36).slice(2,8)}

// ---------- أنواع الأصناف ووحدات البيع ----------
const TYPES=[
 {n:'حبوب وأقراص',u:['علبة','شريط','حبة'],c:[3,10]},
 {n:'كبسولات',u:['علبة','شريط','كبسولة'],c:[2,10]},
 {n:'أقراص فوّارة',u:['أنبوب','قرص'],c:[20]},
 {n:'أقراص استحلاب',u:['علبة','شريط','قرص'],c:[2,12]},
 {n:'شراب',u:['زجاجة'],c:[]},
 {n:'معلّق (بودرة تُحل بالماء)',u:['زجاجة'],c:[]},
 {n:'نقط بالفم',u:['عبوة'],c:[]},
 {n:'قطرة عين أو أذن أو أنف',u:['عبوة'],c:[]},
 {n:'بخاخ',u:['بخاخ'],c:[]},
 {n:'كريم ومرهم وجل',u:['أنبوب'],c:[]},
 {n:'تحاميل',u:['علبة','شريط','تحميلة'],c:[2,5]},
 {n:'إبر وأمبولات',u:['علبة','أمبولة'],c:[5]},
 {n:'محاليل وريدية',u:['كرتونة','عبوة'],c:[10]},
 {n:'أكياس',u:['علبة','كيس'],c:[10]},
 {n:'فيتامينات ومكملات',u:['علبة','شريط','حبة'],c:[3,10]},
 {n:'حليب أطفال',u:['علبة'],c:[]},
 {n:'حفاضات',u:['كيس','حبة'],c:[30]},
 {n:'منتجات أطفال',u:['قطعة'],c:[]},
 {n:'مستحضرات تجميل',u:['قطعة'],c:[]},
 {n:'شامبو وعناية بالشعر',u:['عبوة'],c:[]},
 {n:'عناية بالبشرة',u:['عبوة'],c:[]},
 {n:'عناية شخصية',u:['قطعة'],c:[]},
 {n:'مستلزمات طبية',u:['علبة','قطعة'],c:[50]},
 {n:'أجهزة طبية',u:['جهاز'],c:[]},
 {n:'أخرى',u:['قطعة'],c:[]}
];
const tIdx=n=>Math.max(0,TYPES.findIndex(t=>t.n===n));
const CATS=['مسكنات وخافض حرارة','مضادات حيوية','أمراض مزمنة','جهاز هضمي','حساسية وتنفس','فيتامينات ومكملات','أطفال ورضع','عناية وتجميل','مستلزمات وأجهزة','أدوية جلدية','أخرى'];
const PAY={cash:'نقدي',bank:'تطبيق بنكي',debt:'دين على زبون'};
const BANKS={jawwal:'جوال باي',palpay:'بال باي',bop:'بنك فلسطين'};
const payLabel=r=>r.pay==='bank'||r.method==='bank'?(BANKS[r.app]?BANKS[r.app]:'تطبيق بنكي'):(PAY[r.pay||r.method]||'');
// رقم الجوال بصيغة دولية للواتساب والرسائل
function intlPhone(ph){let d=String(ph||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g,'');if(!d)return '';
 if(d.startsWith('00'))d=d.slice(2);else if(d.startsWith('0'))d=(settings().cc||'970')+d.slice(1);return d}
const EXP_CATS=['إيجار','كهرباء ومولد','رواتب','مواصلات وتوصيل','إنترنت واتصالات','صيانة','نظافة','ضيافة','أخرى'];
const ROLES={admin:'مدير',pharmacist:'صيدلي',cashier:'كاشير'};
// شو بيقدر يشوف كل دور
const CAN={
 admin:['home','pos','returns','stock','purchases','sup','cust','expenses','close','reports','settings','cost'],
 pharmacist:['home','pos','returns','stock','purchases','sup','cust','expenses','close','reports','cost'],
 cashier:['pos']
};

// ---------- قاعدة البيانات المحلية ----------
// كل سجل: {id, kind, up (وقت آخر تعديل), del?}. المخزون محسوب من الحركات، فما في تعارض بين الأجهزة.
const DB={recs:new Map(),meta:{}};
const KINDS=['settings','user','product','batch','mv','sale','ret','purchase','spay','supplier','customer','cpay','expense','close','img'];
const IDX={};// kind -> Map(id -> rec)
KINDS.forEach(k=>IDX[k]=new Map());
const all=k=>[...IDX[k].values()].filter(r=>!r.del);
const get=id=>{const r=DB.recs.get(id);return r&&!r.del?r:null};
const dirty=new Set();
let saveTimer=null,onChange=()=>{};
function put(rec,silent){
 if(!rec.id)rec.id=uid();
 rec.up=Date.now();rec.dev=DEVICE;
 const old=DB.recs.get(rec.id);
 DB.recs.set(rec.id,rec);IDX[rec.kind].set(rec.id,rec);
 indexRec(rec,old);dirty.add(rec.id);
 if(!silent)scheduleSave();
 return rec;
}
function remove(id){const r=DB.recs.get(id);if(r){const n={...r,del:true};put(n)}}
// دمج سجل جاي من جهاز ثاني (آخر تعديل بيغلب)
function merge(rec){
 const old=DB.recs.get(rec.id);
 if(old&&(old.up||0)>=(rec.up||0))return false;
 DB.recs.set(rec.id,rec);IDX[rec.kind]?.set(rec.id,rec);indexRec(rec,old);return true;
}

// ---------- فهارس محسوبة: المخزون لكل دفعة ----------
const STOCK={byBatch:new Map(),byProduct:new Map()};
function indexRec(rec,old){
 if(rec.kind!=='mv')return;
 const apply=(r,s)=>{if(!r||r.del)return;STOCK.byBatch.set(r.bid,(STOCK.byBatch.get(r.bid)||0)+s*r.qty);STOCK.byProduct.set(r.pid,(STOCK.byProduct.get(r.pid)||0)+s*r.qty)};
 apply(old,-1);apply(rec,1);
}
function rebuildIndex(){STOCK.byBatch.clear();STOCK.byProduct.clear();for(const r of IDX.mv.values())indexRec(r,null)}
const stockOf=pid=>STOCK.byProduct.get(pid)||0;
const batchQty=bid=>STOCK.byBatch.get(bid)||0;
const batchesOf=pid=>all('batch').filter(b=>b.pid===pid).sort((a,b)=>a.exp-b.exp);
const liveBatches=pid=>batchesOf(pid).filter(b=>batchQty(b.id)>0);
const nearExp=pid=>{const b=liveBatches(pid)[0];return b?b.exp:null};
const daysTo=t=>Math.round((t-today0())/864e5);
// الدفعة المنتهية ما بتنباع. اللي بدون تاريخ انتهاء بتنباع عادي
const isExpired=b=>!!b.exp&&daysTo(b.exp)<=0;
// الكمية المسموح بيعها: كل الدفعات ما عدا المنتهي (والسالب القديم بينخصم)
const sellable=pid=>Math.max(0,batchesOf(pid).reduce((a,b)=>{const q=batchQty(b.id);return a+(isExpired(b)?Math.min(0,q):q)},0));
const onlyExpired=pid=>sellable(pid)<=0&&stockOf(pid)>0&&liveBatches(pid).some(isExpired);
const products=()=>all('product').filter(p=>p.active!==false);
const sellUnits=p=>p.units.filter(u=>u.sell);
const cpb=p=>(+p.cost||0)/p.units[0].q;// تكلفة أصغر وحدة
function breakdown(p,base){if(base<=0)return base<0?'سالب '+num(-base):'٠';const parts=[];let r=base;
 for(const u of p.units){const k=Math.floor(r/u.q);if(k){parts.push(num(k)+' '+u.n);r-=k*u.q}}return parts.join('، ')}
function makeUnits(names,counts,prices){const q=[1];for(let i=names.length-2;i>=0;i--)q.unshift(q[0]*(+counts[i]||1));
 return names.map((n,i)=>({n,q:q[i],price:+prices[i]||0,sell:prices[i]!=null&&prices[i]!==''}))}

// ---------- الحفظ: IndexedDB مع بديل localStorage ----------
const STORE='sallaq-pos';
let idb=null;
function openIDB(){return new Promise(res=>{try{const rq=indexedDB.open(STORE,1);rq.onupgradeneeded=()=>rq.result.createObjectStore('kv');rq.onsuccess=()=>res(rq.result);rq.onerror=()=>res(null)}catch(e){res(null)}})}
function idbGet(k){return new Promise(res=>{try{const t=idb.transaction('kv').objectStore('kv').get(k);t.onsuccess=()=>res(t.result);t.onerror=()=>res(null)}catch(e){res(null)}})}
function idbSet(k,v){return new Promise(res=>{try{const t=idb.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>res(false)}catch(e){res(false)}})}
function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,400);onChange();if(typeof kickSync==='function')kickSync()}
async function saveNow(){
 DB.meta.pending=[...dirty];const data={v:3,meta:DB.meta,recs:[...DB.recs.values()]};
 if(idb&&await idbSet('db',data))return;
 try{localStorage.setItem(STORE,JSON.stringify(data))}catch(e){console.warn('save failed',e)}
}
async function loadDB(){
 idb=await openIDB();
 let data=idb?await idbGet('db'):null;
 if(!data){try{const s=localStorage.getItem(STORE);if(s)data=JSON.parse(s)}catch(e){}}
 DB.recs.clear();KINDS.forEach(k=>IDX[k].clear());
 dirty.clear();if(data&&data.recs){DB.meta=data.meta||{};(DB.meta.pending||[]).forEach(id=>dirty.add(id));for(const r of data.recs){DB.recs.set(r.id,r);IDX[r.kind]?.set(r.id,r)}}
 rebuildIndex();
 return !!(data&&data.recs&&data.recs.length);
}
function wipe(){const sy=DB.meta.sync;DB.recs.clear();KINDS.forEach(k=>IDX[k].clear());dirty.clear();rebuildIndex();DB.meta=sy?{sync:sy}:{}}
const SET_DEF={id:'settings',kind:'settings',name:'صيدلية السلاق',address:'قرب بنده مول، الرمال، غزة',phone:'',footer:'شكراً لزيارتكم • نفتح يومياً من ٩ الصبح لـ ٩ المسا',hours:'٩ الصبح لـ ٩ المسا',expDays:90,loginRequired:false,sync:{},payNums:{jawwal:'',palpay:'',bop:''},cc:'970',paper:'a5',taxNo:''};
const settings=()=>({...SET_DEF,...(get('settings')||{})});

// ---------- عمليات المخزون ----------
function addBatch(pid,{no,exp,qty,cost,why='open',ref=null,t=Date.now()}){
 const b=put({kind:'batch',pid,no:no||('B'+String(Date.now()).slice(-6)),exp:+exp||+addDays(today0(),365),cost:+cost||0,t},true);
 if(qty)put({kind:'mv',pid,bid:b.id,qty:+qty,why,ref,t,user:CUR.user?.id||null},true);
 scheduleSave();return b;
}
// الأصناف اللي كميتها بالمخزون أقل من المطلوب بهالفاتورة (بتجمع كل السطور لنفس الصنف)
function shortages(lines){const need={};for(const l of lines)need[l.pid]=(need[l.pid]||0)+l.uq*l.qty;
 return Object.entries(need).map(([pid,n])=>({p:get(pid),pid,need:n,have:sellable(pid)})).filter(x=>x.need>x.have)}
// سحب كمية من الدفعات: الأقرب انتهاءً أول. ما بينسحب أكثر من الموجود أبداً، فالمخزون ما بيصير سالب
function takeStock(pid,base,why,ref,t=Date.now()){
 if(base>sellable(pid))throw new Error('الكمية بالمخزون ما بتكفي');
 const used=[];let need=base;
 for(const b of liveBatches(pid)){if(!need)break;if(isExpired(b))continue;const k=Math.min(batchQty(b.id),need);if(k>0){put({kind:'mv',pid,bid:b.id,qty:-k,why,ref,t,user:CUR.user?.id||null},true);used.push([b.id,k]);need-=k}}
 return used;
}
// أصناف فيها دفعة بالسالب (من بيع قديم، أو جهازين باعوا آخر حبة وهم بدون نت): لازم تنجرد
const needCount=p=>stockOf(p.id)<0||all('batch').some(b=>b.pid===p.id&&batchQty(b.id)<0);
function adjustStock(pid,bid,delta,note){put({kind:'mv',pid,bid,qty:+delta,why:'adjust',ref:note||null,t:Date.now(),user:CUR.user?.id||null})}

// ---------- البيع ----------
function nextNo(kind){const k='next_'+kind;const used=all(kind).reduce((m,r)=>Math.max(m,+r.no||0),0);return Math.max(used+1,DB.meta[k]||1)}
function makeSale({lines,disc=0,pay='cash',app='',ref='',customer=null,paid=null,note=''}){
 if(shortages(lines).length)throw new Error('الكمية بالمخزون ما بتكفي');// قبل ما نكتب أي إشي
 const t=Date.now();const sub=lines.reduce((a,l)=>a+l.price*l.qty,0);const d=Math.min(+disc||0,sub);const total=r2(sub-d);
 const sale={kind:'sale',no:nextNo('sale'),t,sub:r2(sub),disc:r2(d),total,pay,app:pay==='bank'?app:'',ref,customer,paid:paid==null?total:r2(paid),note,user:CUR.user?.id||null,dev:DEVICE,lines:[]};
 sale.id=uid();
 const ratio=sub?total/sub:1;
 for(const l of lines){
  const p=get(l.pid);const base=l.uq*l.qty;
  const used=takeStock(l.pid,base,'sale',sale.id,t);
  sale.lines.push({pid:l.pid,name:p.name,unit:l.unit,uq:l.uq,qty:l.qty,price:r2(l.price),net:r2(l.price*ratio),cost:r2(cpb(p)*l.uq),used});
 }
 DB.meta.next_sale=sale.no+1;put(sale);return sale;
}
// كم رجع من كل سطر لحد هلأ
function returnedQty(saleId){const m={};for(const r of all('ret'))if(r.sale===saleId)for(const l of r.lines)m[l.i]=(m[l.i]||0)+l.qty;return m}
function makeReturn(sale,items,method,note,app=''){
 const t=Date.now();let total=0;const lines=[];
 const ret={kind:'ret',no:nextNo('ret'),sale:sale.id,saleNo:sale.no,t,method,app:method==='bank'?app:'',note,user:CUR.user?.id||null,lines,customer:sale.customer||null};ret.id=uid();
 for(const {i,qty} of items){if(!qty)continue;const l=sale.lines[i];const base=l.uq*qty;
  // بترجع للدفعة اللي انسحبت منها
  let left=base;for(const [bid,k] of l.used||[]){if(!left)break;const back=Math.min(k,left);put({kind:'mv',pid:l.pid,bid,qty:back,why:'return',ref:ret.id,t,user:CUR.user?.id||null},true);left-=back}
  if(left>0){const b=batchesOf(l.pid).slice(-1)[0];if(b)put({kind:'mv',pid:l.pid,bid:b.id,qty:left,why:'return',ref:ret.id,t},true)}
  const amt=r2((l.net??l.price)*qty);total+=amt;lines.push({i,pid:l.pid,name:l.name,unit:l.unit,uq:l.uq,qty,price:l.net??l.price,cost:l.cost,amt});
 }
 ret.total=r2(total);DB.meta.next_ret=ret.no+1;put(ret);return ret;
}

// ---------- المشتريات والموردين والزبائن ----------
function makePurchase({sup,no,t,lines,paid,note,method='cash'}){
 const pur={kind:'purchase',sup,no,t:+t||Date.now(),note,method,lines:[],paid:r2(paid)};pur.id=uid();let total=0;
 for(const l of lines){const p=get(l.pid);const u=p.units.find(x=>x.n===l.unit)||p.units[0];const base=u.q*l.qty;
  const b=addBatch(l.pid,{no:l.batchNo,exp:l.exp,qty:base,cost:l.cost/u.q*p.units[0].q,why:'purchase',ref:pur.id,t:pur.t});
  if(l.updateCost!==false){p.cost=r2(l.cost/u.q*p.units[0].q);put(p,true)}
  if(l.bonus){put({kind:'mv',pid:l.pid,bid:b.id,qty:l.bonus*u.q,why:'bonus',ref:pur.id,t:pur.t},true)}
  const lt=r2(l.cost*l.qty);total+=lt;pur.lines.push({pid:l.pid,name:p.name,unit:u.n,uq:u.q,qty:+l.qty,bonus:+l.bonus||0,cost:+l.cost,exp:+l.exp,bid:b.id,total:lt});
 }
 pur.total=r2(total);put(pur);return pur;
}
function supBalance(sid){let b=0;for(const p of all('purchase'))if(p.sup===sid)b+=p.total-(p.paid||0);for(const x of all('spay'))if(x.sup===sid)b-=x.amount;return r2(b)}
function custBalance(cid){let b=0;for(const s of all('sale'))if(s.customer===cid)b+=s.total-(s.paid||0);for(const x of all('cpay'))if(x.customer===cid)b-=x.amount;for(const r of all('ret'))if(r.customer===cid&&r.method==='debt')b-=r.total;return r2(b)}

// ---------- الإحصائيات ----------
function agg(from,to){
 let s=0,cost=0,n=0,disc=0,ret=0,retCost=0,exp=0;const byP={},byQ={},byPay={cash:0,bank:0,debt:0},byHour=Array(24).fill(0),byCat={},byType={};
 for(const x of IDX.sale.values()){if(x.del||x.t<from||x.t>=to)continue;n++;disc+=x.disc||0;
  const h=new Date(x.t).getHours();byHour[h]+=x.total;byPay[x.pay]=(byPay[x.pay]||0)+x.total;if(x.pay==='bank'){const k='app:'+(x.app||'other');byPay[k]=(byPay[k]||0)+x.total}
  for(const l of x.lines){const v=(l.net??l.price)*l.qty,c=l.cost*l.qty;s+=v;cost+=c;byP[l.pid]=(byP[l.pid]||0)+v;byQ[l.pid]=(byQ[l.pid]||0)+l.uq*l.qty;
   const p=get(l.pid);if(p){byCat[p.cat]=(byCat[p.cat]||0)+v;byType[p.type]=(byType[p.type]||0)+v}}}
 for(const r of IDX.ret.values()){if(r.del||r.t<from||r.t>=to)continue;ret+=r.total;for(const l of r.lines)retCost+=l.cost*l.qty}
 for(const e of IDX.expense.values()){if(e.del||e.t<from||e.t>=to)continue;exp+=e.amount}
 const net=s-ret,gp=net-(cost-retCost);
 return {s,net,cost:cost-retCost,gp,n,disc,ret,exp,np:gp-exp,byP,byQ,byPay,byHour,byCat,byType,avg:n?s/n:0};
}
// بداية الأسبوع السبت
function periods(){
 const now=Date.now(),t0=+today0(),dow=(new Date(t0).getDay()+1)%7,w0=+addDays(new Date(t0),-dow);
 const d=new Date(t0),m0=+new Date(d.getFullYear(),d.getMonth(),1),pm0=+new Date(d.getFullYear(),d.getMonth()-1,1);
 return [
  {k:'today',t:'اليوم',cur:agg(t0,now+1),prev:agg(t0-864e5,now-864e5),vs:'مقابل أمس لنفس الساعة'},
  {k:'week',t:'هذا الأسبوع',cur:agg(w0,now+1),prev:agg(w0-7*864e5,now-7*864e5),vs:'مقابل نفس الأيام من الأسبوع الماضي'},
  {k:'month',t:'هذا الشهر',cur:agg(m0,now+1),prev:agg(pm0,Math.min(pm0+(now-m0),m0)),vs:'مقابل نفس الأيام من الشهر الماضي'}
 ];
}
// نقدية الدرج لليوم
function cashOfDay(t0){
 const t1=t0+864e5;let sales=0,ret=0,exp=0,sp=0,cp=0;
 for(const s of IDX.sale.values())if(!s.del&&s.t>=t0&&s.t<t1){if(s.pay==='cash')sales+=s.total;else if(s.pay==='debt')sales+=s.paid||0}
 for(const r of IDX.ret.values())if(!r.del&&r.t>=t0&&r.t<t1&&r.method==='cash')ret+=r.total;
 for(const e of IDX.expense.values())if(!e.del&&e.t>=t0&&e.t<t1&&e.method==='cash')exp+=e.amount;
 for(const x of IDX.spay.values())if(!x.del&&x.t>=t0&&x.t<t1&&x.method==='cash')sp+=x.amount;
 for(const x of IDX.purchase.values())if(!x.del&&x.t>=t0&&x.t<t1&&x.method==='cash')sp+=x.paid||0;
 for(const x of IDX.cpay.values())if(!x.del&&x.t>=t0&&x.t<t1&&x.method!=='bank')cp+=x.amount;
 return {sales:r2(sales),ret:r2(ret),exp:r2(exp),sp:r2(sp),cp:r2(cp),net:r2(sales+cp-ret-exp-sp)};
}

// ---------- المستخدم الحالي ----------
const CUR={user:null};
// بدون مستخدم مسجّل ما في أي صلاحية
const can=what=>{const role=CUR.user?.role;return !!(role&&CAN[role]&&CAN[role].includes(what))};
