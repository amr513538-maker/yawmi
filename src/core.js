// يومي: المخزن الموحد. كل شاشة بتقرا من هنا، ومفيش معلومة ليها مكانين.
(function(){
  var pad=function(n){return String(n).padStart(2,'0')};
  var COL=['#0f7a5c','#2563eb','#c2410c','#7c3aed','#be123c','#0e7490','#64748b'];
  var K={set:'yawmi-set2',food:'yawmi-food2',lib:'yawmi4-lib',dash:'yawmi-dash',day:'yawmi-day-'};
  // أول مرة تنزيل؟ yawmi-onb: old = تليفون كان عليه بيانات قبل التحديث ده (البيانات زي ما هي)، new = تنزيل جديد لسه ما جاوبش على أسئلة البداية، done = جاوب
  var ONB='yawmi-onb';
  (function(){try{if(localStorage.getItem(ONB))return;var any=false;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('yawmi')===0){any=true;break}}localStorage.setItem(ONB,any?'old':'new')}catch(e){}})();
  function onb(v){try{if(v)localStorage.setItem(ONB,v);return localStorage.getItem(ONB)||'old'}catch(e){return 'old'}}
  // تنزيل جديد: من غير الأوزان والكورسات اللي كانت مثال
  function fresh(){return onb()!=='old'}
  function uid(){return 'x'+Math.random().toString(36).slice(2,8)}
  function clone(o){return JSON.parse(JSON.stringify(o))}
  function isObj(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
  function arr(v){return Array.isArray(v)?v:[]}
  function numv(v,d){v=+v;return isFinite(v)?v:d}
  // دمج عميق مع الافتراضي: أي مفتاح ناقص أو نوعه غلط (object/array) بياخد الافتراضي
  function fill(st,D){var dirty=false;Object.keys(D).forEach(function(k){var d=D[k],v=st[k];
      if(v===undefined||(v===null&&d!==null)||(Array.isArray(d)!==Array.isArray(v))||(isObj(d)&&!isObj(v))){st[k]=clone(d);dirty=true}
      else if(isObj(d)&&k!=='sched'&&k!=='days'&&fill(v,d))dirty=true});return dirty}
  function load(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?v:d}catch(e){return d}}
  // جمع العدد بالعربي: 1 «يوم واحد»، 2 «يومين»، 3–10 «3 أيام»، 11+ «11 يوم». الصفر بالمفرد
  function plural(n,one,two,few,many){n=typeof n==='string'?num(n):+n;n=n||0;many=many||String(one).split(' ')[0];var a=Math.abs(n)%100;return n===1?one:(n===2?two:n+' '+(a>=3&&a<=10?few:many))}
  // رقم من كتابة المستخدم: الأرقام العربي والفارسي، والفاصلة العشرية (٫ أو ,). غير كده NaN
  function num(v){v=String(v==null?'':v).trim().replace(/[\u0660-\u0669]/g,function(c){return c.charCodeAt(0)-0x660}).replace(/[\u06F0-\u06F9]/g,function(c){return c.charCodeAt(0)-0x6F0}).replace(/\u066B/g,'.').replace(/[\u060C\u066C]/g,',');v=/^\d{1,3}(,\d{3})+$/.test(v)?v.replace(/,/g,''):v.replace(/,/g,'.');return /^\d+(\.\d*)?$|^\.\d+$/.test(v)?+v:NaN}
  function store(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}changed(k)}
  var nt=null;
  function changed(k){try{if(window.parent&&window.parent!==window)window.parent.postMessage({yawmiChanged:k},'*')}catch(e){}}
  function key(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  function toDate(k){var p=k.split('-');return new Date(+p[0],+p[1]-1,+p[2])}
  function addDays(k,n){var d=toDate(k);d.setDate(d.getDate()+n);return key(d)}
  function dmy(k){var p=String(k||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(k||'')}
  function fmt(m){m=((m%1440)+1440)%1440;var h=Math.floor(m/60);return (h%12||12)+':'+pad(m%60)+' '+(h<12?'ص':'م')}

  // ---- الإعدادات
  function B(n,s,e,c,o){var b={id:uid(),n:n,s:s,e:e,color:COL[c],tasks:[]};for(var k in o)b[k]=o[k];return b}
  function tk(t,m){return{id:uid(),t:t,m:m||''}}
  function defaults(){return{
    days:{0:'work',1:'work',2:'work',3:'work',4:'work',5:'off',6:'work'},
    sched:{work:[
      B('الصبح',390,450,6,{tasks:[tk('صحيان'),tk('خد أكل الشغل من التلاجة')]}),
      B('الشغل',480,1020,6,{locked:true}),
      B('الرجوع',1020,1080,6,{locked:true,rest:true}),
      B('قبل الجيم',1080,1100,2,{rest:true,tasks:[tk('تغيير هدوم الجيم')]}),
      B('الجيم',1100,1230,2,{timer:true,gym:true,tasks:[tk('تمرين اليوم','gym'),tk('شاور')]}),
      B('العشا والكورس',1245,1335,1,{timer:true,study:true,studyMin:60,tasks:[tk('حصة الكورس','course')]}),
      B('تجهيز بكرة والنوم',1350,1440,3,{tasks:[tk('تجهيز بكرة','prep'),tk('PUBG ساعة واحدة'),tk('نوم قبل 12','sleep')]})],
     off:[
      B('الصبح',540,600,6,{tasks:[tk('الوزن قبل الفطار')]}),
      B('مراجعة الأسبوع',660,690,1,{tasks:[tk('مراجعة كلمات الأسبوع'),tk('عدد الدروس اللي خلصت')]}),
      B('تجهيز الأسبوع',840,900,5,{tasks:[tk('شراء الأساسيات'),tk('طبخ في علب'),tk('غسيل هدوم الجيم')]}),
      B('الراحة',900,1350,6,{rest:true}),
      B('تجهيز بكرة والنوم',1350,1440,3,{tasks:[tk('تجهيز بكرة','prep'),tk('نوم قبل 12','sleep')]})]},
    policy:{gap:15,sleep:420,gymmax:150},
    meals:[],
    marks:[{k:'meal',n:'الأكل',p:30,on:true},{k:'gym',n:'الجيم',p:25,on:true},{k:'course',n:'الكورس',p:20,on:true},{k:'sleep',n:'النوم',p:15,on:true},{k:'prep',n:'تجهيز بكرة',p:5,on:true},{k:'cre',n:'الكرياتين',p:5,on:true},{k:'pray',n:'الصلاة',p:10,on:false}],
    notif:{all:true,types:{meal:true,cre:true,gym:true,course:true,prep:true,sleep:true,weight:true},lead:5,sound:'def',snooze:10,q:{on:false,s:0,e:360}},
    fixes:[],train:{active:'arnold',mine:[],test:['bench','ohp'],deload:6,since:''},prepList:[{id:'p1',t:'هدوم الشغل'}],
    me:{name:'',height:180,goal:'',start:'2026-11-21',end:'2027-05-21',rate:'mid'},look:'1',font:'m',
    // الصلاة: src gps = آخر موقع اتاخد من التليفون (lat/lng/fix)، وإلا المحافظة gov. العدّ في الرقم اليومي = علامة pray
    prayer:{on:true,src:'gps',gov:'cairo',lat:null,lng:null,fix:'',nt:{fajr:true,dhuhr:true,asr:true,maghrib:true,isha:true}},
    // المساعد: المزوّد والموديل والإرسال بالصوت. المفتاح نفسه في yawmi-ai-key لوحده (برّه النسخة الاحتياطية)
    ai:{prov:'gemini',model:{claude:'claude-opus-5-5',or:'',local:'e4b'},auto:false,offLocal:true,phone:{cal:false,contacts:false,call:false,sms:false,alarm:false,health:false,usage:false,dev:false},ctl:{on:false,apps:{},sens:{bank:false,pass:false,otp:false,sms:false,sec:false}}},
    // ويدجت الإحصائيات: اللي يظهر فيها
    widget:{score:true,meals:true,block:true,course:true,prayer:true},
    dayEnd:180,exc:[],timer:{warn:10,ask:240,prompt:true},
    shop:[],
    cdef:{steps:['مشاهدة الدرس','تطبيق عملي','تلخيص الدرس'],per:1,cats:['محاسبة','لغات','تقنية']},
    smart:{max:3,fam:{sleep:true,food:true,gym:true,course:true,weight:true,wins:true}},
    brief:{am:{on:true,t:400},pm:{on:true,t:1380},fri:{on:true,t:600}},
    abk:{on:true,every:'week',keep:4},lock:{on:false,how:'pin',pin:'',after:0}}}
  function settings(){var D=defaults(),st=load(K.set,null),dirty=false;
    if(!st||!st.sched||!Array.isArray(st.sched.work)){st=D;dirty=true}
    if(fill(st,D))dirty=true;
    if(!isObj(st.days)){st.days=D.days;dirty=true}
    ['work','off'].forEach(function(t){if(!Array.isArray(st.sched[t])){st.sched[t]=[];dirty=true}
      var ok=st.sched[t].filter(function(b){return isObj(b)&&isFinite(+b.s)&&isFinite(+b.e)});if(ok.length!==st.sched[t].length){st.sched[t]=ok;dirty=true}
      ok.forEach(function(b){if(!b.id){b.id=uid();dirty=true}if(!Array.isArray(b.tasks)){b.tasks=[];dirty=true}
        var tk2=b.tasks.filter(isObj);if(tk2.length!==b.tasks.length){b.tasks=tk2;dirty=true}tk2.forEach(function(x){if(!x.id){x.id=uid();dirty=true}})})});
    if(!Array.isArray(st.marks)||!st.marks.length){st.marks=D.marks;dirty=true}
    if(!st.marks.some(function(m){return isObj(m)&&m.k==='pray'})){st.marks.push({k:'pray',n:'الصلاة',p:10,on:false});dirty=true}
    if(normTrain(st,D))dirty=true;
    if(!Array.isArray(st.prepList)){st.prepList=[];dirty=true}var pl=st.prepList.filter(function(q){return isObj(q)&&typeof q.t==='string'&&q.t.trim()&&q.id});if(pl.length!==st.prepList.length){st.prepList=pl;dirty=true}
    if(dirty)try{localStorage.setItem(K.set,JSON.stringify(st))}catch(e){}
    return st}

  // ---- الأكل
  function F(id,n,u,p,k,c){return{id:id,n:n,u:u,p:p,k:k,c:c}}
  function foodDefaults(){return{kcal:2900,
    foods:[F('egg','بيض','بيضة',6,75,1),F('bread','عيش بلدي','رغيف',8,250,1),F('ful','فول','طبق صغير',12,200,1),F('adas','عدس','طبق',14,230,1),
      F('qarish','جبنة قريش','100 جم',14,100,1),F('cheese','جبنة بيضا','قطعة',7,130,2),F('yog','زبادي','علبة',5,80,1),F('milk','لبن','كوباية',8,150,2),
      F('banana','موز','موزة',1,105,1),F('dates','بلح','3 بلحات',1,70,1),F('rice','رز','طبق',5,330,1),F('pasta','مكرونة','طبق',9,350,1),
      F('chicken','فراخ صدور','قطعة 120 جم',35,200,3),F('liver','كبدة فراخ','100 جم',24,170,2),F('tuna','تونة','علبة',25,180,3),
      F('peanut','سوداني','كف',8,170,2),F('pb','زبدة فول سوداني','معلقة كبيرة',4,95,2),F('halawa','حلاوة طحينية','قطعة',5,210,1),
      F('oats','شوفان','4 معالق',5,150,2),F('potato','بطاطس مسلوقة','واحدة',3,130,1),F('veg','سلطة','طبق',1,30,1),F('home','خضار مطبوخ','طبق',4,150,1)],
    meals:[{id:'m1',n:'الفطار',t:405,to:555,work:true,off:true,opts:[[['egg',3],['bread',2],['qarish',1]],[['ful',1],['egg',2],['bread',2]]]},
      {id:'m2',n:'الغدا',t:780,to:870,work:true,off:true,opts:[[['rice',1],['chicken',1],['veg',1]],[['pasta',1],['tuna',1]],[['adas',1],['rice',1],['egg',2]]]},
      {id:'m3',n:'السناك',t:990,to:990,work:true,off:true,opts:[[['banana',1],['bread',1],['cheese',1]],[['yog',1],['dates',1],['peanut',1]]]},
      {id:'m4',n:'العشا',t:1245,to:1245,work:true,off:true,opts:[[['home',1],['egg',2],['bread',1]],[['chicken',1],['rice',1]]]}],
    sups:[{id:'s1',n:'كرياتين',dose:'5 جم',when:'pre',t:1080,days:'all',p:0,k:0,nt:true,mark:true},{id:'s2',n:'قهوة',dose:'كوباية',when:'pre',t:1080,days:'gym',p:0,k:0,nt:true}],
    bought:{}}}
  var CK0={chicken:2,liver:2,rice:1,pasta:1,adas:1,ful:1,potato:1,home:1};
  function food(){var f=load(K.food,null);if(!f||!Array.isArray(f.foods)||!Array.isArray(f.meals))f=foodDefaults();
    f.foods=f.foods.filter(function(x){return isObj(x)&&x.id}).map(function(x){x.p=numv(x.p,0);x.k=numv(x.k,0);x.c=numv(x.c,1);return x});
    f.meals=f.meals.filter(isObj).map(function(m){m.opts=arr(m.opts).filter(Array.isArray).map(function(o){return o.filter(Array.isArray)});m.t=numv(m.t,480);m.to=numv(m.to,m.t);return m});
    f.fav=arr(f.fav).filter(function(x){return typeof x==='string'&&x});
    f.sups=arr(f.sups).filter(isObj).map(function(x){if(typeof x.when!=='string')x.when='time';x.t=numv(x.t,480);x.p=numv(x.p,0);x.k=numv(x.k,0);return x});
    // التموين: النظام، الأكل المطبوخ في التلاجة، وكل أكلة بتتطبخ ولا لأ (0 لأ، 1 بتتطبخ، 2 فراخ أو لحمة نية)
    f.foods.forEach(function(x){if([0,1,2].indexOf(x.cook)<0)x.cook=CK0[x.id]||0});
    if(!isObj(f.prov)||['batch','prep'].indexOf(f.prov.sys)<0)f.prov={sys:'batch'};
    f.fridge=arr(f.fridge).filter(function(b){return isObj(b)&&/^\d{4}-\d\d-\d\d$/.test(b.d)&&Array.isArray(b.items)}).map(function(b){return{d:b.d,items:b.items.filter(function(q){return Array.isArray(q)&&typeof q[0]==='string'&&q[1]>0})}});
    f.bought=isObj(f.bought)?f.bought:{};f.kcal=numv(f.kcal,0)||2900;return f}

  // ---- الوقت واليوم
  function clock(st){st=st||settings();var cut=st.dayEnd||0,r=new Date(),l=new Date(r.getTime()-cut*60000),m=r.getHours()*60+r.getMinutes();return{today:key(l),min:m<cut?m+1440:m}}
  function natural(k,st){return (st||settings()).days[toDate(k).getDay()]==='off'?'off':'work'}
  function typeOf(k,st){st=st||settings();var x=(st.exc||[]).filter(function(e){return e.d===k})[0];return x?x.v:natural(k,st)}
  function setType(k,v){var st=settings();st.exc=(st.exc||[]).filter(function(e){return e.d!==k});if(v!==natural(k,st))st.exc.push({d:k,v:v,n:''});store(K.set,st)}
  function blocks(type,st){return ((st||settings()).sched[type]||[]).slice().sort(function(a,b){return a.s-b.s})}
  function gymBlock(st){return blocks('work',st).filter(function(b){return b.gym})[0]||null}
  function mealBlocks(type,st){return blocks(type,st).filter(function(b){return !b.gym&&!(b.locked&&b.rest)})}
  function studySlot(type,st){var b=blocks(type||'work',st).filter(function(x){return x.study})[0];if(!b)return null;var m=Math.min(b.studyMin||60,b.e-b.s);return{s:b.e-m,e:b.e,name:b.n,id:b.id}}
  function day(k){var d=load(K.day+k,{});['on','skip'].forEach(function(x){d[x]=arr(d[x])});['moved','timer','sel','ate','extra','sup'].forEach(function(x){if(!isObj(d[x]))d[x]={}});
    Object.keys(d.extra).forEach(function(m){d.extra[m]=arr(d.extra[m]).filter(Array.isArray)});Object.keys(d.timer).forEach(function(b){if(!isObj(d.timer[b]))delete d.timer[b]});if(d.prep!==undefined&&!isObj(d.prep))d.prep={};if(d.gw!==undefined&&!isObj(d.gw))delete d.gw;if(d.wake!==undefined&&!(typeof d.wake==='number'&&d.wake>=0&&d.wake<1440&&d.wake===Math.round(d.wake)))delete d.wake;if(isObj(d.gw)){if(!isObj(d.gw.sets))d.gw.sets={};if(!isObj(d.gw.test))d.gw.test={}}if(d.prepAll!==undefined)d.prepAll=arr(d.prepAll).filter(function(x){return typeof x==='string'});return d}
  // اليوم فيه تسجيل حقيقي؟ (علامة، أكل، مكمل، نوم، أو مؤقت)
  function hasData(d){var any=function(o){return Object.keys(o).some(function(i){return o[i]})};return d.on.length>0||any(d.ate)||any(d.sup)||typeof d.bed==='number'||typeof d.wake==='number'||Object.keys(d.timer).length>0||(isObj(d.prep)&&any(d.prep))||gwDone(d.gw)}
  function saveDay(k,d){if(d&&k===clock().today)try{d.plan=planOf(k,d)}catch(e){}store(K.day+k,d)}
  function snap(k){k=k||clock().today;try{if(k!==clock().today)return;var d=day(k);if(!hasData(d)&&!localStorage.getItem(K.day+k))return;saveDay(k,d)}catch(e){}}
  function dayKeys(){var out=[];try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(K.day)===0)out.push(k.slice(K.day.length))}}catch(e){}return out.sort()}

  // ---- وجبات ومكملات يوم معين
  function mealsOf(type,f){f=f||food();return f.meals.filter(function(m){return type==='off'?m.off:m.work}).map(function(m){return{m:m,t:type==='off'?m.to:m.t}}).sort(function(a,b){return a.t-b.t})}
  function supsOf(type,f,st){f=f||food();var ms=mealsOf(type,f),first=ms[0]?ms[0].t:480,g=gymBlock(st);
    return f.sups.filter(function(s){return s.days==='all'||type==='work'}).map(function(s){var t,w;
      if(s.when==='time'){t=s.t;w=''}
      else if(s.when.indexOf('meal:')===0){var x=ms.filter(function(q){return q.m.id===s.when.slice(5)})[0];if(x){t=x.t;w='مع '+x.m.n}else{t=first;w='مع أول وجبة'}}
      else if(type==='off'||!g){t=first;w='مع أول وجبة'}
      else if(s.when==='pre'){t=g.s-20;w='قبل الجيم'}else{t=g.e+5;w='بعد الجيم'}
      return{s:s,t:t,w:w}})}
  // مكتبة الأكل (foodlib.js): id بالشكل L.<مفتاح>.<رقم المقدار> أو L.<مفتاح>.g (الكمية بالـ100 جم)
  var LIBI=null;function libItem(k){if(!LIBI){LIBI={};var L=window.YLIB;if(L&&L.items)L.items.forEach(function(r){LIBI[r[0]]=r})}return LIBI[k]||null}
  function foodById(id,f){if(typeof id!=='string')return null;
    if(id.indexOf('L.')===0){var q=id.split('.'),r=libItem(q[1]);if(!r||q.length!==3)return null;var u=q[2]==='g'?['100 جم',100]:r[8][+q[2]];if(!u||!(q[2]==='g'||/^\d+$/.test(q[2])))return null;
      return{id:id,lib:q[1],n:r[1],u:u[0],g:u[1],gram:q[2]==='g',p:r[4]*u[1]/100,k:r[5]*u[1]/100,c:r[9]}}
    f=f||food();return f.foods.filter(function(x){return x.id===id})[0]||null}
  function frac(n){var w=Math.floor(n+1e-9),r=Math.round((n-w)*100)/100;return r===0?String(w):r===.5?(w?w:'')+'½':String(Math.round(n*100)/100)}
  function foodLabel(f,n){n=+n||0;if(f.gram)return f.n+' '+Math.round(n*100)+' جم';return f.n+(f.lib?' ('+f.u+')':'')+(n!==1?' \u2066×'+frac(n)+'\u2069':'')}
  function mealLabel(m,rec,f){var i=rec.sel[m.id]||0;
    return (m.opts[i]||m.opts[0]||[]).concat(rec.extra[m.id]||[]).filter(function(q){return foodById(q[0],f)}).map(function(q){return foodLabel(foodById(q[0],f),q[1])}).join(' + ')}
  function normLib(db){db.courses=db.courses.filter(function(c){return isObj(c)&&c.id});db.log=arr(db.log).filter(function(l){return isObj(l)&&typeof l.d==='string'});
    db.courses.forEach(function(c){c.days=arr(c.days);c.secs=arr(c.secs).filter(isObj);c.total=numv(c.total,0);c.done=numv(c.done,0);if(isObj(c.vid))Object.keys(c.vid).forEach(function(i){if(!isObj(c.vid[i]))delete c.vid[i]});if(c.words!==undefined)c.words=arr(c.words).filter(isObj)});db.log.forEach(function(l){l.ms=numv(l.ms,0);l.n=numv(l.n,0)});return db}
  function lib(){var db=load(K.lib,null);if(db&&Array.isArray(db.courses))return normLib(db);if(fresh())return{courses:[],log:[]};var T=clock().today,c=function(id,name,cat,col,days,lang){return{id:id,name:name,platform:'',teacher:'',link:'',cat:cat,path:'',color:COL[col],lang:!!lang,secs:[],total:0,hours:0,done:0,days:days,per:1,target:'',start:T,status:'active'}};
    db={courses:[c('acc','المحاسبة','محاسبة',0,[6,1,3]),c('eng','الإنجليزي','لغات',1,[0,2,4],true)],log:[]};try{localStorage.setItem(K.lib,JSON.stringify(db))}catch(e){}return db}
  function libToday(k,st){var db=lib();st=st||settings();
    var dw=toDate(k).getDay(),c=studySlot(typeOf(k,st),st)?(db.courses.filter(function(x){return x.status==='active'&&x.days.indexOf(dw)>-1})[0]||null):null,lg=db.log.filter(function(l){return l.d===k}),own=c?lg.filter(function(l){return l.id===c.id}):lg;
    return{c:c,done:own.length>0,ms:lg.reduce(function(a,l){return a+(numv(l.ms,0))},0),n:lg.reduce(function(a,l){return a+(numv(l.n,0))},0),cid:own[0]?own[0].id:(lg[0]?lg[0].id:(c?c.id:''))}}

  // علامة الحصة من شاشة اليوم بتتكتب في سجل الكورس نفسه (مصدر واحد). الشيل بيمسح سجل اليوم ده للكورس ده ويرجّع فيديوهاته
  function courseLog(k,cid){return lib().log.filter(function(l){return l.d===k&&l.id===cid})}
  function courseMark(k,cid,on){var db=lib(),c=db.courses.filter(function(x){return x.id===cid})[0];if(!c)return false;
    if(on){if(!db.log.some(function(l){return l.d===k&&l.id===cid}))db.log.push({d:k,ms:0,n:0,nums:[],id:cid,t:Date.now()})}
    else db.log.filter(function(l){return l.d===k&&l.id===cid}).forEach(function(l){if(Array.isArray(c.set)){arr(l.nums).forEach(function(x){var q=c.set.indexOf(x);if(q>-1)c.set.splice(q,1)});c.done=c.set.length}db.log.splice(db.log.indexOf(l),1)});
    store(K.lib,db);return true}

  // بنود اليوم لكل بلوك: مهام البلوك + الوجبات + المكملات. دي اللي شاشة اليوم بترسمها، واللي الرقم اليومي بيتحسب منها.
  var PB=['id','n','s','e','color','timer','gym','study','studyMin','rest','locked','pre'];
  function planOf(k,rec,st,f){var D=liveItems(k,st,f,rec);return{type:D.type,blocks:D.blocks.map(function(o){var b={};PB.forEach(function(x){if(o.b[x]!==undefined)b[x]=o.b[x]});
    return{b:b,items:o.items.map(function(x){var y={id:x.id,t:x.t,k:x.k,at:x.at};if(x.d)y.d=x.d;if(x.opt)y.opt=true;return y})}})}}
  function dayItems(k,st,f){st=st||settings();var rec=day(k),P=rec.plan;
    if(k<clock(st).today&&isObj(P)&&Array.isArray(P.blocks))return{type:P.type==='off'?'off':'work',blocks:P.blocks.filter(function(o){return isObj(o)&&isObj(o.b)}).map(function(o){var b=clone(o.b);b.tasks=[];return{b:b,items:arr(o.items)}}),rec:rec,lib:libToday(k,st),frozen:true};
    return liveItems(k,st,f,rec)}
  // ---- الصلاة: المكان، مواعيد يوم الخطة k (اللي بعد نص الليل لحد نهاية اليوم بتتحسب +1440)، وتشغيل عدّها في الرقم اليومي
  var PR=['fajr','dhuhr','asr','maghrib','isha'];
  function prayPlace(st){var P=(st||settings()).prayer||{},G=window.YPray?window.YPray.GOV:[],g=G.filter(function(x){return x[0]===P.gov})[0]||G[0]||['cairo','القاهرة',30.0444,31.2357];
    if(P.src==='gps'&&isFinite(+P.lat)&&isFinite(+P.lng)&&P.lat!==null&&P.lng!==null){var near=g,bd=1e9;G.forEach(function(x){var d=Math.pow(x[2]-P.lat,2)+Math.pow(x[3]-P.lng,2);if(d<bd){bd=d;near=x}});return{lat:+P.lat,lng:+P.lng,gps:true,name:near[1],fix:P.fix||''}}
    return{lat:g[2],lng:g[3],gps:false,name:g[1],id:g[0],wait:P.src==='gps'}}
  function prayTimes(k,st){st=st||settings();if(!window.YPray)return[];var pl=prayPlace(st),cut=st.dayEnd||0,out=[],fri=toDate(k).getDay()===5;
    var a=window.YPray.times(k,pl.lat,pl.lng),b=cut>0?window.YPray.times(addDays(k,1),pl.lat,pl.lng):null;
    PR.forEach(function(x){var m=a[x].min;if(m>=cut)out.push({p:x,n:x==='dhuhr'&&fri?'الجمعة':a[x].n,min:m})});
    var fri2=toDate(addDays(k,1)).getDay()===5;if(b)PR.forEach(function(x){var m=b[x].min;if(m<cut)out.push({p:x,n:x==='dhuhr'&&fri2?'الجمعة':b[x].n,min:m+1440,next:true})});
    return out.sort(function(q,r){return q.min-r.min})}
  // تشغيل/قفل علامة الصلاة: العلامات التانية بتتظبط بنفس النسبة عشان المجموع 100، ولو ما اتغيرتش من ساعتها بترجع زي ما كانت بالظبط
  function prayScore(st,on){var M=st.marks,pr=M.filter(function(m){return m.k==='pray'})[0];if(!pr||!!pr.on===!!on)return;pr.on=!!on;if(on){if(!(+pr.p>0)||+pr.p>=100)pr.p=10;pr.from=clock(st).today}
    var rest=M.filter(function(m){return m.on&&m.k!=='pray'}),want=100-(on?+pr.p:0),have=rest.reduce(function(a,m){return a+(+m.p||0)},0),snap=function(){return JSON.stringify(rest.map(function(m){return[m.k,+m.p||0]}))};
    if(!on&&pr.after&&pr.after===snap()&&pr.prev){var pv={};JSON.parse(pr.prev).forEach(function(x){pv[x[0]]=x[1]});rest.forEach(function(m){m.p=pv[m.k]});delete pr.prev;delete pr.after;return}
    delete pr.prev;delete pr.after;if(on)pr.prev=snap();if(!rest.length||!have){if(on)pr.after=snap();return}
    var r=rest.map(function(m){var v=(+m.p||0)*want/have;return{m:m,v:Math.floor(v),f:v-Math.floor(v)}}),left=want-r.reduce(function(a,x){return a+x.v},0);
    r.slice().sort(function(x,y){return y.f-x.f}).forEach(function(x){if(left>0){x.v++;left--}});
    // علامة كان ليها نقط ما تقعش لصفر: تاخد نقطة من أكبر واحدة
    r.forEach(function(x){if(!x.v&&(+x.m.p||0)>0){var big=r.reduce(function(a,y){return y.v>a.v?y:a});if(big.v>1){big.v--;x.v=1}}});r.forEach(function(x){x.m.p=x.v});if(on)pr.after=snap()}
  function liveItems(k,st,f,rec){st=st||settings();f=f||food();var type=typeOf(k,st),bl=blocks(type,st),lib=libToday(k,st);rec=rec||day(k);
    var out=bl.map(function(b){return{b:b,items:[]}});
    function slot(t){var i,best=0;for(i=0;i<bl.length;i++){if(t>=bl[i].s&&t<bl[i].e)return i;if(bl[i].s<=t)best=i}return best}
    if(bl.length){
      mealsOf(type,f).forEach(function(x){out[slot(x.t)].items.push({id:'meal:'+x.m.id,t:x.m.n,d:mealLabel(x.m,rec,f),k:'meal',at:x.t})});
      supsOf(type,f,st).forEach(function(x){out[slot(x.t)].items.push({id:'sup:'+x.s.id,t:x.s.n+' · '+x.s.dose,d:x.w,k:x.s.mark?'cre':'',at:x.t,opt:!x.s.mark})})}
    // الصلاة جوه البلوك اللي وقتها فيه، وإلا اللي قبله، واللي قبل أول بلوك في كارت لوحدها
    var pre=null;if(st.prayer&&st.prayer.on)prayTimes(k,st).forEach(function(x){var it={id:'pr:'+x.p+(x.next?':n':''),t:x.n,d:fmt(x.min),k:'pray',at:x.min};
      if(bl.length&&x.min>=bl[0].s)out[slot(x.min)].items.push(it);else{if(!pre)pre={b:{id:'pre',n:bl.length?'قبل أول بلوك':'الصلاة',s:x.min,e:bl.length?bl[0].s:x.min,tasks:[],pre:true},items:[]};pre.items.push(it)}});
    out.forEach(function(o){o.b.tasks.forEach(function(x){if(!x.t)return;
      if(x.m==='course'){if(!lib.c)return;o.items.push({id:'t:'+x.id,t:'حصة '+lib.c.name,k:'course',at:o.b.s+2000});return}
      o.items.push({id:'t:'+x.id,t:x.t,k:x.m||'',at:o.b.s+1000,opt:/PUBG|اختياري/.test(x.t)})});
      o.items.sort(function(a,b){return a.at-b.at})});
    if(pre)out.unshift(pre);
    return{type:type,blocks:out,rec:rec,lib:lib}}
  function isDone(rec,id,lib){if(id.indexOf('meal:')===0)return !!rec.ate[id.slice(5)];if(id.indexOf('sup:')===0)return !!rec.sup[id.slice(4)];return rec.on.indexOf(id)>-1}
  function setDone(rec,id,on){if(id.indexOf('meal:')===0)rec.ate[id.slice(5)]=on;else if(id.indexOf('sup:')===0)rec.sup[id.slice(4)]=on;
    else{var p=rec.on.indexOf(id);if(on&&p<0)rec.on.push(id);if(!on&&p>-1)rec.on.splice(p,1)}
    if(on){var s=rec.skip.indexOf(id);if(s>-1)rec.skip.splice(s,1)}}
  // ملخص يوم للوحة المتابعة
  function record(k,st,f){st=st||settings();f=f||food();var D=dayItems(k,st,f),rec=D.rec,all=[];D.blocks.forEach(function(o){o.items.forEach(function(x){all.push({x:x,b:o.b})})});
    var of=function(kind){return all.filter(function(a){return a.x.k===kind})},ok=function(a){return isDone(rec,a.x.id)||(a.x.k==='course'&&D.lib.done)};
    var allOk=function(kind){var l=of(kind);return l.length?l.every(ok):null};
    var cap=dayEndAt(k,st),mins=function(flag){var ms=0;D.blocks.forEach(function(o){var t=rec.timer[o.b.id];if(o.b[flag]&&t)ms+=(t.acc||0)+(t.start?Math.max(0,Math.min(Date.now(),cap)-t.start):0)});return Math.round(ms/60000)};
    var nx=blocks(typeOf(addDays(k,1),st),st)[0],nw=day(addDays(k,1)).wake,wake=typeof nw==='number'?nw:(nx?nx.s:390),last=D.blocks[D.blocks.length-1],bed=typeof rec.bed==='number'?rec.bed:(last?last.b.e:1440);
    var o={d:k,off:D.type==='off',meal:of('meal').map(ok),cre:allOk('cre')===true,prep:allOk('prep')===true,sleep:allOk('sleep')===true,noc:!of('course').length,nog:!of('gym').length,
      gym:allOk('gym')===true,course:allOk('course')===true,bed:bed,wake:wake,hasBed:typeof rec.bed==='number',hasWake:typeof nw==='number',has:hasData(rec)||D.lib.done,parts:{},na:{}};
    // نفس حساب شاشة اليوم: العلامة اللي مالهاش بنود في اليوم ده ما بتتحسبش
    (st.marks||[]).forEach(function(m){var l=of(m.k);if(m.k==='pray'&&m.from&&k<m.from)l=[];o.na[m.k]=!l.length;o.parts[m.k]=l.length?l.filter(ok).length/l.length:null});
    if(of('prep').length&&isObj(rec.prep)&&Object.keys(rec.prep).length){var ps=prepState(k,rec,st,f);if(ps.n){o.parts.prep=ps.c/ps.n;o.prep=ps.c===ps.n}}
    o.hrs=o.hasBed?Math.max(0,(wake+1440-bed)/60):null;if(!o.hasBed)o.bed=null;
    o.gmin=o.gym?(mins('gym')||0):0;o.smin=Math.round(D.lib.ms/60000)||(o.course?mins('study'):0)||0;o.vid=D.lib.n||0;o.cid=D.lib.cid||'';
    return o}
  // آخر لحظة في اليوم k (بعد نص الليل لحد نهاية اليوم)
  function dayEndAt(k,st){return toDate(addDays(k,1)).getTime()+((st||settings()).dayEnd||0)*60000}
  // ---- التنبيهات بالتاريخ: 14 يوم قدام من النهارده. نوع كل يوم من typeOf (بالأيام الاستثنائية)،
  // واللي اتعلّم عليه قبل ميعاده بيتلغى، و«اقفله اليوم ده» (notif.skip)، و«إيقاف مؤقت» (notif.pause).
  // كل بند: {d يوم الخطة، id ثابت للنوع، at وقت التنبيه، title، body، kind، st: on|past|done|pz|skip}
  var NDAYS=14;
  function notifPlan(now,st,f){st=st||settings();f=f||food();now=now||Date.now();var n=st.notif||{},T=n.types||{},db=lib(),T0=clock(st).today,days=[],list=[];
    var skip={};(Array.isArray(n.skip)?n.skip:[]).forEach(function(x){if(isObj(x))skip[x.d+'|'+x.id]=1});
    var pz=isObj(n.pause)&&n.pause.on&&n.pause.s&&n.pause.e?n.pause:null;
    function quiet(t){if(!n.q||!n.q.on)return false;var m=((t%1440)+1440)%1440,s=n.q.s,e=n.q.e;return s<=e?m>=s&&m<e:m>=s||m<e}
    for(var i=0;i<NDAYS;i++){var k=addDays(T0,i),type=typeOf(k,st),ex=(st.exc||[]).filter(function(e){return e.d===k})[0],bl=blocks(type,st),rec=day(k),R=null,lt=libToday(k,st),seen={},items=[],paused=!!(pz&&k>=pz.s&&k<=pz.e);
      if(hasData(rec))try{R=record(k,st,f)}catch(e){R=null}
      var add=function(id,t,title,body,kind,lead,done){var m=t-(lead===undefined?(n.lead||0):lead);if(kind!=='sleep'&&kind!=='pray'&&quiet(m))return;var u=m+'|'+title;if(seen[u])return;seen[u]=1;
        var d=toDate(k);d.setHours(0,m,0,0);var at=d.getTime(),x={d:k,id:id,at:at,title:title,body:body||'',kind:kind};
        x.st=at<=now?'past':done?'done':paused?'pz':skip[k+'|'+id]?'skip':'on';items.push(x)};
      if(n.all){
        if(T.meal)mealsOf(type,f).forEach(function(x){add('meal:'+x.m.id,x.t,x.m.n,mealLabel(x.m,rec,f),'meal',undefined,!!rec.ate[x.m.id])});
        if(T.cre)supsOf(type,f,st).filter(function(x){return x.s.nt}).forEach(function(x){add('cre:'+x.s.id,x.t,x.s.n+' · '+x.s.dose,x.w,'cre',undefined,!!rec.sup[x.s.id])});
        if(T.gym)bl.filter(function(b){return b.gym}).forEach(function(b){add('gym:'+b.id,b.s,'ميعاد '+b.n,'يلا انزل','gym',undefined,R&&R.gym)});
        var w=st.timer&&st.timer.warn;
        if(w>0)bl.filter(function(b){return b.timer&&b.e-b.s>w}).forEach(function(b){if(b.gym?!T.gym:b.study&&(!T.course||!lt.c))return;
          add('warn:'+b.id,b.e-w,'باقي '+plural(w,'دقيقة','دقيقتين','دقايق','دقيقة')+' في '+b.n,b.study?'خلّص الحصة في ميعادها عشان اللي بعدها':'اخرج في ميعادك عشان اللي بعده','warn',0,b.gym?R&&R.gym:b.study?R&&R.course:false)});
        if(T.course&&lt.c){var sl=studySlot(type,st);if(sl)add('course',sl.s,'حصة '+lt.c.name,fmt(sl.s)+' – '+fmt(sl.e),'course',undefined,R&&R.course)}
        if(T.prep){var pb=bl.filter(function(x){return x.tasks.some(function(t){return t.m==='prep'})})[0];if(pb)add('prep',pb.s,'جهّز بكرة','الأكل، الهدوم، وشنطة الجيم','prep',undefined,R&&R.prep)}
        if(T.sleep){var sb=bl.filter(function(x){return x.tasks.some(function(t){return t.m==='sleep'})})[0];if(sb)add('sleep',sb.e-15,'ميعاد النوم','اقفل كل حاجة ونام','sleep',0,R&&R.sleep)}
        if(T.weight&&type==='off'&&bl[0])add('weight',bl[0].s,'الوزن قبل الفطار','سجّله في شاشة المتابعة','weight',0);
        var PY=st.prayer||{};if(PY.on&&isObj(PY.nt))prayTimes(k,st).forEach(function(x){if(PY.nt[x.p]){var sx=x.next?':n':'';add('pray:'+x.p+sx,x.min,'صلاة '+x.n,'حان وقت صلاة '+x.n+' · '+fmt(x.min),'pray',0,isDone(rec,'pr:'+x.p+sx))}});
        var br=st.brief||{};
        if(br.am&&br.am.on)add('brief:am',br.am.t,'ملخص الصبح','افتح يومي وشوف خطة النهارده','brief',0);
        if(br.pm&&br.pm.on)add('brief:pm',br.pm.t,'ملخص اليوم','علّم على اللي خلصته قبل ما تنام','brief',0);
        if(toDate(k).getDay()===5&&br.fri&&br.fri.on)add('brief:fri',br.fri.t,'تقرير الأسبوع','افتح المتابعة وشوف تقرير المدرب','brief',0)}
      items.sort(function(a,b){return a.at-b.at});
      days.push({d:k,type:type,exc:!!ex,note:ex&&ex.n||'',nat:natural(k,st),paused:paused,items:items});
      items.forEach(function(x){if(x.st==='on')list.push(x)})}
    var last=days[days.length-1].d,end=toDate(last);end.setHours(21,0,0,0);
    var tail=list.length&&end.getTime()>now?{d:last,id:'end',at:end.getTime(),title:'افتح يومي عشان التنبيهات تكمل',body:'التنبيهات متجدولة لحد النهارده بس، وبتتجدد لما تفتح التطبيق.',kind:'end',st:'on'}:null;
    return{days:days,list:list,tail:tail,until:last}}
  // مؤقت اتنسي شغال في يوم فات: بيتقفل عند نهاية بلوكه (أو نهاية اليوم لو بدأ بعد البلوك)
  function closeStale(now){now=now||Date.now();var st=settings(),T=clock(st).today,n=0;
    dayKeys().filter(function(k){return k<T}).slice(-7).forEach(function(k){var d=day(k),ch=false;
      Object.keys(d.timer).forEach(function(id){var t=d.timer[id];if(!t.start)return;
        var b=dayItems(k,st).blocks.filter(function(o){return o.b.id===id})[0],end=dayEndAt(k,st),be=b?toDate(k).getTime()+b.b.e*60000:end;
        var cap=Math.min(now,t.start<be?be:end);t.acc=(t.acc||0)+Math.max(0,cap-t.start);t.start=0;ch=true;n++});
      if(ch)store(K.day+k,d)});return n}
  function weights(){var d=load(K.dash,null),w=d&&Array.isArray(d.w)?d.w.filter(function(x){return isObj(x)&&typeof x.d==='string'&&isFinite(+x.v)&&+x.v>0}).map(function(x){return{d:x.d,v:+x.v}}):[];return w.length||fresh()?w:[{d:'2026-11-21',v:68},{d:'2026-12-11',v:72}]}
  function weight(){var w=weights();return w.length?w[w.length-1].v:0}

  // ---- النسخ الاحتياطي: كل مفاتيح يومي
  // النوم: 7 ساعات حد أدنى (Watson 2015)، الإعداد بيزوّد بس. القيمة المتخزنة ما بتتغيرش، بتتقري بالحد الأدنى
  var SLEEPMIN=420;function sleepMin(st){st=st||settings();return Math.max(SLEEPMIN,+(st.policy&&st.policy.sleep)||0)}
  // زيادة الوزن العلمية: 0.25% إلى 0.5% من وزن الجسم في الأسبوع (Iraki 2019)
  var GAIN=[.25,.5];function gainBand(w){w=+w||0;return{p:GAIN.slice(),kg:[w*GAIN[0]/100,w*GAIN[1]/100]}}
  // أسابيع الوصول لهدف بمعدل نسبة ثابتة من الوزن (الزيادة بتكبر مع الوزن)
  function weeksTo(w,goal,pct){w=+w;goal=+goal;if(!(w>0)||!(goal>w)||!(pct>0))return 0;return Math.log(goal/w)/Math.log(1+pct/100)}
  // تجهيز بكرة: علب الوجبات اللي ميعادها وقت الشغل، شنطة الجيم، والحاجات الثابتة من الإعدادات
  function prepItems(k,st,f){st=st||settings();f=f||food();var nx=addDays(k,1),t=typeOf(nx,st),bl=blocks(t,st),out=[],fn=function(id){var x=f.foods.filter(function(q){return q.id===id})[0];return x?x.n:''};
    var away=bl.filter(function(b){return b.locked});
    if(away.length){var a0=Math.min.apply(null,away.map(function(b){return b.s})),a1=Math.max.apply(null,away.map(function(b){return b.e})),nr=day(nx);
      mealsOf(t,f).forEach(function(x){if(x.t>=a0&&x.t<a1){var op=x.m.opts[nr.sel[x.m.id]||0]||x.m.opts[0]||[];out.push({id:'auto:box:'+x.m.id,t:'علبة '+x.m.n,d:op.map(function(q){return fn(q[0])}).filter(Boolean).join(' + '),auto:1})}})}
    var g=bl.filter(function(b){return b.gym})[0];if(g)out.push({id:'auto:gym',t:'شنطة الجيم',d:'هدوم وفوطة ومية · التمرين '+fmt(g.s),auto:1});
    (st.prepList||[]).forEach(function(q){out.push({id:'fix:'+q.id,t:q.t,fid:q.id})});
    return{k:nx,type:t,items:out}}
  // الأيام اللي فاتت بتتحسب على القايمة اللي اتعلم عليها وقتها
  function prepState(k,rec,st,f){rec=rec||day(k);var r=isObj(rec.prep)?rec.prep:{},P=null,ids;
    if(k<clock(st).today&&rec.prepAll&&rec.prepAll.length)ids=rec.prepAll;else{P=prepItems(k,st,f);ids=P.items.map(function(q){return q.id})}
    return{P:P,n:ids.length,c:ids.filter(function(i){return r[i]}).length,ids:ids}}
  // ---- أنظمة التمرين: التمارين (الصور في ex/) والأنظمة الجاهزة
  // الصور والطريقة من Free Exercise DB (ملكية عامة)، والأسماء والشرح بالعامية
  var EXDB={"bench":{"n":"بنش بريس بالبار","en":"Barbell Bench Press","m":"chest","m2":["triceps","shoulders"],"eq":"بار وبنش","c":true,"how":["نام على البنش ورجليك ثابتة في الأرض، ومسك البار أعرض من كتافك شوية.","نزّل البار ببطء لحد ما يلمس نص صدرك، والكوعين بزاوية حوالي 45 درجة من جسمك.","ادفع البار لفوق لحد ما دراعك يتفرد من غير ما تقفل الكوع جامد."],"tip":"خلّي لوحي الكتف مضمومين لورا طول التمرين، وما ترفعش وسطك من على البنش."},"incline":{"n":"بنش عالي بالدمبل","en":"Incline Dumbbell Press","m":"chest","m2":["shoulders","triceps"],"eq":"دمبل وبنش مايل","c":true,"how":["ظبط البنش على زاوية 30 لـ 45 درجة، واقعد ودمبل في كل إيد على فخادك.","نام ورفع الدمبلز لمستوى صدرك العالي، وكفك لقدام.","ادفع لفوق لحد ما الدمبلز يقربوا من بعض، ونزّل ببطء."]},"flyes":{"n":"فتح دمبل","en":"Dumbbell Flyes","m":"chest","m2":["shoulders"],"eq":"دمبل وبنش","c":false,"how":["نام على البنش والدمبلز فوق صدرك، وكفوفك في وش بعض.","افتح دراعاتك للجنب ببطء وكوعك مثني شوية، لحد ما تحس بشد في صدرك.","رجّع الدمبلز لفوق في نفس القوس كأنك بتحضن شجرة."],"tip":"ما تنزلش أوطى من مستوى كتفك."},"pullups":{"n":"عقلة","en":"Pull-ups","m":"back","m2":["biceps"],"eq":"بار عقلة","c":true,"how":["امسك البار أعرض من كتافك وكفك لقدام، واتعلق ودراعاتك مفرودة.","اسحب نفسك لفوق لحد ما دقنك تعدّي البار، وركّز تسحب بكوعك لتحت.","نزّل ببطء لحد ما دراعاتك تتفرد."],"tip":"لو لسه مش قادر، استخدم السحب العالي أو أستك مساعد."},"pulldown":{"n":"سحب عالي واسع","en":"Wide-Grip Lat Pulldown","m":"back","m2":["biceps"],"eq":"جهاز سحب عالي","c":true,"how":["اقعد وثبّت فخادك تحت المسند، وامسك البار واسع.","اسحب البار لأعلى صدرك وصدرك لقدام شوية.","رجّع البار لفوق ببطء لحد ما دراعاتك تتفرد."],"tip":"ما ترجعش بضهرك لورا كتير عشان تسحب."},"row":{"n":"تجديف بالبار","en":"Bent-Over Barbell Row","m":"back","m2":["biceps","hams"],"eq":"بار","c":true,"how":["امسك البار وانحني لقدام من الوسط وضهرك مفرود، وركبك مثنية شوية.","اسحب البار لبطنك وكوعك قريب من جسمك.","نزّل البار ببطء لحد ما دراعاتك تتفرد."],"tip":"ضهرك يفضل مفرود طول التمرين، ما تقوّسوش."},"crow":{"n":"سحب أرضي بالكابل","en":"Seated Cable Row","m":"back","m2":["biceps"],"eq":"جهاز كابل","c":true,"how":["اقعد ورجليك على المسند وركبك مثنية شوية، وامسك المقبض.","اسحب المقبض لبطنك وضم لوحي كتفك لورا.","رجّع ببطء من غير ما تميل لقدام كتير."]},"ohp":{"n":"ضغط كتف بالبار واقف","en":"Standing Military Press","m":"shoulders","m2":["triceps"],"eq":"بار","c":true,"how":["امسك البار على مستوى كتفك وإيديك أعرض من كتافك شوية.","ادفع البار لفوق راسك لحد ما دراعاتك تتفرد.","نزّل البار ببطء لمستوى كتفك."],"tip":"شد بطنك ومقعدتك عشان ضهرك ما يتقوّسش."},"dbpress":{"n":"ضغط كتف بالدمبل","en":"Dumbbell Shoulder Press","m":"shoulders","m2":["triceps"],"eq":"دمبل","c":true,"how":["اقعد وضهرك مسنود، ودمبل في كل إيد على مستوى كتفك.","ادفع الدمبلز لفوق لحد ما يقربوا من بعض.","نزّل ببطء لمستوى كتفك."]},"lateral":{"n":"رفرفة جانبي","en":"Side Lateral Raise","m":"shoulders","m2":[],"eq":"دمبل","c":false,"how":["اقف ودمبل في كل إيد جنبك، وكوعك مثني شوية.","ارفع دراعاتك للجنب لحد مستوى كتفك.","نزّل ببطء."],"tip":"استخدم وزن خفيف وما تهزّش جسمك عشان ترفع."},"rfly":{"n":"رفرفة خلفي","en":"Reverse Flyes","m":"shoulders","m2":["back"],"eq":"دمبل","c":false,"how":["انحني لقدام وضهرك مفرود، والدمبلز تحت صدرك.","افتح دراعاتك للجنب لحد مستوى كتفك.","نزّل ببطء."]},"curl":{"n":"باي بالبار","en":"Barbell Curl","m":"biceps","m2":[],"eq":"بار","c":false,"how":["اقف وامسك البار بعرض كتافك وكفك لقدام.","اثني كوعك وارفع البار لكتفك، وكوعك ثابت جنب جسمك.","نزّل ببطء لحد ما دراعاتك تتفرد."],"tip":"ما تمرجحش جسمك عشان ترفع."},"hammer":{"n":"باي هامر","en":"Hammer Curls","m":"biceps","m2":[],"eq":"دمبل","c":false,"how":["اقف ودمبل في كل إيد، وكفوفك في وش بعض.","ارفع الدمبل لكتفك وكوعك ثابت.","نزّل ببطء."]},"pushdown":{"n":"تراي بالكابل","en":"Triceps Pushdown","m":"triceps","m2":[],"eq":"جهاز كابل","c":false,"how":["اقف قدام الكابل وامسك البار وكوعك جنب جسمك.","ادفع البار لتحت لحد ما دراعاتك تتفرد.","رجّع ببطء لحد مستوى صدرك، وكوعك ما يتحركش."]},"skull":{"n":"تراي بالبار نايم","en":"Lying Triceps Press (Skull Crusher)","m":"triceps","m2":[],"eq":"بار وبنش","c":false,"how":["نام على البنش والبار فوق صدرك ودراعاتك مفرودة.","اثني كوعك ونزّل البار ناحية جبهتك ببطء.","افرد دراعاتك تاني لفوق."],"tip":"كوعك يفضل ثابت ومش مفتوح للجنب."},"squat":{"n":"سكوات بالبار","en":"Barbell Squat","m":"quads","m2":["hams","calves"],"eq":"بار وستاند","c":true,"how":["حط البار على أعلى ضهرك، ورجليك بعرض كتافك.","انزل كأنك هتقعد على كرسي لحد ما فخادك تبقى موازية للأرض.","اطلع بالدفع من كعبك لحد ما تقف."],"tip":"ركبك تمشي في نفس اتجاه صوابع رجلك، وضهرك مفرود."},"rdl":{"n":"رومانيان ديدلفت","en":"Romanian Deadlift","m":"hams","m2":["back"],"eq":"بار","c":true,"how":["اقف والبار قدام فخادك، وركبك مثنية شوية.","ارجع بوسطك لورا ونزّل البار قريب من رجلك لحد نص السمانة.","اطلع بشد مقعدتك ووسطك لقدام."],"tip":"ضهرك مفرود طول الوقت، والبار قريب من رجلك."},"legpress":{"n":"ليج بريس","en":"Leg Press","m":"quads","m2":["hams"],"eq":"جهاز ليج بريس","c":true,"how":["اقعد في الجهاز ورجليك على اللوح بعرض كتافك.","نزّل اللوح ببطء لحد ما ركبك تبقى قريب من زاوية 90.","ادفع لفوق من غير ما تقفل ركبك."]},"legcurl":{"n":"رجل خلفي نايم","en":"Lying Leg Curls","m":"hams","m2":[],"eq":"جهاز","c":false,"how":["نام على بطنك والمسند ورا كعبك.","اثني ركبك وارفع المسند ناحية مقعدتك.","نزّل ببطء."]},"legext":{"n":"رجل أمامي","en":"Leg Extensions","m":"quads","m2":[],"eq":"جهاز","c":false,"how":["اقعد والمسند قدام رجلك من تحت.","افرد رجلك لفوق لحد ما تتفرد.","نزّل ببطء."]},"calf":{"n":"سمانة واقف","en":"Standing Calf Raises","m":"calves","m2":[],"eq":"جهاز أو دمبل","c":false,"how":["اقف على طرف رجلك وكعبك بره السلمة.","نزّل كعبك لتحت لآخره.","اطلع على صوابعك لآخره واثبت ثانية."]},"crunch":{"n":"بطن كرانش","en":"Crunches","m":"abs","m2":[],"eq":"من غير أدوات","c":false,"how":["نام على ضهرك وركبك مثنية، وإيديك جنب راسك.","ارفع كتفك من الأرض بشد بطنك.","نزّل ببطء."],"tip":"ما تشدّش راسك بإيدك."}};
  var MUS={chest:'صدر',back:'ضهر',shoulders:'كتف',biceps:'باي',triceps:'تراي',quads:'رجل أمامي',hams:'رجل خلفي',calves:'سمانة',abs:'بطن'},MUO=['chest','back','shoulders','biceps','triceps','quads','hams','calves','abs'];
  function exImg(id,i){return 'ex/'+id+'-'+(i||0)+'.jpg'}
  function TE(id,s,r,rest){return{id:id,s:s,r:r,rest:rest}}
  function TD(n,ex){return{n:n,ex:ex}}
  var TRPRE=[
    {id:'arnold',n:'Arnold Split',d:'صدر وضهر، كتف ودراع، رجل. الدورة بتتكرر مرتين في الأسبوع.',days:[
      TD('صدر وضهر',[TE('bench',4,'8-12',120),TE('incline',3,'8-12',90),TE('flyes',3,'10-15',60),TE('pullups',4,'6-10',120),TE('row',4,'8-12',120),TE('crow',3,'10-12',90)]),
      TD('كتف ودراع',[TE('ohp',4,'6-10',120),TE('lateral',4,'12-15',60),TE('rfly',3,'12-15',60),TE('curl',3,'8-12',60),TE('skull',3,'8-12',60),TE('hammer',3,'10-12',60),TE('pushdown',3,'10-12',60)]),
      TD('رجل',[TE('squat',4,'6-10',150),TE('rdl',3,'8-10',120),TE('legpress',3,'10-12',90),TE('legcurl',3,'10-12',60),TE('legext',3,'12-15',60),TE('calf',4,'12-15',60),TE('crunch',3,'15-20',45)])],week:[0,1,2,0,1,2]},
    {id:'ppl',n:'Push / Pull / Legs',d:'دفع (صدر وكتف وتراي)، سحب (ضهر وباي)، رجل. مرتين في الأسبوع.',days:[
      TD('دفع',[TE('bench',4,'6-10',120),TE('incline',3,'8-12',90),TE('ohp',3,'8-10',120),TE('lateral',4,'12-15',60),TE('pushdown',3,'10-12',60),TE('skull',3,'10-12',60)]),
      TD('سحب',[TE('pullups',4,'6-10',120),TE('row',4,'8-10',120),TE('crow',3,'10-12',90),TE('rfly',3,'12-15',60),TE('curl',3,'8-12',60),TE('hammer',3,'10-12',60)]),
      TD('رجل',[TE('squat',4,'6-10',150),TE('rdl',3,'8-10',120),TE('legpress',3,'10-12',90),TE('legcurl',3,'10-12',60),TE('legext',3,'12-15',60),TE('calf',4,'12-15',60),TE('crunch',3,'15-20',45)])],week:[0,1,2,0,1,2]},
    {id:'ul',n:'Upper / Lower',d:'يوم للجزء العلوي ويوم للسفلي، 4 أيام.',days:[
      TD('علوي 1',[TE('bench',4,'6-10',120),TE('row',4,'6-10',120),TE('ohp',3,'8-10',120),TE('pulldown',3,'10-12',90),TE('curl',3,'10-12',60),TE('pushdown',3,'10-12',60)]),
      TD('سفلي 1',[TE('squat',4,'6-10',150),TE('rdl',3,'8-10',120),TE('legext',3,'12-15',60),TE('calf',4,'12-15',60),TE('crunch',3,'15-20',45)]),
      TD('علوي 2',[TE('incline',4,'8-12',90),TE('crow',4,'8-12',90),TE('dbpress',3,'8-12',90),TE('pullups',3,'6-10',120),TE('hammer',3,'10-12',60),TE('skull',3,'10-12',60)]),
      TD('سفلي 2',[TE('legpress',4,'10-12',90),TE('legcurl',3,'10-12',60),TE('rdl',3,'8-10',120),TE('calf',4,'12-15',60),TE('crunch',3,'15-20',45)])],week:[0,1,2,3]},
    {id:'full',n:'Full Body',d:'الجسم كله في كل تمرين، 3 أيام. مناسب للمبتدئ أو الوقت القليل.',days:[
      TD('جسم كامل أ',[TE('squat',3,'8-10',150),TE('bench',3,'8-10',120),TE('row',3,'8-10',120),TE('ohp',2,'8-12',90),TE('curl',2,'10-12',60)]),
      TD('جسم كامل ب',[TE('rdl',3,'8-10',120),TE('incline',3,'8-12',90),TE('pulldown',3,'10-12',90),TE('lateral',3,'12-15',60),TE('pushdown',2,'10-12',60),TE('calf',3,'12-15',60)])],week:[0,1,0]},
    {id:'bro',n:'Bro Split',d:'عضلة واحدة كل يوم، 5 أيام. كل عضلة بتتمرن مرة واحدة في الأسبوع.',days:[
      TD('صدر',[TE('bench',4,'8-12',120),TE('incline',4,'8-12',90),TE('flyes',3,'10-15',60)]),TD('ضهر',[TE('pullups',4,'6-10',120),TE('row',4,'8-12',120),TE('crow',3,'10-12',90)]),
      TD('كتف',[TE('ohp',4,'8-10',120),TE('lateral',4,'12-15',60),TE('rfly',3,'12-15',60)]),TD('دراع',[TE('curl',4,'8-12',60),TE('hammer',3,'10-12',60),TE('skull',3,'8-12',60),TE('pushdown',3,'10-12',60)]),
      TD('رجل',[TE('squat',4,'6-10',150),TE('legpress',3,'10-12',90),TE('legcurl',3,'10-12',60),TE('legext',3,'12-15',60),TE('calf',4,'12-15',60)])],week:[0,1,2,3,4]},
    {id:'phul',n:'PHUL',d:'علوي وسفلي: يومين قوة (عدات قليلة) ويومين تضخيم، 4 أيام.',days:[
      TD('علوي قوة',[TE('bench',4,'3-5',180),TE('row',4,'3-5',180),TE('ohp',3,'5-8',150),TE('pulldown',3,'6-10',90),TE('curl',2,'6-10',60),TE('skull',2,'6-10',60)]),
      TD('سفلي قوة',[TE('squat',4,'3-5',180),TE('rdl',3,'5-8',150),TE('legpress',3,'10-15',90),TE('legcurl',3,'6-10',60),TE('calf',4,'6-10',60)]),
      TD('علوي تضخيم',[TE('incline',4,'8-12',90),TE('flyes',3,'8-12',60),TE('crow',4,'8-12',90),TE('lateral',4,'10-12',60),TE('hammer',3,'8-12',60),TE('pushdown',3,'8-12',60)]),
      TD('سفلي تضخيم',[TE('legpress',4,'8-12',90),TE('legext',3,'10-15',60),TE('legcurl',3,'10-15',60),TE('rdl',3,'8-12',120),TE('calf',4,'8-12',60)])],week:[0,1,2,3]}];
  function validSys(s){return isObj(s)&&typeof s.id==='string'&&typeof s.n==='string'&&Array.isArray(s.days)&&s.days.length>0&&Array.isArray(s.week)&&s.week.length>0}
  function cleanSys(s){s.days=s.days.filter(isObj).map(function(d){return{n:typeof d.n==='string'&&d.n.trim()?d.n:'يوم',ex:arr(d.ex).filter(function(e){return isObj(e)&&EXDB[e.id]}).map(function(e){return{id:e.id,s:Math.min(10,Math.max(1,Math.round(numv(e.s,3)))),r:/^\d{1,2}(-\d{1,2})?$/.test(String(e.r))?String(e.r):'8-12',rest:Math.min(600,Math.max(15,Math.round(numv(e.rest,90))))}})}});
    if(!s.days.length)s.days=[{n:'يوم 1',ex:[]}];s.week=arr(s.week).map(Number).filter(function(i){return i>=0&&i<s.days.length&&i===Math.round(i)}).slice(0,7);if(!s.week.length)s.week=[0];s.d=typeof s.d==='string'?s.d:'';return s}
  function normTrain(st,D){var T=st.train,ch=false;if(!isObj(T)){st.train=clone(D.train);return true}
    var m=arr(T.mine).filter(validSys);if(m.length!==arr(T.mine).length||!Array.isArray(T.mine))ch=true;var j0=JSON.stringify(m);m.forEach(cleanSys);if(JSON.stringify(m)!==j0)ch=true;T.mine=m;
    var t=arr(T.test).filter(function(id){return EXDB[id]}).slice(0,2);if(JSON.stringify(t)!==JSON.stringify(T.test)){T.test=t;ch=true}
    if([0,6,8].indexOf(T.deload)<0){T.deload=6;ch=true}if(typeof T.since!=='string'){T.since='';ch=true}
    if(!trainSys(T.active,st)){T.active='arnold';ch=true}return ch}
  function trainSys(id,st){st=st||settings();return TRPRE.filter(function(s){return s.id===id})[0]||arr(st.train&&st.train.mine).filter(function(s){return s.id===id})[0]||null}
  function gwDone(g){return isObj(g)&&isObj(g.sets)&&Object.keys(g.sets).some(function(k){return arr(g.sets[k]).some(Boolean)})}
  // تمرين اليوم k: الدورة بتمشي بالترتيب على أيام الجيم اللي اتعمل فيها تمرين، فاليوم اللي بيفوت ما بيضيعش
  function trainDay(k,st){st=st||settings();var T=st.train,s=trainSys(T.active,st),rec=day(k),pos=0;
    if(isObj(rec.gw)&&rec.gw.sys===s.id&&typeof rec.gw.pos==='number'&&rec.gw.pos<s.week.length)pos=rec.gw.pos;
    else{var ks=dayKeys().filter(function(x){return x<k}).reverse();for(var i=0;i<ks.length&&i<120;i++){var g=day(ks[i]).gw;if(isObj(g)&&g.sys===s.id&&gwDone(g)&&typeof g.pos==='number'){pos=(g.pos+1)%s.week.length;break}}}
    var since=T.since||st.me.start||k,wk=Math.floor((toDate(k)-toDate(since))/(7*864e5)),dl=T.deload>0&&wk>0&&(wk+1)%T.deload===0;
    return{sys:s,pos:pos,day:s.days[s.week[pos]],deload:dl}}
  // آخر قياس لتمرين قبل اليوم k
  function lastTest(id,k){var ks=dayKeys().filter(function(x){return x<k}).reverse();for(var i=0;i<ks.length&&i<400;i++){var g=day(ks[i]).gw;if(isObj(g)&&isObj(g.test)&&isObj(g.test[id])&&g.test[id].w>0)return{d:ks[i],w:+g.test[id].w,r:+g.test[id].r}}return null}
  function e1rm(w,r){return w*(1+r/30)}
  function trainVol(s){var v={},f={};MUO.forEach(function(m){v[m]=0;f[m]=0});s.week.forEach(function(di){var d=s.days[di];if(!d)return;var seen={};d.ex.forEach(function(e){var x=EXDB[e.id];if(!x)return;v[x.m]+=+e.s||0;seen[x.m]=1});Object.keys(seen).forEach(function(m){f[m]++})});return{v:v,f:f}}
  // سجل أخطاء JS: آخر 20 على التليفون بس (برّه النسخة الاحتياطية). بيتحفظ نوع الخطأ والملف والسطر، وأول 120 حرف من رسالته
  var ELK='yawmi-errlog';
  function errlog(){try{var l=JSON.parse(localStorage.getItem(ELK)||'[]');return Array.isArray(l)?l.filter(isObj):[]}catch(e){return[]}}
  function logErr(name,msg,src){try{var l=errlog();l.push({at:Date.now(),name:String(name||'Error').slice(0,40),msg:String(msg||'').slice(0,120),src:String(src||'').replace(/^.*\//,'').slice(0,60),page:String(location.pathname||'').replace(/^.*\//,'')});
    localStorage.setItem(ELK,JSON.stringify(l.slice(-20)))}catch(e){}}
  try{window.addEventListener('error',function(ev){var e=ev&&ev.error;if(!ev||(!ev.message&&!e))return;logErr(e&&e.name||'Error',ev.message||(e&&e.message),(ev.filename||'')+(ev.lineno?':'+ev.lineno:''))});
    window.addEventListener('unhandledrejection',function(ev){var r=ev&&ev.reason;logErr(r&&r.name?r.name:'Promise',r&&r.message?r.message:String(r),'')})}catch(e){}
  // برّه النسخة الاحتياطية: مفتاح المساعد، المحادثة، الروتينات، وأسامي الشاشة المستخبية، وسجل الأخطاء
  var NOEXP=['yawmi-auth','yawmi-owner','yawmi-onb','yawmi-guide','yawmi-authcfg','yawmi-ai-key','yawmi-ai-kenc','yawmi-ai-local','yawmi-ai-chat','yawmi-ai-chats','yawmi-ai-routines','yawmi-ai-masks','yawmi-ai-gthink','yawmi-errlog'];
  function exportAll(){var data={};try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('yawmi')===0&&k!=='yawmi-bk'&&NOEXP.indexOf(k)<0)data[k]=localStorage.getItem(k)}}catch(e){}return{yawmiBackup:1,at:new Date().toISOString(),data:data}}
  function validBackup(o){return !!(o&&o.yawmiBackup===1&&o.data&&typeof o.data==='object'&&typeof o.data[K.set]==='string')}
  var KEEP=['yawmi-auth','yawmi-owner','yawmi-onb','yawmi-authcfg'];
  function wipe(keepKey){var ks=[];try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('yawmi')===0&&KEEP.indexOf(k)<0&&!(keepKey&&(k==='yawmi-ai-key'||k==='yawmi-ai-kenc')))ks.push(k)}ks.forEach(function(k){localStorage.removeItem(k)})}catch(e){}if(!keepKey)onb('new');changed('all')}
  function importAll(o){if(!validBackup(o))return false;wipe(true);try{Object.keys(o.data).forEach(function(k){if(k.indexOf('yawmi')===0&&NOEXP.indexOf(k)<0)localStorage.setItem(k,o.data[k])})}catch(e){return false}if(onb()==='new')onb('done');
    // التحكم في الشاشة والصلاحيات الحساسة ما بيرجعوش من ملف: بيتفتحوا من الإعدادات بس (بتأكيد ورقم سري)
    try{var st=JSON.parse(localStorage.getItem(K.set)||'null');if(st&&st.ai&&st.ai.ctl&&typeof st.ai.ctl==='object'){st.ai.ctl.on=false;st.ai.ctl.sens={bank:false,pass:false,otp:false,sms:false,sec:false};localStorage.setItem(K.set,JSON.stringify(st))}}catch(e){}changed('all');return true}

  // ---- الشكل: كل شاشة بتنادي ده أول ما تفتح
  function applyLook(){var st=settings(),p=document.getElementById('phone');if(p){p.dataset.look=st.look||'1';p.dataset.font=st.font||'m'}return st}

  // نافذة تأكيد عامة (قاعدة: أي حذف لازم تأكيد)
  function confirmBox(title,text,yes,label,no){var o=document.createElement('div'),last=document.activeElement;o.className='ov';
    o.innerHTML='<div class="dlg" role="alertdialog" aria-modal="true"><h2></h2><p></p><div class="acts"><button type="button" class="btn del"></button><button type="button" class="btn">إلغاء</button></div></div>';
    o.querySelector('h2').textContent=title;o.querySelector('p').textContent=text;var bs=o.querySelectorAll('button');bs[0].textContent=label||'حذف';if(no)bs[1].textContent=no;bs[0].id='dlg-yes';bs[1].id='dlg-no';
    function close(run){document.removeEventListener('keydown',esc);o.remove();if(run)yes();else if(last&&document.contains(last))last.focus()}
    function esc(e){if(e.key==='Escape')close(false)}
    o.addEventListener('click',function(e){if(e.target===bs[0])close(true);else if(e.target===bs[1]||e.target===o)close(false)});
    document.addEventListener('keydown',esc);(document.getElementById('phone')||document.body).appendChild(o);bs[1].focus()}

  // خانات التاريخ: نص بالأرقام (يوم/شهر/سنة) فوق الخانة الأصلية، عشان الصيغة تبقى ثابتة على أي تليفون
  function dateText(inp){var w=inp.parentNode&&inp.parentNode.querySelector('.dtext');if(!w)return;w.firstChild.textContent=inp.value?dmy(inp.value):'يوم/شهر/سنة';w.classList.toggle('is-empty',!inp.value)}
  function enhanceDates(root){[].forEach.call((root||document).querySelectorAll('input[type=date]:not([data-df])'),function(inp){inp.dataset.df='1';
    var wrap=document.createElement('span'),tx=document.createElement('span');wrap.className='dfield';tx.className='field dtext';tx.setAttribute('aria-hidden','true');tx.innerHTML='<span dir="ltr"></span><i>▾</i>';
    inp.parentNode.insertBefore(wrap,inp);wrap.appendChild(tx);wrap.appendChild(inp);inp.classList.add('dnative');dateText(inp);
    inp.addEventListener('change',function(){dateText(inp)});inp.addEventListener('input',function(){dateText(inp)})})}
  if(typeof document!=='undefined'&&typeof MutationObserver!=='undefined'){var start=function(){enhanceDates(document);new MutationObserver(function(){enhanceDates(document)}).observe(document.body,{childList:true,subtree:true})};
    if(document.body)start();else document.addEventListener('DOMContentLoaded',start)}

  window.Y={errlog:errlog,logErr:logErr,dmy:dmy,enhanceDates:enhanceDates,confirm:confirmBox,K:K,COL:COL,uid:uid,clone:clone,load:load,store:store,key:key,toDate:toDate,addDays:addDays,fmt:fmt,B:B,tk:tk,defaults:defaults,settings:settings,foodDefaults:foodDefaults,food:food,
    clock:clock,natural:natural,typeOf:typeOf,setType:setType,blocks:blocks,gymBlock:gymBlock,mealBlocks:mealBlocks,studySlot:studySlot,day:day,saveDay:saveDay,dayKeys:dayKeys,hasData:hasData,snap:snap,planOf:planOf,closeStale:closeStale,dayEndAt:dayEndAt,notifPlan:notifPlan,courseLog:courseLog,plural:plural,prayTimes:prayTimes,prayPlace:prayPlace,prayScore:prayScore,num:num,courseMark:courseMark,mealsOf:mealsOf,supsOf:supsOf,
    lib:lib,libToday:libToday,mealLabel:mealLabel,foodById:foodById,foodLabel:foodLabel,frac:frac,libItem:libItem,dayItems:dayItems,isDone:isDone,setDone:setDone,record:record,weight:weight,weights:weights,sleepMin:sleepMin,EXDB:EXDB,MUS:MUS,MUO:MUO,exImg:exImg,TRPRE:TRPRE,trainSys:trainSys,trainDay:trainDay,trainVol:trainVol,lastTest:lastTest,e1rm:e1rm,gwDone:gwDone,cleanSys:cleanSys,prepItems:prepItems,prepState:prepState,gainBand:gainBand,weeksTo:weeksTo,exportAll:exportAll,validBackup:validBackup,importAll:importAll,wipe:wipe,onb:onb,fresh:fresh,B:B,tk:tk,applyLook:applyLook,changed:changed};
})();
