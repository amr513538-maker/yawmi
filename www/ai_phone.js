// المستوى 2: المساعد والتليفون. كل أداة ليها مفتاح في st.ai.phone (مقفول افتراضي)، ولو مقفول المساعد ما يشوفهاش أصلًا.
// القراية (تقويم، صحة، وقت الاستخدام، بطارية، جهات الاتصال) بتحصل لما المستخدم يسأل بس. الأفعال (منبه، مؤقت، موعد، رسالة، مكالمة)
// المساعد بيسأل لحد ما يعرف كل التفاصيل، يعرض ملخص، وبعد «نفّذ» بتتنفّذ على طول. مفيش «ارجع فيه» لأنها برّه يومي.
(function(G){
  var Y=G.Y,A=G.YAI;if(!Y||!A)return;
  function P(){var a=Y.settings().ai;return a&&a.phone&&typeof a.phone==='object'?a.phone:{}}
  function on(k){return function(){return !!P()[k]}}
  function N(){return G.YawmiNative&&G.YawmiNative.phone}
  var S=function(props,req){return{type:'object',properties:props,required:req||[]}},str=function(d){return{type:'string',description:d}},num=function(d){return{type:'number',description:d}};
  var DATE=str('التاريخ YYYY-MM-DD. لو مش محدد: النهارده');
  function today(){return Y.clock().today}
  function dateOf(a){return a&&typeof a.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(a.date)?a.date:today()}
  function ms(k,min){var d=Y.toDate(k);d.setHours(0,min||0,0,0);return d.getTime()}
  function hm(t){var d=new Date(t);return Y.fmt(d.getHours()*60+d.getMinutes())}
  function dk(t){var d=new Date(t),p=function(n){return('0'+n).slice(-2)};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
  var NO={NO_PERMISSION:'التليفون لسه ما سمحش بده. قول للمستخدم يسمح من الإعدادات › المساعد › المساعد والتليفون.',UNSUPPORTED:'التليفون ده ما بيدعمش الخاصية دي.',NOT_CONTACT:'الرقم ده مش في جهات الاتصال.',FAILED:'التليفون ما قدرش ينفّذ.',NO_APP:'مفيش تطبيق على التليفون يعمل ده.',NO_WA:'الرقم ده مالوش واتساب على التليفون.',NO_CALENDAR:'مفيش تقويم على التليفون ينفع يتضاف فيه.',BAD_NUMBER:'الرقم مش صحيح.'};
  // نداء للتليفون: برّه التطبيق أو لو فيه مشكلة بيرجع {error} بالعربي
  function call(m,o){var n=N();if(!n||!n[m])return Promise.resolve({error:'ده بيشتغل على التليفون بس.'});
    return n[m](o).then(function(r){if(!r||r.native===false)return{error:'ده بيشتغل على التليفون بس.'};if(!r.ok){var c=String(r.error||'');for(var k in NO)if(c.indexOf(k)>-1)return{error:NO[k]};return{error:'حصلت مشكلة في التليفون.'}}return r})}
  function hhmm(v){var m=/^(\d{1,2}):(\d{2})$/.exec(String(v||'').trim());if(!m)return -1;var h=+m[1],mi=+m[2];return h<24&&mi<60?h*60+mi:-1}
  function phoneNo(v){var s=String(v||'').replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-0x660}).replace(/[^0-9+]/g,'');return /^\+?\d{3,15}$/.test(s)?s:''}
  function clip(v,n){return String(v==null?'':v).trim().slice(0,n)}
  var DONE='المستخدم أكد الملخص في الشات، والتليفون بينفّذ على طول. ما تستخدمهاش غير بعد ما المستخدم يرد على كل أسئلتك.';
  // ---- جهات الاتصال: البحث بالاسم بيحصل هنا على التليفون، واللي بيروح للمساعد أقرب 5 أسامي بس
  var CC={at:0,list:null};
  function contacts(){if(CC.list&&Date.now()-CC.at<300000)return Promise.resolve(CC.list);
    return call('contacts').then(function(r){if(r.error)return r;CC.list=Array.isArray(r.list)?r.list:[];CC.at=Date.now();return CC.list})}
  function norm(t){return String(t||'').toLowerCase().replace(/[ً-ٰٟـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/[ىی]/g,'ي').replace(/ک/g,'ك').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[^؀-ۿa-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()}
  function lev(a,b){if(a===b)return 0;var m=a.length,n=b.length,d=[],i,j;if(!m)return n;if(!n)return m;for(j=0;j<=n;j++)d[j]=j;
    for(i=1;i<=m;i++){var prev=d[0];d[0]=i;for(j=1;j<=n;j++){var t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=t}}return d[n]}
  function sim(a,b){if(!a||!b)return 0;if(a===b)return 1;var s=Math.min(a.length,b.length),l=Math.max(a.length,b.length);
    if(s>=3&&(b.indexOf(a)===0||a.indexOf(b)===0))return 0.7+0.3*s/l;return 1-lev(a,b)/l}
  // ألقاب بتتشال من الاسم (م/ د/ أ/ …)، وكلمات شائعة وزنها قليل (أبو، أم، عبد…)
  var TITLE=['د','م','ا','ك','دكتور','دكتوره','مهندس','مهندسه','استاذ','استاذه','الاستاذ','الاستاذه','حاج','حاجه','الحاج','الحاجه','كابتن','شيخ','الشيخ','مستر','مدام','dr','eng','mr','mrs'],COMMON=['ابو','ام','عبد','بن','بنت','ال','el','al','abu'];
  function words(t){var w=norm(t).split(' ').filter(Boolean),k=w.filter(function(x){return x.length>1&&TITLE.indexOf(x)<0});return k.length?k:w}
  // كل كلمة من اللي المستخدم قالها بتتقارن بكل كلمة في الاسم (حمدي ↔ حمدى، محمود ↔ محمد)
  function score(q,name){var qs=words(q),ns=words(name);if(!qs.length||!ns.length)return 0;if(qs.join(' ')===ns.join(' '))return 1;
    var tot=0,wt=0;qs.forEach(function(w){var best=0,k=COMMON.indexOf(w)>-1?0.3:1;ns.forEach(function(x){best=Math.max(best,sim(w,x))});tot+=best*k;wt+=k});
    return Math.max(tot/wt,sim(qs.join(''),ns.join(''))*0.95)}
  // قبل التنفيذ: نقرا جهات الاتصال من التليفون تاني، عشان الرقم يكون لسه موجود
  function fresh(){CC.list=null;return contacts().then(function(L){return L&&L.error?L:null})}
  function TYPE(t){return{mobile:'موبايل',home:'بيت',work:'شغل'}[t]||'رقم تاني'}
  function byId(id){return (CC.list||[]).filter(function(c){return String(c.id)===String(id)})[0]||null}
  function tail(n){var d=String(n||'').replace(/[^0-9]/g,'');return d.slice(-9)}
  function dig(n){return String(n||'').replace(/[^0-9]/g,'')}
  function numOf(c,n){var t=tail(n);return c?(c.nums||[]).filter(function(x){return t.length>=6?tail(x.number)===t:dig(x.number)===dig(n)&&t.length>=3})[0]||null:null}
  // الأشخاص اللي طلعوا في البحث، ورقم دور المستخدم وقتها
  var FOUND={};
  // لو البحث طلع اسم واحد واضح، الكارت نفسه هو التأكيد (مفيش «تقصد مين؟»)؛ غير كده لازم المستخدم يختار الأول
  function asked(c){var f=FOUND[String(c.id)];return f!==undefined&&(f.sure||f.t<A.turn())?null:{error:'فيه أكتر من اسم قريب، والمستخدم لسه ما اختارش. اسأله «تقصد '+c.name+'؟» وكمّل بعد ما يرد.'}}
  // نفس الشخص والرقم: لازم يكونوا من نتيجة البحث (المساعد ما يألّفش رقم)
  function who(a,wa){var c=byId(a.contact_id),to=phoneNo(a.number);if(!c)return{error:'دوّر على الاسم بـ find_contact الأول، واسأل المستخدم «تقصد مين؟»'};
    if(!to)return{error:'محتاج رقم من أرقام '+c.name};var x=numOf(c,to);if(!x)return{error:'الرقم ده مش من أرقام '+c.name+'. اسأل المستخدم أنهي رقم.'};
    if(wa&&!x.wa)return{error:'الرقم ده مالوش واتساب في جهات الاتصال. اسأل المستخدم: مكالمة عادية؟'};return{c:c,x:x}}
  // المرحلة 5: الإرسال على واتساب لوحده (ai_screen.js)
  function auto(){return !!(G.YSCR&&G.YSCR.waPkg())}
  function rowNum(x){return [['الرقم',x.number+' ('+TYPE(x.type)+')']]}

  A.addTools([
    {name:'get_calendar',on:on('cal'),d:'مواعيد التقويم بتاع التليفون ليوم أو كام يوم: العنوان والوقت والمكان.',p:S({date:DATE,days:num('عدد الأيام من 1 لـ7، افتراضي 1')}),
      read:function(a){var k=dateOf(a),n=Math.max(1,Math.min(7,Math.round(+a.days||1)));return call('events',{from:ms(k),to:ms(Y.addDays(k,n))}).then(function(r){if(r.error)return r;
        return{from:Y.dmy(k),days:n,events:(r.events||[]).map(function(e){return{title:clip(e.title,80),day:Y.dmy(dk(e.start)),from:e.allDay?'طول اليوم':hm(e.start),to:e.allDay?'':hm(e.end),place:clip(e.place,60)}})}})}},
    {name:'get_health',on:on('health'),d:'من Health Connect: خطوات اليوم، والنوم اللي خلص في اليوم ده (بالدقايق)، وآخر وزن متسجّل.',p:S({date:DATE}),
      read:function(a){var k=dateOf(a);return call('health',{from:ms(k),to:Math.min(Date.now(),ms(Y.addDays(k,1)))}).then(function(r){if(r.error)return r;
        return call('health',{from:ms(Y.addDays(k,-1),1080),to:ms(k,840)}).then(function(s){var o={date:Y.dmy(k),steps:r.steps||0};if(!s.error)o.sleep_minutes=s.sleepMin||0;if(r.weightKg){o.last_weight_kg=r.weightKg;o.weight_date=Y.dmy(dk(r.weightAt))}return o})})}},
    {name:'get_phone_usage',on:on('usage'),d:'وقت استخدام التليفون في يوم: إجمالي الدقايق وأكتر التطبيقات.',p:S({date:DATE}),
      read:function(a){var k=dateOf(a);return call('usage',{from:ms(k),to:Math.min(Date.now(),ms(Y.addDays(k,1)))}).then(function(r){if(r.error)return r;return{date:Y.dmy(k),total_minutes:r.totalMin||0,apps:(r.apps||[]).map(function(x){return{app:clip(x.app,40),minutes:x.min}})}})}},
    {name:'get_device',on:on('dev'),d:'نسبة البطارية وبيشحن ولا لأ، والمساحة الفاضية.',p:S({}),
      read:function(){return call('device').then(function(r){if(r.error)return r;return{battery_percent:r.battery,charging:!!r.charging,free_gb:Math.round((r.freeMB||0)/102.4)/10,total_gb:Math.round((r.totalMB||0)/102.4)/10}})}},
    {name:'set_alarm',w:1,on:on('alarm'),d:'ظبط منبه في تطبيق الساعة على طول. '+DONE,p:S({time:str('الوقت HH:MM بنظام 24 ساعة'),label:str('اسم المنبه (اختياري)')},['time']),
      pr:function(a){var m=hhmm(a.time);if(m<0)return{error:'الوقت لازم HH:MM'};return{h:'⏰ منبه '+Y.fmt(m)+(a.label?' · «'+clip(a.label,40)+'»':''),l:'',rows:[['منبه',Y.fmt(m)]].concat(a.label?[['الاسم',clip(a.label,40)]]:[]),go:'ظبّط المنبه'}},
      act:function(a){var m=hhmm(a.time);return call('alarm',{hour:Math.floor(m/60),minute:m%60,label:clip(a.label,40)}).then(function(x){return x.error?x:{note:'✓ اتظبط منبه '+Y.fmt(m)+'.'}})}},
    {name:'set_timer',w:1,on:on('alarm'),d:'تشغيل مؤقت في تطبيق الساعة على طول. '+DONE,p:S({minutes:num('المدة بالدقايق (من نص دقيقة لـ600)'),label:str('اسم المؤقت (اختياري)')},['minutes']),
      pr:function(a){var v=Y.num(a.minutes);if(!(v>=0.5&&v<=600))return{error:'المدة من نص دقيقة لـ600 دقيقة'};var mm=Math.floor(v),ss=Math.round((v-mm)*60);
        return{h:'⏲️ مؤقت '+(mm?Y.plural(mm,'دقيقة','دقيقتين','دقايق','دقيقة'):'')+(mm&&ss?' و':'')+(ss?ss+' ثانية':'')+(a.label?' · «'+clip(a.label,40)+'»':''),l:'',go:'شغّل المؤقت'}},
      act:function(a){return call('timer',{seconds:Math.round(Y.num(a.minutes)*60),label:clip(a.label,40)}).then(function(x){return x.error?x:{note:'✓ المؤقت اشتغل.'}})}},
    {name:'add_calendar_event',w:1,on:on('cal'),d:'إضافة موعد للتقويم الأساسي على طول. اتأكد من العنوان واليوم والوقت مع المستخدم الأول. '+DONE,p:S({title:str('عنوان الموعد'),date:DATE,time:str('وقت البداية HH:MM بنظام 24 ساعة'),minutes:num('المدة بالدقايق، افتراضي 60'),place:str('المكان (اختياري)')},['title','time']),
      pr:function(a){var m=hhmm(a.time),k=dateOf(a);if(m<0)return{error:'الوقت لازم HH:MM'};if(!clip(a.title,80))return{error:'العنوان مطلوب'};if(ms(k,m)<Date.now())return{error:'الميعاد ده فات. اتأكد من اليوم والوقت مع المستخدم.'};
        var d=Math.max(5,Math.min(1440,Math.round(+a.minutes||60)));return{h:'📅 «'+clip(a.title,80)+'» '+Y.dmy(k)+' '+Y.fmt(m),l:'',rows:[['الموعد',clip(a.title,80)],['اليوم',Y.dmy(k)],['الوقت',Y.fmt(m)+' لـ '+Y.fmt((m+d)%1440)]].concat(a.place?[['المكان',clip(a.place,60)]]:[]),go:'ضيفه للتقويم'}},
      act:function(a){var k=dateOf(a),s=ms(k,hhmm(a.time)),d=Math.max(5,Math.min(1440,Math.round(+a.minutes||60)));return call('addEvent',{title:clip(a.title,80),start:s,end:s+d*60000,place:clip(a.place,60)||undefined}).then(function(x){return x.error?x:{note:'✓ اتضاف للتقويم'+(x.calendar?' «'+clip(x.calendar,40)+'»':'')+'.'}})}},
    {name:'find_contact',on:on('contacts'),d:'تدوير في جهات الاتصال بالاسم، حتى لو المستخدم مش فاكره بالظبط أو قال كذا اسم قريب. بيرجّع أقرب الأسامي بأرقامها ومين عليه واتساب. لو طلع اسم واحد واضح كمّل على طول بالكارت؛ لو أكتر من اسم اسأل «تقصد مين؟» في سؤال واحد. لو ليه أكتر من رقم موبايل اسأل أنهي رقم.',
      p:S({names:{type:'array',items:str('اسم أو جزء من اسم'),description:'كل الأسامي اللي المستخدم قالها أو اللي ممكن يقصدها'}},['names']),
      read:function(a){var qs=(Array.isArray(a.names)?a.names:[a.names]).map(function(x){return clip(x,40)}).filter(Boolean).slice(0,5);if(!qs.length)return{error:'محتاج اسم'};
        return contacts().then(function(L){if(L.error)return L;var out=L.map(function(c){var sc=0;qs.forEach(function(q){sc=Math.max(sc,score(q,c.name))});return{c:c,sc:sc}}).filter(function(x){return x.sc>=0.55}).sort(function(x,y){return y.sc-x.sc}).slice(0,5);
          var sure=out.length===1&&out[0].sc>=0.8||out.length>1&&out[0].sc>=0.99&&out[1].sc<0.7;out.forEach(function(x,i){FOUND[String(x.c.id)]={t:A.turn(),sure:sure&&i===0}});
          return{matches:out.map(function(x){return{contact_id:String(x.c.id),name:x.c.name,numbers:(x.c.nums||[]).map(function(n){return{number:n.number,type:TYPE(n.type),whatsapp:!!n.wa}})}}),
            note:sure?'الاسم واضح («'+out[0].c.name+'»): كمّل على طول بالكارت من غير ما تسأل «تقصد مين؟»، الكارت هو التأكيد. لو ليه رقم واحد بس عليه واتساب أو رقم موبايل واحد، استخدمه من غير سؤال.':out.length?'فيه أكتر من اسم قريب: اسأل المستخدم «تقصد مين؟» واعرض الأسامي دي في سؤال واحد، وما تكملش غير لما يرد.':'مفيش اسم قريب. اسأل المستخدم عن اسم تاني أو اسم الشهرة.'}})}},
    {name:'make_call',w:1,on:function(){var p=P();return !!(p.call&&p.contacts)},d:'مكالمة تبدأ على طول: عادية أو واتساب. قبلها لازم: المستخدم أكد الشخص (من find_contact)، والرقم لو ليه أكتر من رقم موبايل. لو المستخدم ما قالش عادي ولا واتساب، اختار اللي قاله قبل كده أو عادي، والكارت بيوضح. '+DONE,
      p:S({contact_id:str('من find_contact'),number:str('الرقم اللي المستخدم اختاره'),via:{type:'string',enum:['phone','whatsapp'],description:'phone مكالمة عادية، whatsapp مكالمة واتساب'}},['contact_id','number','via']),
      pr:function(a){var w=a.via==='whatsapp',r=who(a,w);if(r.error)return r;var q=asked(r.c);if(q)return q;var via=w?'مكالمة واتساب':'مكالمة عادية';
        return{h:(w?'🟢':'📞')+' '+via+' مع '+r.c.name,l:'',rows:[['مين',r.c.name]].concat(rowNum(r.x)).concat([['إزاي',via]]),go:'اتصل دلوقتي'}},
      act:function(a){return fresh().then(function(e){if(e)return e;var w=a.via==='whatsapp',r=who(a,w);if(r.error)return r;
        return call(w?'waCall':'callNow',w?{contactId:+r.c.id,to:r.x.number}:{to:r.x.number}).then(function(x){if(x.error)return x;return{note:'✓ بدأت '+(w?'مكالمة الواتساب':'المكالمة')+' مع '+r.c.name+'.'}})})}},
    {name:'send_message',w:1,on:function(){var p=P();return !!(p.sms&&p.contacts)},d:'رسالة لشخص من جهات الاتصال: SMS بتتبعت على طول، وواتساب بتتفتح المحادثة والرسالة مكتوبة (ولو «التحكم في الشاشة» مفتوح وواتساب مسموح، بيدوس «إرسال» لوحده بعد ما يتأكد إن المحادثة صح). الشخص من find_contact، والنص زي ما المستخدم قاله بالظبط (ما تسألوش يأكده، الكارت فيه النص). لو ما قالش SMS ولا واتساب، اختار واتساب لو الرقم عليه واتساب. '+DONE,
      p:S({contact_id:str('من find_contact'),number:str('الرقم اللي المستخدم اختاره'),via:{type:'string',enum:['sms','whatsapp']},text:str('نص الرسالة بالظبط زي ما هيتبعت')},['contact_id','number','via','text']),
      pr:function(a){var w=a.via==='whatsapp',r=who(a,w),t=clip(a.text,1000);if(r.error)return r;if(!t)return{error:'نص الرسالة فاضي'};if(w&&!r.x.waNum)return{error:'مش لاقي رقم الواتساب بتاع '+r.c.name+'. اسأل المستخدم: SMS؟'};var q=asked(r.c);if(q)return q;
        var g=/^[\x00-\x7f]*$/.test(t),np=t.length<=(g?160:70)?1:Math.ceil(t.length/(g?153:67));
        return{h:(w?'🟢 واتساب':'💬 رسالة SMS')+' لـ '+r.c.name,l:'',rows:[['لمين',r.c.name]].concat(rowNum(r.x)).concat([['إزاي',w?'واتساب':'SMS'],['النص','«'+t+'»']]),
          note:w&&auto()?'هيفتح محادثة '+r.c.name+' في واتساب ويدوس «إرسال» لوحده. قبل الإرسال بيتأكد إن المحادثة هي «'+r.c.name+'»، وفوق الشاشة شريط «وقّف».':w?'واتساب: هتتفتح المحادثة والرسالة مكتوبة، ودوس «إرسال» هناك (أندرويد ما بيسمحش بغير كده).':np>1?'رسالة طويلة: هتتبعت على '+np+' رسايل SMS.':'',go:w&&!auto()?'افتح واتساب':'ابعت'}},
      act:function(a){return fresh().then(function(e){if(e)return e;var w=a.via==='whatsapp',r=who(a,w),t=clip(a.text,1000);if(r.error)return r;
        var job=w&&auto()?G.YSCR.waSend(r.c.name,r.x.waNum,t):null;if(job)return job.then(function(x){if(x.fallback)return call('waText',{to:r.x.number,wa:r.x.waNum,body:t}).then(function(y){if(y.error)return y;return{note:'ما قدرتش أبعتها لوحدي ('+x.why.replace(/\.$/,'')+')، فاتفتحت محادثة '+r.c.name+' والرسالة مكتوبة. دوس «إرسال».'}});return x.error?x:{note:'✓ اتبعتت لـ '+r.c.name+' على واتساب.'}});
        if(w)return call('waText',{to:r.x.number,wa:r.x.waNum,body:t}).then(function(x){if(x.error)return x;return{note:'✓ اتفتحت محادثة '+r.c.name+' في واتساب والرسالة مكتوبة. دوس «إرسال».'}});
        return call('sendSms',{to:r.x.number,body:t}).then(function(x){if(x.error)return x;if(x.status==='failed')return{error:'الرسالة ما اتبعتتش (الشبكة رفضتها).'};
          return{note:x.status==='sent'?'✓ اتبعتت لـ '+r.c.name+'.':'اتبعتت، ولسه ما جاش تأكيد من الشبكة.'}})})}}]);
})(window);
