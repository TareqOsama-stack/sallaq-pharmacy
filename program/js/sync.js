/* المزامنة مع قاعدة البيانات السحابية (سوبابيس)
   كل جهاز بيشتغل على نسخته المحلية حتى لو النت مقطوع، ولما يرجع النت بيبعت اللي تغيّر وبيسحب اللي تغيّر من الأجهزة الثانية. */
'use strict';
const SYNC={state:'off',last:null,err:'',busy:false,timer:null};
// قاعدة بيانات الصيدلية على سوبابيس. هذا المفتاح العام (publishable) آمن ينحط هون: ما بيقدر يقرأ ولا يكتب إشي بدون تسجيل دخول بحساب الصيدلية
const SB_DEFAULT={url:'https://rsitpdntuuclvuoxipaf.supabase.co',key:'sb_publishable_qPSuuzn5KG_mVHoF-Aksfg_cppEMOZU'};
// إعدادات الربط بتضل على هالجهاز بس (ما بتتزامن)، عشان كل جهاز إله دخوله الخاص
function syncCfg(){const m=DB.meta.sync;if(m)return m;const old=settings().sync;if(old&&old.url){DB.meta.sync={...old};const s={...settings()};delete s.sync;put(s,true);saveNow();return DB.meta.sync}return {}}
function syncReady(){const c=syncCfg();return !!(c.url&&c.key&&c.refresh)}
async function sbFetch(path,opt={}){
 const c=syncCfg();
 const tok=await sbToken();
 const r=await fetch(c.url.replace(/\/$/,'')+path,{...opt,headers:{apikey:c.key,Authorization:'Bearer '+tok,'Content-Type':'application/json',...(opt.headers||{})}});
 if(!r.ok)throw new Error('سيرفر '+r.status+': '+(await r.text()).slice(0,160));
 const t=await r.text();return t?JSON.parse(t):null; // الحفظ بيرجع رد فاضي
}
// تسجيل الدخول بحساب الصيدلية مرة وحدة، وبعدين بنجدد الدخول لحاله
async function sbLogin(url,key,email,password){
 const r=await fetch(url.replace(/\/$/,'')+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
 const j=await r.json();if(!r.ok)throw new Error(j.error_description||j.msg||'ما زبط تسجيل الدخول');
 return j;
}
let TOKEN={v:'',exp:0};
async function sbToken(){
 if(TOKEN.v&&Date.now()<TOKEN.exp-60e3)return TOKEN.v;
 const c=syncCfg();
 const r=await fetch(c.url.replace(/\/$/,'')+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:c.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:c.refresh})});
 const j=await r.json();if(!r.ok)throw new Error('انتهى تسجيل الدخول، سجّل من الإعدادات مرة ثانية');
 TOKEN={v:j.access_token,exp:Date.now()+j.expires_in*1000};
 DB.meta.sync={...syncCfg(),refresh:j.refresh_token};saveNow();
 return TOKEN.v;
}
// لو في مزامنة شغّالة بنستناها بدل ما نبدأ وحدة ثانية
function syncNow(){if(!SYNC.p)SYNC.p=syncRun().finally(()=>{SYNC.p=null});return SYNC.p}
// قبل ما نثبّت البيع بنسحب آخر الكميات من الجهاز الثاني. لو النت بطيء أو مقطوع ما بنوقّف الزبون
function freshStock(ms=2500){if(!syncReady()||navigator.onLine===false||SYNC.state==='error')return Promise.resolve();
 return Promise.race([syncNow(),new Promise(r=>setTimeout(r,ms))])}
async function syncRun(){
 if(!syncReady()||SYNC.busy)return;
 if(typeof navigator!=='undefined'&&navigator.onLine===false){SYNC.state='offline';syncUI();return}
 SYNC.busy=true;SYNC.state='syncing';syncUI();
 try{
  // ١) نبعت اللي تغيّر عندنا
  const ids=[...dirty];
  for(let i=0;i<ids.length;i+=400){
   const rows=ids.slice(i,i+400).map(id=>DB.recs.get(id)).filter(Boolean).filter(r=>r.id!=='settings'||true)
    .map(r=>({id:r.id,kind:r.kind,data:r,up:r.up,deleted:!!r.del}));
   if(rows.length)await sbFetch('/rest/v1/records',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows)});
   rows.forEach(r=>dirty.delete(r.id));
  }
  // ٢) نسحب اللي تغيّر من الأجهزة الثانية
  // بنرجع دقيقتين لورا عشان ما يفوتنا تعديل وصل متأخر من جهاز ثاني
  let cursor=DB.meta.cursor||'1970-01-01T00:00:00Z',got=0,changed=false;
  let from=DB.meta.cursor?new Date(Date.parse(cursor)-120e3).toISOString():cursor;
  for(;;){
   const rows=await sbFetch('/rest/v1/records?select=data,updated_at&updated_at=gt.'+encodeURIComponent(from)+'&order=updated_at.asc&limit=1000');
   for(const row of rows){if(merge(row.data))changed=true;if(row.updated_at>cursor)cursor=row.updated_at;from=row.updated_at}
   got+=rows.length;if(rows.length<1000)break;
  }
  DB.meta.cursor=cursor;
  SYNC.state='ok';SYNC.last=Date.now();SYNC.err='';
  saveNow();if(changed&&typeof render==='function'){refreshUser();if(CUR.user)render()}
 }catch(e){SYNC.state='error';SYNC.err=e.message}
 SYNC.busy=false;syncUI();
}
// بعد أي تعديل بنزامن بسرعة، عشان الجهاز الثاني يشوفه وما تتكرر أرقام الفواتير
let kickT=null;function kickSync(){if(!syncReady())return;clearTimeout(kickT);kickT=setTimeout(syncNow,1500)}
function startSync(){clearInterval(SYNC.timer);if(!syncReady()){SYNC.state='off';syncUI();return}
 syncNow();SYNC.timer=setInterval(syncNow,20000);
 try{addEventListener('online',syncNow)}catch(e){}
}
function syncUI(){const el=document.getElementById('syncPill');if(!el)return;
 const m={off:['dot-off','شغّال على هذا الجهاز فقط'],syncing:['dot-wait','عم يزامن…'],ok:['dot-ok','متزامن '+(SYNC.last?fmtTime(SYNC.last):'')],offline:['dot-wait','بدون نت • بيزامن لما يرجع'],error:['dot-bad','في مشكلة بالمزامنة']}[SYNC.state]||['dot-off',''];
 el.innerHTML=`<span class="dot ${m[0]}"></span>${m[1]}${dirty.size&&SYNC.state!=='off'?` • ${num(dirty.size)} بانتظار الإرسال`:''}`;el.title=SYNC.err||'';
}
