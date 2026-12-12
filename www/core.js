// يومي: المخزن الموحد. كل شاشة بتقرا من هنا، ومفيش معلومة ليها مكانين.
(function(){
  var pad=function(n){return String(n).padStart(2,'0')};
  var COL=['#0f7a5c','#2563eb','#c2410c','#7c3aed','#be123c','#0e7490','#64748b'];
  var K={set:'yawmi-set2',food:'yawmi-food2',lib:'yawmi4-lib',dash:'yawmi-dash',day:'yawmi-day-'};
  function uid(){return 'x'+Math.random().toString(36).slice(2,8)}
  function clone(o){return JSON.parse(JSON.stringify(o))}
  function isObj(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
  function arr(v){return Array.isArray(v)?v:[]}
  function numv(v,d){v=+v;return isFinite(v)?v:d}
  // دمج عميق مع الافتراضي: أي مفتاح ناقص أو نوعه غلط (object/array) بياخد الافتراضي
  function fill(st,D){var dirty=false;Object.keys(D).forEach(function(k){var d=D[k],v=st[k];
      if(v===undefined||v===null||(Array.isArray(d)!==Array.isArray(v))||(isObj(d)&&!isObj(v))){st[k]=clone(d);dirty=true}
      else if(isObj(d)&&k!=='sched'&&k!=='days'&&fill(v,d))dirty=true});return dirty}
  function load(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?v:d}catch(e){return d}}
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
    marks:[{k:'meal',n:'الأكل',p:30,on:true},{k:'gym',n:'الجيم',p:25,on:true},{k:'course',n:'الكورس',p:20,on:true},{k:'sleep',n:'النوم',p:15,on:true},{k:'prep',n:'تجهيز بكرة',p:5,on:true},{k:'cre',n:'الكرياتين',p:5,on:true}],
    notif:{all:true,types:{meal:true,cre:true,gym:true,course:true,prep:true,sleep:true,weight:true},lead:5,sound:'def',snooze:10,q:{on:false,s:0,e:360}},
    fixes:[],prepList:[{id:'p1',t:'هدوم الشغل'}],
    me:{name:'',height:180,goal:'',start:'2026-11-21',end:'2027-05-21',rate:'mid'},look:'1',font:'m',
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
  function food(){var f=load(K.food,null);if(!f||!Array.isArray(f.foods)||!Array.isArray(f.meals))f=foodDefaults();
    f.foods=f.foods.filter(function(x){return isObj(x)&&x.id}).map(function(x){x.p=numv(x.p,0);x.k=numv(x.k,0);x.c=numv(x.c,1);return x});
    f.meals=f.meals.filter(isObj).map(function(m){m.opts=arr(m.opts).filter(Array.isArray).map(function(o){return o.filter(Array.isArray)});m.t=numv(m.t,480);m.to=numv(m.to,m.t);return m});
    f.sups=arr(f.sups).filter(isObj).map(function(x){if(typeof x.when!=='string')x.when='time';x.t=numv(x.t,480);x.p=numv(x.p,0);x.k=numv(x.k,0);return x});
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
    Object.keys(d.extra).forEach(function(m){d.extra[m]=arr(d.extra[m]).filter(Array.isArray)});Object.keys(d.timer).forEach(function(b){if(!isObj(d.timer[b]))delete d.timer[b]});if(d.prep!==undefined&&!isObj(d.prep))d.prep={};if(d.prepAll!==undefined)d.prepAll=arr(d.prepAll).filter(function(x){return typeof x==='string'});return d}
  // اليوم فيه تسجيل حقيقي؟ (علامة، أكل، مكمل، نوم، أو مؤقت)
  function hasData(d){var any=function(o){return Object.keys(o).some(function(i){return o[i]})};return d.on.length>0||any(d.ate)||any(d.sup)||typeof d.bed==='number'||Object.keys(d.timer).length>0||(isObj(d.prep)&&any(d.prep))}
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
  function mealLabel(m,rec,f){var fd=function(id){return f.foods.filter(function(x){return x.id===id})[0]},i=rec.sel[m.id]||0;
    return (m.opts[i]||m.opts[0]||[]).concat(rec.extra[m.id]||[]).filter(function(q){return fd(q[0])}).map(function(q){return fd(q[0]).n+(q[1]>1?' ×'+q[1]:'')}).join(' + ')}
  function normLib(db){db.courses=db.courses.filter(function(c){return isObj(c)&&c.id});db.log=arr(db.log).filter(function(l){return isObj(l)&&typeof l.d==='string'});
    db.courses.forEach(function(c){c.days=arr(c.days);c.secs=arr(c.secs).filter(isObj);c.total=numv(c.total,0);c.done=numv(c.done,0);if(isObj(c.vid))Object.keys(c.vid).forEach(function(i){if(!isObj(c.vid[i]))delete c.vid[i]});if(c.words!==undefined)c.words=arr(c.words).filter(isObj)});db.log.forEach(function(l){l.ms=numv(l.ms,0);l.n=numv(l.n,0)});return db}
  function lib(){var db=load(K.lib,null);if(db&&Array.isArray(db.courses))return normLib(db);var T=clock().today,c=function(id,name,cat,col,days,lang){return{id:id,name:name,platform:'',teacher:'',link:'',cat:cat,path:'',color:COL[col],lang:!!lang,secs:[],total:0,hours:0,done:0,days:days,per:1,target:'',start:T,status:'active'}};
    db={courses:[c('acc','المحاسبة','محاسبة',0,[6,1,3]),c('eng','الإنجليزي','لغات',1,[0,2,4],true)],log:[]};try{localStorage.setItem(K.lib,JSON.stringify(db))}catch(e){}return db}
  function libToday(k,st){var db=lib();st=st||settings();
    var dw=toDate(k).getDay(),c=studySlot(typeOf(k,st),st)?(db.courses.filter(function(x){return x.status==='active'&&x.days.indexOf(dw)>-1})[0]||null):null,lg=db.log.filter(function(l){return l.d===k}),own=c?lg.filter(function(l){return l.id===c.id}):lg;
    return{c:c,done:own.length>0,ms:lg.reduce(function(a,l){return a+(numv(l.ms,0))},0),n:lg.reduce(function(a,l){return a+(numv(l.n,0))},0),cid:own[0]?own[0].id:(lg[0]?lg[0].id:(c?c.id:''))}}

  // بنود اليوم لكل بلوك: مهام البلوك + الوجبات + المكملات. دي اللي شاشة اليوم بترسمها، واللي الرقم اليومي بيتحسب منها.
  var PB=['id','n','s','e','color','timer','gym','study','studyMin','rest','locked'];
  function planOf(k,rec,st,f){var D=liveItems(k,st,f,rec);return{type:D.type,blocks:D.blocks.map(function(o){var b={};PB.forEach(function(x){if(o.b[x]!==undefined)b[x]=o.b[x]});
    return{b:b,items:o.items.map(function(x){var y={id:x.id,t:x.t,k:x.k,at:x.at};if(x.d)y.d=x.d;if(x.opt)y.opt=true;return y})}})}}
  function dayItems(k,st,f){st=st||settings();var rec=day(k),P=rec.plan;
    if(k<clock(st).today&&isObj(P)&&Array.isArray(P.blocks))return{type:P.type==='off'?'off':'work',blocks:P.blocks.filter(function(o){return isObj(o)&&isObj(o.b)}).map(function(o){var b=clone(o.b);b.tasks=[];return{b:b,items:arr(o.items)}}),rec:rec,lib:libToday(k,st),frozen:true};
    return liveItems(k,st,f,rec)}
  function liveItems(k,st,f,rec){st=st||settings();f=f||food();var type=typeOf(k,st),bl=blocks(type,st),lib=libToday(k,st);rec=rec||day(k);
    var out=bl.map(function(b){return{b:b,items:[]}});
    function slot(t){var i,best=0;for(i=0;i<bl.length;i++){if(t>=bl[i].s&&t<bl[i].e)return i;if(bl[i].s<=t)best=i}return best}
    if(bl.length){
      mealsOf(type,f).forEach(function(x){out[slot(x.t)].items.push({id:'meal:'+x.m.id,t:x.m.n,d:mealLabel(x.m,rec,f),k:'meal',at:x.t})});
      supsOf(type,f,st).forEach(function(x){out[slot(x.t)].items.push({id:'sup:'+x.s.id,t:x.s.n+' · '+x.s.dose,d:x.w,k:x.s.mark?'cre':'',at:x.t,opt:!x.s.mark})})}
    out.forEach(function(o){o.b.tasks.forEach(function(x){if(!x.t)return;
      if(x.m==='course'){if(!lib.c)return;o.items.push({id:'t:'+x.id,t:'حصة '+lib.c.name,k:'course',at:o.b.s+2000});return}
      o.items.push({id:'t:'+x.id,t:x.t,k:x.m||'',at:o.b.s+1000,opt:/PUBG|اختياري/.test(x.t)})});
      o.items.sort(function(a,b){return a.at-b.at})});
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
    var nx=blocks(typeOf(addDays(k,1),st),st)[0],wake=nx?nx.s:390,last=D.blocks[D.blocks.length-1],bed=typeof rec.bed==='number'?rec.bed:(last?last.b.e:1440);
    var o={d:k,off:D.type==='off',meal:of('meal').map(ok),cre:allOk('cre')===true,prep:allOk('prep')===true,sleep:allOk('sleep')===true,noc:!of('course').length,nog:!of('gym').length,
      gym:allOk('gym')===true,course:allOk('course')===true,bed:bed,wake:wake,hasBed:typeof rec.bed==='number',has:hasData(rec),parts:{},na:{}};
    // نفس حساب شاشة اليوم: العلامة اللي مالهاش بنود في اليوم ده ما بتتحسبش
    (st.marks||[]).forEach(function(m){var l=of(m.k);o.na[m.k]=!l.length;o.parts[m.k]=l.length?l.filter(ok).length/l.length:null});
    if(of('prep').length&&isObj(rec.prep)&&Object.keys(rec.prep).length){var ps=prepState(k,rec,st,f);if(ps.n){o.parts.prep=ps.c/ps.n;o.prep=ps.c===ps.n}}
    o.hrs=o.hasBed?Math.max(0,(wake+1440-bed)/60):null;if(!o.hasBed)o.bed=null;
    o.gmin=o.gym?(mins('gym')||0):0;o.smin=Math.round(D.lib.ms/60000)||(o.course?mins('study'):0)||0;o.vid=D.lib.n||0;o.cid=D.lib.cid||'';
    return o}
  // آخر لحظة في اليوم k (بعد نص الليل لحد نهاية اليوم)
  function dayEndAt(k,st){return toDate(addDays(k,1)).getTime()+((st||settings()).dayEnd||0)*60000}
  // مؤقت اتنسي شغال في يوم فات: بيتقفل عند نهاية بلوكه (أو نهاية اليوم لو بدأ بعد البلوك)
  function closeStale(now){now=now||Date.now();var st=settings(),T=clock(st).today,n=0;
    dayKeys().filter(function(k){return k<T}).slice(-7).forEach(function(k){var d=day(k),ch=false;
      Object.keys(d.timer).forEach(function(id){var t=d.timer[id];if(!t.start)return;
        var b=dayItems(k,st).blocks.filter(function(o){return o.b.id===id})[0],end=dayEndAt(k,st),be=b?toDate(k).getTime()+b.b.e*60000:end;
        var cap=Math.min(now,t.start<be?be:end);t.acc=(t.acc||0)+Math.max(0,cap-t.start);t.start=0;ch=true;n++});
      if(ch)store(K.day+k,d)});return n}
  function weights(){var d=load(K.dash,null),w=d&&Array.isArray(d.w)?d.w.filter(function(x){return isObj(x)&&typeof x.d==='string'&&isFinite(+x.v)&&+x.v>0}).map(function(x){return{d:x.d,v:+x.v}}):[];return w.length?w:[{d:'2026-11-21',v:68},{d:'2026-12-11',v:72}]}
  function weight(){var w=weights();return w[w.length-1].v}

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
  function exportAll(){var data={};try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('yawmi')===0&&k!=='yawmi-bk')data[k]=localStorage.getItem(k)}}catch(e){}return{yawmiBackup:1,at:new Date().toISOString(),data:data}}
  function validBackup(o){return !!(o&&o.yawmiBackup===1&&o.data&&typeof o.data==='object'&&typeof o.data[K.set]==='string')}
  function wipe(){var ks=[];try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('yawmi')===0)ks.push(k)}ks.forEach(function(k){localStorage.removeItem(k)})}catch(e){}changed('all')}
  function importAll(o){if(!validBackup(o))return false;wipe();try{Object.keys(o.data).forEach(function(k){if(k.indexOf('yawmi')===0)localStorage.setItem(k,o.data[k])})}catch(e){return false}changed('all');return true}

  // ---- الشكل: كل شاشة بتنادي ده أول ما تفتح
  function applyLook(){var st=settings(),p=document.getElementById('phone');if(p){p.dataset.look=st.look||'1';p.dataset.font=st.font||'m'}return st}

  // نافذة تأكيد عامة (قاعدة: أي حذف لازم تأكيد)
  function confirmBox(title,text,yes,label){var o=document.createElement('div'),last=document.activeElement;o.className='ov';
    o.innerHTML='<div class="dlg" role="alertdialog" aria-modal="true"><h2></h2><p></p><div class="acts"><button type="button" class="btn del"></button><button type="button" class="btn">إلغاء</button></div></div>';
    o.querySelector('h2').textContent=title;o.querySelector('p').textContent=text;var bs=o.querySelectorAll('button');bs[0].textContent=label||'حذف';bs[0].id='dlg-yes';bs[1].id='dlg-no';
    function close(run){document.removeEventListener('keydown',esc);o.remove();if(run)yes();else if(last&&document.contains(last))last.focus()}
    function esc(e){if(e.key==='Escape')close(false)}
    o.addEventListener('click',function(e){if(e.target===bs[0])close(true);else if(e.target===bs[1]||e.target===o)close(false)});
    document.addEventListener('keydown',esc);(document.getElementById('phone')||document.body).appendChild(o);bs[1].focus()}

  // خانات التاريخ: نص بالأرقام (يوم/شهر/سنة) فوق الخانة الأصلية، عشان الصيغة تبقى ثابتة على أي تليفون
  function dateText(inp){var w=inp.parentNode&&inp.parentNode.querySelector('.dtext');if(!w)return;w.firstChild.textContent=inp.value?dmy(inp.value):'يوم/شهر/سنة';w.classList.toggle('empty',!inp.value)}
  function enhanceDates(root){[].forEach.call((root||document).querySelectorAll('input[type=date]:not([data-df])'),function(inp){inp.dataset.df='1';
    var wrap=document.createElement('span'),tx=document.createElement('span');wrap.className='dfield';tx.className='field dtext';tx.setAttribute('aria-hidden','true');tx.innerHTML='<span dir="ltr"></span><i>▾</i>';
    inp.parentNode.insertBefore(wrap,inp);wrap.appendChild(tx);wrap.appendChild(inp);inp.classList.add('dnative');dateText(inp);
    inp.addEventListener('change',function(){dateText(inp)});inp.addEventListener('input',function(){dateText(inp)})})}
  if(typeof document!=='undefined'&&typeof MutationObserver!=='undefined'){var start=function(){enhanceDates(document);new MutationObserver(function(){enhanceDates(document)}).observe(document.body,{childList:true,subtree:true})};
    if(document.body)start();else document.addEventListener('DOMContentLoaded',start)}

  window.Y={dmy:dmy,enhanceDates:enhanceDates,confirm:confirmBox,K:K,COL:COL,uid:uid,clone:clone,load:load,store:store,key:key,toDate:toDate,addDays:addDays,fmt:fmt,B:B,tk:tk,defaults:defaults,settings:settings,foodDefaults:foodDefaults,food:food,
    clock:clock,natural:natural,typeOf:typeOf,setType:setType,blocks:blocks,gymBlock:gymBlock,mealBlocks:mealBlocks,studySlot:studySlot,day:day,saveDay:saveDay,dayKeys:dayKeys,hasData:hasData,snap:snap,planOf:planOf,closeStale:closeStale,dayEndAt:dayEndAt,mealsOf:mealsOf,supsOf:supsOf,
    lib:lib,libToday:libToday,mealLabel:mealLabel,dayItems:dayItems,isDone:isDone,setDone:setDone,record:record,weight:weight,weights:weights,sleepMin:sleepMin,prepItems:prepItems,prepState:prepState,gainBand:gainBand,weeksTo:weeksTo,exportAll:exportAll,validBackup:validBackup,importAll:importAll,wipe:wipe,applyLook:applyLook,changed:changed};
})();
