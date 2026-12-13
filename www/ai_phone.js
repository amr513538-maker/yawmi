// المستوى 2: المساعد والتليفون. كل أداة ليها مفتاح في st.ai.phone (مقفول افتراضي)، ولو مقفول المساعد ما يشوفهاش أصلًا.
// القراية (تقويم، صحة، وقت الاستخدام، بطارية) بتحصل لما المستخدم يسأل بس. الأفعال (منبه، مؤقت، موعد، رسالة، اتصال)
// بتستنى «نفّذ»، وبعدها بتفتح التطبيق بتاعها والمستخدم هو اللي بيأكد. مفيش «ارجع فيه» لأنها برّه يومي.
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
  var NO={NO_PERMISSION:'التليفون لسه ما سمحش بده. قول للمستخدم يسمح من الإعدادات › المساعد › المساعد والتليفون.',UNSUPPORTED:'التليفون ده ما بيدعمش الخاصية دي.',NO_APP:'مفيش تطبيق على التليفون يعمل ده.'};
  // نداء للتليفون: برّه التطبيق أو لو فيه مشكلة بيرجع {error} بالعربي
  function call(m,o){var n=N();if(!n||!n[m])return Promise.resolve({error:'ده بيشتغل على التليفون بس.'});
    return n[m](o).then(function(r){if(!r||r.native===false)return{error:'ده بيشتغل على التليفون بس.'};if(!r.ok){var c=String(r.error||'');for(var k in NO)if(c.indexOf(k)>-1)return{error:NO[k]};return{error:'حصلت مشكلة في التليفون.'}}return r})}
  function hhmm(v){var m=/^(\d{1,2}):(\d{2})$/.exec(String(v||'').trim());if(!m)return -1;var h=+m[1],mi=+m[2];return h<24&&mi<60?h*60+mi:-1}
  function phoneNo(v){var s=String(v||'').replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-0x660}).replace(/[^0-9+]/g,'');return /^\+?\d{3,15}$/.test(s)?s:''}
  function clip(v,n){return String(v==null?'':v).trim().slice(0,n)}
  var EXT='بيفتح التطبيق بتاعه على التليفون والمستخدم هو اللي بيأكد. ما تقولش إنه اتعمل أو اتبعت.';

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
    {name:'set_alarm',w:1,on:on('alarm'),d:'تجهيز منبه في تطبيق الساعة. '+EXT,p:S({time:str('الوقت HH:MM بنظام 24 ساعة'),label:str('اسم المنبه (اختياري)')},['time']),
      pr:function(a){var m=hhmm(a.time);if(m<0)return{error:'الوقت لازم HH:MM'};return{h:'⏰ منبه '+Y.fmt(m)+(a.label?' · «'+clip(a.label,40)+'»':''),l:'بيفتح تطبيق الساعة'}},
      act:function(a){var m=hhmm(a.time);return call('alarm',{hour:Math.floor(m/60),minute:m%60,label:clip(a.label,40)})}},
    {name:'set_timer',w:1,on:on('alarm'),d:'تجهيز مؤقت في تطبيق الساعة. '+EXT,p:S({minutes:num('المدة بالدقايق (من نص دقيقة لـ600)'),label:str('اسم المؤقت (اختياري)')},['minutes']),
      pr:function(a){var v=Y.num(a.minutes);if(!(v>=0.5&&v<=600))return{error:'المدة من نص دقيقة لـ600 دقيقة'};var mm=Math.floor(v),ss=Math.round((v-mm)*60);
        return{h:'⏲️ مؤقت '+(mm?Y.plural(mm,'دقيقة','دقيقتين','دقايق','دقيقة'):'')+(mm&&ss?' و':'')+(ss?ss+' ثانية':'')+(a.label?' · «'+clip(a.label,40)+'»':''),l:'بيفتح تطبيق الساعة'}},
      act:function(a){return call('timer',{seconds:Math.round(Y.num(a.minutes)*60),label:clip(a.label,40)})}},
    {name:'add_calendar_event',w:1,on:on('cal'),d:'إضافة موعد للتقويم. '+EXT,p:S({title:str('عنوان الموعد'),date:DATE,time:str('وقت البداية HH:MM بنظام 24 ساعة'),minutes:num('المدة بالدقايق، افتراضي 60'),place:str('المكان (اختياري)')},['title','time']),
      pr:function(a){var m=hhmm(a.time),k=dateOf(a);if(m<0)return{error:'الوقت لازم HH:MM'};if(!clip(a.title,80))return{error:'العنوان مطلوب'};
        return{h:'📅 «'+clip(a.title,80)+'» '+Y.dmy(k)+' '+Y.fmt(m),l:'بيفتح التقويم'+(a.place?' · '+clip(a.place,60):'')}},
      act:function(a){var k=dateOf(a),s=ms(k,hhmm(a.time)),d=Math.max(5,Math.min(1440,Math.round(+a.minutes||60)));return call('addEvent',{title:clip(a.title,80),start:s,end:s+d*60000,place:clip(a.place,60)||undefined})}},
    {name:'draft_sms',w:1,on:on('msg'),d:'تجهيز رسالة SMS لرقم المستخدم قاله بنفسه. الرسالة بتتكتب في تطبيق الرسايل والمستخدم هو اللي بيدوس إرسال. '+EXT,p:S({to:str('رقم التليفون زي ما المستخدم قاله'),body:str('نص الرسالة')},['to','body']),
      pr:function(a){var to=phoneNo(a.to);if(!to)return{error:'محتاج رقم تليفون صحيح من المستخدم'};if(!clip(a.body,500))return{error:'نص الرسالة فاضي'};return{h:'💬 رسالة لـ '+to+': «'+clip(a.body,500)+'»',l:'بيفتح الرسايل، والإرسال بإيدك'}},
      act:function(a){return call('sms',{to:phoneNo(a.to),body:clip(a.body,500)})}},
    {name:'open_dialer',w:1,on:on('msg'),d:'فتح شاشة الاتصال برقم المستخدم قاله. الاتصال نفسه بإيد المستخدم. '+EXT,p:S({to:str('رقم التليفون')},['to']),
      pr:function(a){var to=phoneNo(a.to);if(!to)return{error:'محتاج رقم تليفون صحيح من المستخدم'};return{h:'📞 اتصال بـ '+to,l:'بيفتح شاشة الاتصال، والاتصال بإيدك'}},
      act:function(a){return call('dial',{to:phoneNo(a.to)})}}]);
})(window);
