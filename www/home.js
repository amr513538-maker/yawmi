// المرحلة 4ب: ملخص اليوم للويدجت (النهارده وبكره) بيتبعت للتليفون مع أي تغيير، وفتح التطبيق من ويدجت أو من الفقاعة
// الويدجت بتختار من الملخص حسب الساعة (البلوك الحالي، الصلاة الجاية)، فمش محتاجة التطبيق يكون مفتوح.
(function(){
  var Y=window.Y,N=window.YawmiNative;if(!Y)return;
  var H=N&&N.home,CK='yawmi-ai-chat';
  // نفس حساب الرقم في شاشة اليوم: العلامات الشغالة اللي ليها بنود في اليوم بس
  function scoreOf(o,st){var got=0,of=0;(st.marks||[]).forEach(function(m){if(!m.on)return;var p=o.parts[m.k];if(p===null||p===undefined)return;of+=+m.p||0;got+=(+m.p||0)*p});return of?String(Math.round(100*got/of)):'–'}
  function dayOf(k,st,f){var D=Y.dayItems(k,st,f),o=Y.record(k,st,f),cs=null;
    D.blocks.forEach(function(x){x.items.forEach(function(it){if(it.k==='course'&&!cs)cs={t:x.b.s,n:D.lib&&D.lib.c?D.lib.c.name:it.t,done:Y.isDone(D.rec,it.id)||!!(D.lib&&D.lib.done)}})});
    return{date:k,label:Y.dmy(k),score:scoreOf(o,st),meals:o.meal.length?o.meal.filter(Boolean).length+' من '+o.meal.length:'مفيش وجبات',
      blocks:D.blocks.filter(function(x){return !x.b.pre}).map(function(x){return{n:x.b.n,s:x.b.s,e:x.b.e}}),course:cs,
      prayers:st.prayer&&st.prayer.on?Y.prayTimes(k,st).map(function(x){return{n:x.n,min:x.min}}):[]}}
  function last(){try{var o=JSON.parse(localStorage.getItem(CK)||'null'),m=o&&Array.isArray(o.msgs)?o.msgs.filter(function(x){return x&&x.t==='a'&&x.x}).pop():null;
    return m?String(m.x).replace(/\*\*/g,'').replace(/\s+/g,' ').trim().slice(0,300):''}catch(e){return ''}}
  function snap(){var st=Y.settings(),f=Y.food(),k=Y.clock(st).today;
    // القفل بالرقم السري: آخر رد من المساعد ما يظهرش على الشاشة الرئيسية
    var locked=!!(st.lock&&st.lock.on&&st.lock.pin);
    return{v:1,cut:st.dayEnd||0,show:st.widget||{},prayOn:!!(st.prayer&&st.prayer.on),locked:locked,last:locked?'':last(),days:[dayOf(k,st,f),dayOf(Y.addDays(k,1),st,f)]}}
  var sent='',t=null;
  function push(){t=null;var j;try{j=JSON.stringify(snap())}catch(e){return}if(j===sent)return;sent=j;if(H&&N.isNative())H.widgets({data:j})}
  function soon(){clearTimeout(t);t=setTimeout(push,800)}
  window.addEventListener('message',function(ev){if(ev.data&&(ev.data.yawmiChanged||ev.data.yawmiRefresh))soon()});
  window.addEventListener('storage',soon);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)soon()});
  soon();
  window.YHome={snap:snap,push:push,soon:soon};
})();
