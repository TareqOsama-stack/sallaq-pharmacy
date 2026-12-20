/* بيانات تجريبية عشان تجرب البرنامج قبل ما تدخل بياناتك الحقيقية */
'use strict';
function buildSample(){
 wipe();
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const T0=today0(),now=Date.now();
 put({...settings(),phone:'+972 56 724 0653',sample:true},true);
 const users=[
  put({kind:'user',name:'طارق',role:'admin',pin:''},true),
  put({kind:'user',name:'كاشير المسا',role:'cashier',pin:''},true),
  put({kind:'user',name:'موظف الكاشير',role:'cashier',pin:''},true)
 ];
 const SUP=[
  ['مستودع النور للأدوية','059-111-2233','أدوية عامة ومضادات حيوية','أبو محمد','توصيل يومي قبل الظهر',[0,1,3]],
  ['شركة الرعاية للتوزيع الطبي','059-222-3344','أدوية الأمراض المزمنة والحساسية','م. خالد','دفع كل أسبوعين',[2,4]],
  ['مؤسسة البلسم','056-333-4455','فيتامينات ومكملات','سامي','',[5]],
  ['شركة الواحة لمنتجات الأطفال','059-444-5566','حليب أطفال وحفاضات','أبو أحمد','طلبية كل خميس',[6]],
  ['مستودع الأمل للمستلزمات','056-555-6677','مستلزمات طبية وتجميل','رامي','',[7,8]]
 ].map(s=>put({kind:'supplier',name:s[0],phone:s[1],spec:s[2],contact:s[3],note:s[4],cats:s[5]},true));
 const P=[
  ['بنادول ٥٠٠ ملغ',0,'حبوب وأقراص',[2,12],7,[10,5.5,0.5],0],['بنادول أدفانس',0,'حبوب وأقراص',[2,12],9,[13,7,0.6],0],['أدول شراب للأطفال',0,'شراب',[],7,[12],0],
  ['بروفين ٤٠٠ ملغ',0,'حبوب وأقراص',[3,10],9,[15,5.5,0.6],0],['فولتارين جل',0,'كريم ومرهم وجل',[],18,[28],4],
  ['أوغمنتين ١ غرام',1,'حبوب وأقراص',[2,7],32,[45,24],0],['أموكسيل ٥٠٠ ملغ',1,'كبسولات',[2,8],12,[20,10.5],0],['زيثرومكس ٥٠٠ ملغ',1,'حبوب وأقراص',[1,3],28,[40],0],
  ['فلاجيل ٥٠٠ ملغ',1,'حبوب وأقراص',[2,10],9,[15,8,0.8],0],['جلوكوفاج ٨٥٠ ملغ',2,'حبوب وأقراص',[3,10],11,[18,6.5],1],['كونكور ٥ ملغ',2,'حبوب وأقراص',[3,10],19,[30,10.5],1],
  ['أملور ٥ ملغ',2,'حبوب وأقراص',[3,10],22,[34,12],1],['ليبيتور ٢٠ ملغ',2,'حبوب وأقراص',[3,10],35,[52,18],1],['نيكسيوم ٤٠ ملغ',3,'كبسولات',[2,7],30,[46,24,3.5],0],
  ['أوميبرازول ٢٠ ملغ',3,'كبسولات',[2,7],8,[14,7.5,1.1],0],['أملاح إماهة فموية',3,'أكياس',[10],15,[25,3],0],['موتيليوم شراب',3,'شراب',[],10,[17],0],
  ['فنتولين بخاخ',4,'بخاخ',[],16,[25],1],['كلاريتين ١٠ ملغ',4,'حبوب وأقراص',[1,10],12,[19,2],1],['زيرتك شراب',4,'شراب',[],14,[22],1],
  ['ستربسلز',4,'أقراص استحلاب',[2,12],9,[14,7.5,0.7],1],['قطرة عيون مرطبة',4,'قطرة عين أو أذن أو أنف',[],11,[18],1],
  ['فيتامين د ٥٠ ألف وحدة',5,'فيتامينات ومكملات',[1,4],10,[18,5],2],['سنتروم متعدد الفيتامينات',5,'فيتامينات ومكملات',[3,10],40,[60,21],2],['فيتامين سي فوّار',5,'أقراص فوّارة',[20],9,[15,0.9],2],
  ['حديد فيروجلوبين',5,'كبسولات',[3,10],22,[35,12.5],2],['حليب أطفال رقم ١',6,'حليب أطفال',[],38,[48],3],['حليب أطفال رقم ٢',6,'حليب أطفال',[],38,[48],3],
  ['حفاضات مقاس ٤',6,'حفاضات',[30],30,[40,1.5],3],['بيبانثين كريم',6,'كريم ومرهم وجل',[],14,[22],3],['تحاميل باراسيتامول للأطفال',6,'تحاميل',[2,5],8,[13,7,1.5],3],
  ['واقي شمس ٥٠',7,'مستحضرات تجميل',[],35,[55],4],['شامبو ضد القشرة',7,'شامبو وعناية بالشعر',[],18,[29],4],['كريم مرطب للبشرة',7,'عناية بالبشرة',[],20,[32],4],
  ['معقم يدين ٥٠٠ مل',7,'عناية شخصية',[],8,[14],4],['كمامات طبية',8,'مستلزمات طبية',[50],10,[18,0.5],4],['ميزان حرارة رقمي',8,'أجهزة طبية',[],15,[25],4],
  ['إبر ٥ مل',8,'مستلزمات طبية',[100],25,[40,0.5],4],['جهاز قياس ضغط',8,'أجهزة طبية',[],85,[120],4],['فيوسيدين كريم',9,'كريم ومرهم وجل',[],12,[19],0]
 ];
 const prods=P.map((p,i)=>{const t=TYPES[tIdx(p[2])];
  return put({kind:'product',name:p[0],cat:p[1],type:p[2],units:makeUnits(t.u,p[3].length?p[3]:t.c,p[5]),cost:p[4],sup:SUP[p[6]].id,
   barcode:ean13('62'+String(1000000000+i*7919+Math.round(rnd()*9999)).slice(0,10)),min:0,shelf:'رف '+(1+i%8),rx:p[1]===1||p[1]===2,active:true},true)});
 prods.forEach(p=>p.min=p.units[0].q*3);
 const cust=[['أبو خليل','059-700-1122'],['أم محمد','059-700-3344'],['الحاج سليم','056-700-5566'],['عيادة الأمل','059-700-7788']].map(c=>put({kind:'customer',name:c[0],phone:c[1],note:''},true));
 // المبيعات
 const sales=[];const sold={};
 for(let d=-95;d<=0;d++){
  const day=addDays(T0,d);const base=day.getDay()===5?16:24;const trend=1+(d+95)/300;
  const n=Math.round((base+rnd()*14)*trend);
  for(let k=0;k<n;k++){
   const t=+new Date(day.getFullYear(),day.getMonth(),day.getDate(),9+Math.floor(rnd()*12),Math.floor(rnd()*60));if(t>now)continue;
   const lines=[];const cnt=1+Math.floor(rnd()*3);
   for(let j=0;j<cnt;j++){const p=prods[Math.floor(rnd()*rnd()*prods.length)];const su=sellUnits(p);const u=su[Math.floor(rnd()*su.length)];const q=1+Math.floor(rnd()*rnd()*3);
    if(lines.some(l=>l.pid===p.id&&l.unit===u.n))continue;
    lines.push({pid:p.id,name:p.name,unit:u.n,uq:u.q,qty:q,price:u.price,net:u.price,cost:r2(cpb(p)*u.q)});sold[p.id]=(sold[p.id]||0)+u.q*q}
   const total=r2(lines.reduce((a,l)=>a+l.price*l.qty,0));
   const r=rnd();const debt=r<.012;
   sales.push({kind:'sale',t,sub:total,disc:0,total,pay:debt?'debt':(r<.8?'cash':'bank'),app:debt||r<.8?'':['jawwal','palpay','bop'][Math.floor(rnd()*3)],customer:debt?cust[Math.floor(rnd()*cust.length)].id:null,paid:debt?0:total,user:users[rnd()<.6?0:2].id,lines});
  }
 }
 // مخزون أول المدة: اللي انباع + الباقي
 const t80=+addDays(T0,-100);
 const lowIdx=new Set([3,10,27,34]);
 prods.forEach((p,i)=>{
  const big=p.units[0].q;const remain=lowIdx.has(i)?big+(p.units.length>1?p.units[p.units.length-1].q*3:0):Math.round(3+rnd()*14)*big+(big>1?Math.floor(rnd()*big):0);
  const months=i%9===3?1:(i%11===5?2:Math.round(5+rnd()*18));
  const b=put({kind:'batch',pid:p.id,no:'L'+(4100+i),exp:+addDays(T0,months*30-Math.round(rnd()*20)),cost:p.cost,t:t80},true);
  put({kind:'mv',pid:p.id,bid:b.id,qty:(sold[p.id]||0)+remain,why:'open',ref:null,t:t80},true);
  p._b=b.id;
 });
 let no=1;
 for(const s of sales.sort((a,b)=>a.t-b.t)){s.no=no++;s.id=uid()+no;
  for(const l of s.lines){const p=get(l.pid);l.used=[[p._b,l.uq*l.qty]];put({kind:'mv',pid:l.pid,bid:p._b,qty:-l.uq*l.qty,why:'sale',ref:s.id,t:s.t},true)}
  put(s,true);
 }
 prods.forEach(p=>{delete p._b});
 DB.meta.next_sale=no;
 // مشتريات حديثة لكل مورد
 const purch=[[0,-17,0],[0,-3,0.6],[1,-6,0.5],[2,-12,0],[3,-8,0],[3,-1,0.65],[4,-20,0.6]];
 purch.forEach(([si,dd,paidRatio],k)=>{
  const sp=prods.filter(p=>p.sup===SUP[si].id).slice(0,4);
  const lines=sp.map((p,j)=>({pid:p.id,unit:p.units[0].n,qty:3+((k+j)%5)*2,cost:p.cost,exp:+addDays(T0,300+j*40),batchNo:'P'+(500+k*10+j),updateCost:false}));
  const total=lines.reduce((a,l)=>a+l.cost*l.qty,0);
  makePurchase({sup:SUP[si].id,no:'ف-'+(4300+k*37),t:+addDays(T0,dd)+11*36e5,lines,paid:r2(total*paidRatio),note:'',method:'cash'});
 });
 // دفعة لمورد
 put({kind:'spay',sup:SUP[0].id,amount:500,t:+addDays(T0,-2)+14*36e5,method:'cash',note:'دفعة على الحساب'},true);
 // دفعات زبائن
 put({kind:'cpay',customer:cust[0].id,amount:30,t:+addDays(T0,-4)+12*36e5,method:'cash',note:''},true);
 // مصاريف
 const m0=new Date(T0.getFullYear(),T0.getMonth(),1);
 [['إيجار',1200,0],['كهرباء ومولد',380,2],['إنترنت واتصالات',90,3],['نظافة',60,9],['مواصلات وتوصيل',45,12]].forEach(([c,a,d])=>{
  for(const base of [-3,-2,-1,0].map(k=>+new Date(m0.getFullYear(),m0.getMonth()+k,1))){const t=base+d*864e5+10*36e5;if(t<now)put({kind:'expense',cat:c,amount:a,t,method:'cash',note:''},true)}});
 // مرتجع
 const s1=all('sale').filter(s=>s.t<+addDays(T0,-1)).slice(-5)[0];
 if(s1){CUR.user=users[0];makeReturn(s1,[{i:0,qty:1}],'cash','الزبون غيّر رأيه');CUR.user=null}
 // إغلاقات صندوق للأيام الماضية
 for(let d=-6;d<=-1;d++){const t0=+addDays(T0,d);const c=cashOfDay(t0);const counted=c.net+200+(d===-3?-15:0);
  put({kind:'close',day:isoDay(t0),t:t0+21*36e5,opening:200,expected:r2(c.net+200),counted:r2(counted),diff:r2(counted-c.net-200),note:d===-3?'نقص ١٥ شيكل، راجعنا الفواتير':'',user:users[0].id,...c},true);}
 rebuildIndex();
 saveNow();
}
