(function(){
  var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  var $=function(id){return document.getElementById(id)},pad=function(n){return String(n).padStart(2,'0')},fmt=Y.fmt,shift=Y.addDays,toDate=Y.toDate;
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function dur(m){var h=Math.floor(m/60),r=m%60;return h?(h+':'+pad(r)+' س'):(r+' د')}
  function hms(ms){var s=Math.floor(ms/1000),h=Math.floor(s/3600);return (h?h+':':'')+pad(Math.floor(s%3600/60))+':'+pad(s%60)}
  var S=Y.applyLook(),C=Y.clock(S),view=C.today,open={},replan=null,D,rec,B;
  function has(a,x){return a.indexOf(x)>-1}
  function done(x){return Y.isDone(rec,x.id)||(x.k==='course'&&D.lib.done)}
  function saveDay(){Y.saveDay(view,rec)}
  function mv(x){var t=rec.moved[x.id];return t!==undefined&&B.some(function(o){return o.b.id===t})?t:undefined}
  function itemsOf(i){var id=B[i].b.id,out=B[i].items.filter(function(x){var t=mv(x);return t===undefined||t===id}).map(function(x){return{x:x}});
    B.forEach(function(o,j){if(j!==i)o.items.forEach(function(x){if(mv(x)===id)out.push({x:x,from:o.b.n})})});return out}
  // الصلاة ما بتدخلش في «فاتك» ولا «أعد التخطيط»: بتتعلّم في مكانها، وبتتحسب في الرقم بس لو علامتها شغالة
  function req(o){return !o.x.opt&&o.x.k!=='pray'}
  function left(i){return itemsOf(i).filter(function(o){return req(o)&&!done(o.x)&&!has(rec.skip,o.x.id)})}
  function state(i){var rel=view<C.today?-1:(view>C.today?1:0),b=B[i].b,it=itemsOf(i).filter(req),l=left(i).length;
    var t=rel<0?'past':(rel>0?'next':(C.min>=b.e?'past':(C.min>=b.s?'now':'next')));
    if(t==='past'){var all=itemsOf(i).filter(function(o){return o.x.k!=='pray'});if(!all.length)all=itemsOf(i);var allDone=all.length&&all.every(function(o){return done(o.x)||has(rec.skip,o.x.id)});return (it.length&&!l)||(!it.length&&allDone)?'done':(l?'miss':'past')}return t}
  function nowIdx(){if(view!==C.today)return -1;for(var i=0;i<B.length;i++)if(!B[i].b.pre&&C.min>=B[i].b.s&&C.min<B[i].b.e)return i;return -1}
  function targetOf(){var n=nowIdx();if(n>-1)return n;for(var i=0;i<B.length;i++)if(!B[i].b.pre&&B[i].b.s>C.min)return i;return -1}
  function elapsed(id){var t=rec.timer[id];if(!t)return 0;return (t.acc||0)+(t.start?Date.now()-t.start:0)}
  function running(id){return !!(rec.timer[id]&&rec.timer[id].start)}
  function defOpen(i){return i===nowIdx()||(view===C.today&&!!B[i].b.pre&&nowIdx()<0&&C.min<B[i].b.e)||(view===C.today&&!!B[i].b.timer&&running(B[i].b.id))}
  function stopAll(){var n=0,now=Date.now();Object.keys(rec.timer).forEach(function(k){var o=rec.timer[k];if(o&&o.start){o.acc=(o.acc||0)+now-o.start;o.start=0;n++}});return n}
  function timerOff(){try{window.parent.postMessage({yawmiTimer:{on:false}},'*')}catch(e){}}
  function toggleTimer(b){if(Y.closeStale())rec=Y.day(view);var tm=rec.timer[b.id]||{acc:0,start:0},now=Date.now();
    if(tm.start){tm.acc+=now-tm.start;tm.start=0}
    else{Object.keys(rec.timer).forEach(function(k){var o=rec.timer[k];if(k!==b.id&&o&&o.start){o.acc=(o.acc||0)+now-o.start;o.start=0}});tm.start=now}
    rec.timer[b.id]=tm;saveDay();tellTimer(b)}
  function tellTimer(b){var t=rec.timer[b.id];try{window.parent.postMessage({yawmiTimer:{on:!!(t&&t.start),name:b.n,day:view,id:b.id,since:t&&t.start?t.start-(t.acc||0):0,end:b.e}},'*')}catch(e){}}
  function score(){var all=[];B.forEach(function(o){o.items.forEach(function(x){all.push(x)})});var got=0,of=0,chips='',n=0,dn=0;
    S.marks.filter(function(m){return m.on&&!(m.k==='pray'&&m.from&&view<m.from)}).forEach(function(m){var its=all.filter(function(x){return x.k===m.k});if(!its.length)return;
      var c=its.filter(done).length,tl=its.length;if(m.k==='prep'){var pd=prepDone();if(pd.n){c=pd.c;tl=pd.n}}var ok=c===tl;n++;if(ok)dn++;of+=m.p;got+=m.p*c/tl;
      chips+='<div class="chip'+(ok?' ok':'')+'">'+esc(m.n)+(tl>1?' '+c+' من '+tl:'')+'</div>'});
    return{chips:chips,n:n,dn:dn,s:of?Math.round(100*got/of):0}}

  var shown=view;
  function render(){S=Y.applyLook();C=Y.clock(S);if(C.today!==shown){if(view===shown)view=C.today;open={};replan=null;shown=C.today;Y.closeStale()}D=Y.dayItems(view,S);rec=D.rec;B=D.blocks;
    var d=toDate(view),rel=view<C.today?-1:(view>C.today?1:0),type=D.type,ni=nowIdx(),auto=type===Y.natural(view,S);
    $('dayname').textContent=DAYS[d.getDay()]+(rel===0?'':(view===shift(C.today,-1)?' (أمس)':(view===shift(C.today,1)?' (بكرة)':'')));
    var nm=String(S.me&&S.me.name||'').trim(),gr=$('greet');if(gr){gr.hidden=!(nm&&rel===0);gr.textContent=nm?(C.min%1440>=240&&C.min%1440<720?'صباح الخير يا ':'مساء الخير يا ')+nm:''}
    $('date').textContent=Y.dmy(view);$('reset').hidden=view>C.today;
    $('prev').disabled=view<=shift(C.today,-30);$('next').disabled=view>=shift(C.today,7);
    var tg='<span class="tagb fill">'+(type==='off'?'أجازة':'يوم شغل')+(auto?'':' (يدوي)')+'</span>';
    if(D.lib.c)tg+='<span class="tagb">كورس '+esc(D.lib.c.name)+'</span>';
    if(rel>=0)tg+='<button type="button" class="tagb" id="flip">'+(type==='off'?'خلّيه يوم شغل':'خلّيه أجازة')+'</button>';
    if(rel!==0)tg+='<button type="button" class="tagb" id="gotoday">ارجع للنهارده</button>';
    $('tags').innerHTML=tg;
    var hero=$('hero'),note=$('note');hero.hidden=rel!==0;note.hidden=rel===0;
    if(rel<0)note.textContent='يوم فات. تقدر تكمل علاماته.';
    if(rel>0)note.textContent='عرض ليوم جاي. العلامات مقفولة لحد ما ييجي.';
    if(rel===0){
      if(ni>-1){var b=B[ni].b,run=rec.timer[b.id]&&rec.timer[b.id].start,el=elapsed(b.id);
        hero.innerHTML='<div class="hero-top"><small>الآن</small><span class="left" id="h-left">باقي '+dur(b.e-C.min)+'</span></div><h2>'+esc(b.n)+'</h2>'
          +'<div class="bar"><i style="width:'+(100*(C.min-b.s)/(b.e-b.s))+'%"></i></div><p>'+fmt(b.s)+' – '+fmt(b.e)+(B[ni+1]?' · بعده: '+esc(B[ni+1].b.n)+' '+fmt(B[ni+1].b.s):'')+'</p>'
          +(b.timer?'<div class="timer"><b><span>مؤقت '+esc(b.n)+'</span><i id="h-timer" data-b="'+b.id+'" style="font-style:normal">'+hms(el)+'</i></b>'
          +'<button type="button" class="btn'+(run?'':' primary')+'" data-timer="'+ni+'">'+(run?'إيقاف مؤقت':(el?'كمّل':'ابدأ'))+'</button>'
          +'<button type="button" class="btn" data-treset="'+ni+'"'+(el||run?'':' disabled')+'>صفّر</button></div>':'');
      }else{var nx=null;B.forEach(function(o){if(!nx&&!o.b.pre&&o.b.s>C.min)nx=o.b});
        hero.innerHTML=nx?'<div class="hero-top"><small>فاصل</small><span class="left">بعد '+dur(nx.s-C.min)+'</span></div><h2>الجاي: '+esc(nx.n)+'</h2><p>يبدأ '+fmt(nx.s)+'</p>'
          :'<div class="hero-top"><small>خلص</small></div><h2>اليوم خلص</h2><p>اليوم الجديد يبدأ '+(S.dayEnd?'بعد '+fmt(S.dayEnd):'12 ص')+'.</p>';}
    }
    var sc=score();
    var smn=view===C.today?sleptMin():null,sw=smn!==null&&smn<Y.sleepMin(S)?'<p class="slw" role="status">نومك امبارح '+slDur(smn)+'، أقل من '+slDur(Y.sleepMin(S))+'.</p>':'';
    guide();$('sum').innerHTML=sw+(sc.n?'<div class="sum-h"><h2>الرقم اليومي</h2><b>'+sc.s+' من 100</b></div><div class="bar"><i style="width:'+sc.s+'%"></i></div><div class="chips">'+sc.chips+'</div>'
      :'<div class="sum-h"><h2>الرقم اليومي</h2><b>–</b></div><p style="margin:0;font-size:13px">مفيش علامات في اليوم ده.</p>');
    var h='';
    if(!B.some(function(o){return !o.b.pre}))h=emptyHtml(type,rel);
    B.forEach(function(o,i){var b=o.b;
      if(i&&b.s-B[i-1].b.e>0)h+='<li class="gap"><span></span><span class="rail"></span><span class="gtx">فاصل '+dur(b.s-B[i-1].b.e)+'</span></li>';
      var s=state(i),it=itemsOf(i),ct=it.filter(function(q){return q.x.k!=='pray'}),dn;if(!ct.length)ct=it;dn=ct.filter(function(q){return done(q.x)}).length;var missed=left(i),isOpen=open[b.id]!==undefined?open[b.id]:defOpen(i),bt=rel===0&&b.timer&&i!==ni,brun=bt&&running(b.id),bel=bt?elapsed(b.id):0;
      h+='<li class="st-'+s+'"><div class="tm"><b>'+fmt(b.s).split(' ')[0]+'</b>'+fmt(b.s).split(' ')[1]+'</div><span class="rail"><span class="dot">'+(s==='done'?'✓':(s==='miss'?'!':''))+'</span></span>'
        +'<div class="card bk"><button type="button" class="bk-h" data-open="'+b.id+'" aria-expanded="'+isOpen+'"><span class="t">'+esc(b.n)+'</span><span class="h">'+(b.pre?'صلوات وقتها قبل بداية يومك':'لحد '+fmt(b.e)+' · '+dur(b.e-b.s))+(brun?' · المؤقت شغال':'')+'</span>'
        +'<span class="c'+(ct.length&&dn===ct.length?' done':'')+'">'+(ct.length?dn+' من '+ct.length:'')+'</span></button>';
      if(isOpen&&bt)h+='<div class="timer bt"><b><span>مؤقت '+esc(b.n)+'</span><i class="tm-live" data-b="'+b.id+'" style="font-style:normal">'+hms(bel)+'</i></b>'
        +'<button type="button" class="btn'+(brun?'':' primary')+'" data-btimer="'+i+'">'+(brun?'إيقاف مؤقت':(bel?'كمّل':'ابدأ'))+'</button>'
        +'<button type="button" class="btn" data-btreset="'+i+'"'+(bel||brun?'':' disabled')+'>صفّر</button></div>';
      if(isOpen){h+='<ul class="items">'+(i===(B[0].b.pre?1:0)?wakeLi(b):'');
        if(!it.length)h+='<li class="info">'+(b.rest?'راحة':'مفيش مهام في البلوك ده')+'</li>';
        it.forEach(function(q){var x=q.x,sk=has(rec.skip,x.id);
          var pr=x.k==='pray',due=pr&&rel===0&&C.min>=x.at&&!done(x)?' · وقتها دخل':'';h+='<li class="'+(sk?'skipd':'')+(pr?' pray':'')+'"><label><input type="checkbox" data-id="'+esc(x.id)+'"'+(done(x)?' checked':'')+(rel>0?' disabled':'')+'><span><b class="tx">'+(pr?'<span class="pi" aria-hidden="true">🕌</span> ':'')+esc(x.t)+'</b>'
            +(x.d&&!(q.from&&x.id.indexOf('sup:')===0)?'<small>'+esc(x.d)+due+'</small>':'')+(q.from?'<em>منقولة من '+esc(q.from)+'</em>':'')+(sk?'<em>اتلغت النهارده</em>':'')+'</span></label>'+(x.k==='sleep'?sleepRow(x,b):'')+(x.k==='prep'?prepRow(x):'')+'</li>'});
        h+='</ul>'+(b.gym&&view===C.today?gymHtml():'')}
      if(s==='miss'){var tg2=targetOf();h+='<div class="miss"><div class="miss-row"><span>فاتك '+Y.plural(missed.length,'مهمة واحدة','مهمتين','مهام','مهمة')+'</span><button type="button" class="btn" data-replan="'+b.id+'">أعد التخطيط</button></div>';
        if(replan===b.id)h+='<div class="miss-opts"><button type="button" class="btn primary" data-move="'+i+'"'+(view===C.today&&tg2>-1?'':' disabled')+'>انقلهم لـ'+(view===C.today&&tg2>-1?esc(B[tg2].b.n):'بلوك جاي')+'</button><button type="button" class="btn" data-skip="'+i+'">الغيهم النهارده</button></div>';
        h+='</div>'}
      h+='</div></li>'});
    $('tl').innerHTML=h}

  document.querySelector('.body').addEventListener('click',function(ev){var t=ev.target.closest('button');if(!t)return;var d=t.dataset,i,b;if(d.slp){sleepAct(d.slp);return}if(d.wk){wakeAct(d.wk);return}if(d.prepadd){prepAdd=true;render();var e=$('prep-in');if(e)e.focus();return}if(d.prepdel){var st=Y.settings(),it=(st.prepList||[]).filter(function(q){return q.id===d.prepdel})[0];if(!it)return;Y.confirm('تشيل «'+esc(it.t)+'» من القايمة؟','هتختفي من قايمة التجهيز كل يوم. اللي اتعلم عليه قبل كده مش هيتأثر.',function(){var s2=Y.settings();s2.prepList=s2.prepList.filter(function(q){return q.id!==d.prepdel});Y.store(Y.K.set,s2);render()},'شيل');return}
    if(d.open!==undefined){var oi=-1;B.forEach(function(o,j){if(o.b.id===d.open)oi=j});var cur=open[d.open]!==undefined?open[d.open]:(oi>-1&&defOpen(oi));open[d.open]=!cur}
    else if(d.replan!==undefined){replan=replan===d.replan?null:d.replan}
    else if(d.move!==undefined){var tg=targetOf();if(tg<0)return;left(+d.move).forEach(function(q){rec.moved[q.x.id]=B[tg].b.id});open[B[tg].b.id]=true;replan=null;saveDay()}
    else if(d.skip!==undefined){left(+d.skip).forEach(function(q){if(!has(rec.skip,q.x.id))rec.skip.push(q.x.id)});replan=null;saveDay()}
    else if(d.timer!==undefined||d.btimer!==undefined){b=B[+(d.timer!==undefined?d.timer:d.btimer)].b;toggleTimer(b)}
    else if(d.treset!==undefined||d.btreset!==undefined){b=B[+(d.treset!==undefined?d.treset:d.btreset)].b;Y.confirm('تصفّر المؤقت؟','وقت «'+b.n+'» المتسجل النهارده هيتمسح.',function(){delete rec.timer[b.id];saveDay();tellTimer(b);render()},'صفّر');return}
    else if(t.id==='reset'){var rc=D.lib.c?D.lib.c.id:'',rl=rc?Y.courseLog(view,rc):[],rv=rl.reduce(function(a,l){return a+(+l.n||0)},0);Y.confirm('تمسح علامات اليوم ده؟','كل علامات ومؤقتات يوم '+$('date').textContent+' هتتمسح، ومعاها اللي أكلته في اليوم ده'+(rl.length?'، وحصة «'+D.lib.c.name+'» المتسجلة'+(rv?' وفيديوهاتها هترجع «لسه»':''):'')+'.',function(){var r=Object.keys(rec.timer).some(function(k){return rec.timer[k]&&rec.timer[k].start});rec={};Y.saveDay(view,{});if(rl.length)Y.courseMark(view,rc,false);if(r)timerOff();render()},'امسح');return}
    else return;
    render()});
  $('tl').addEventListener('change',function(ev){var pid=ev.target.dataset.prep;if(pid){rec.prep=rec.prep||{};if(ev.target.checked)rec.prep[pid]=true;else delete rec.prep[pid];prepSync();saveDay();render();return}var id=ev.target.dataset.id;if(!id)return;var on=ev.target.checked,x=null;B.forEach(function(o){o.items.forEach(function(q){if(q.id===id)x=q})});
    if(x&&x.k==='prep'){var pl=Y.prepItems(view,S);rec.prep={};if(on)pl.items.forEach(function(q){rec.prep[q.id]=true});prepSync();saveDay();render();return}
    if(x&&x.k==='course'&&D.lib.c){var cid=D.lib.c.id,cl=Y.courseLog(view,cid),ms=cl.reduce(function(a,l){return a+(+l.ms||0)},0),nv=cl.reduce(function(a,l){return a+(+l.n||0)},0),go=function(){Y.setDone(rec,id,false);if(on)rec.skip=rec.skip.filter(function(q){return q!==id});saveDay();Y.courseMark(view,cid,on);render()};
      if(!on&&(ms||nv)){ev.target.checked=true;Y.confirm('تشيل الحصة؟','حصة «'+D.lib.c.name+'» متسجلة'+(ms?' بـ'+dur(Math.round(ms/60000)):'')+(nv?' و'+Y.plural(nv,'فيديو واحد','فيديوهين','فيديوهات','فيديو'):'')+'. هتتمسح من سجل الكورس'+(nv?'، والفيديوهات هترجع «لسه»':'')+'.',go,'شيل');return}
      go();return}
    Y.setDone(rec,id,on);if(x&&x.k==='sleep'){var sb=null;B.forEach(function(o){o.items.forEach(function(q){if(q.id===id)sb=o.b})});if(on&&view===C.today&&sb&&C.min>=sb.e){Y.setDone(rec,id,false);rec.late=true;rec.bed=C.min}else if(on&&view===C.today&&sb&&C.min>=sb.s-60){rec.bed=C.min;delete rec.late}else if(!on){delete rec.bed;delete rec.late}}saveDay();render()});
  // النوم: الميعاد هو نهاية بلوك مهمة النوم. بعده النوم بيتسجل متأخر بساعته

  // ---- صحيت: ساعة الصحيان الحقيقية في أول بلوك. مدة النوم من Y.record (نفس رقم المتابعة)، ومهمة «صحيان» بتتعلم لوحدها
  var wkPick=false;
  // ---- يومك فاضي: مفيش ولا بلوك لنوع اليوم ده
  function emptyHtml(type,rel){var other=type==='off'?'work':'off',oN=Y.blocks(other,S).length,tn=type==='off'?'أيام الأجازة':'أيام الشغل',on=other==='off'?'يوم الأجازة':'يوم الشغل';
    if(rec.restDay)return '<li class="emp"><div class="card emp-c"><div class="emp-ic" aria-hidden="true">😌</div><h2>يوم راحة</h2><p>مفيش مهام النهارده، والرقم اليومي مش بيتحسب. استمتع بيومك.</p><button type="button" class="btn" data-emp="undo">رجّع الاختيارات</button></div></li>';
    return '<li class="emp"><div class="card emp-c"><div class="emp-ic" aria-hidden="true">🗓️</div><h2>'+(rel===0?'النهارده لسه فاضي':'اليوم ده فاضي')+'</h2><p>مفيش أي بلوك متخطط لـ'+tn+'. اختار تبدأ إزاي:</p><div class="emp-a">'
      +(oN?'<button type="button" class="btn" data-emp="copy">📋<span><b>استخدم جدول '+on+'</b><small>'+esc(Y.blocks(other,S).map(function(b){return b.n}).slice(0,4).join('، '))+'. هيتنسخ لكل '+tn+'، وتقدر تعدّله بعدين.</small></span></button>':'')
      +'<button type="button" class="btn" data-emp="add">➕<span><b>ضيف بلوك بنفسك</b><small>اختار الاسم والوقت والمهام من الإعدادات.</small></span></button>'
      +(rel>=0?'<button type="button" class="btn" data-emp="rest">😌<span><b>خلّيه يوم راحة</b><small>من غير مهام، والرقم اليومي مش هيتحسب.</small></span></button>':'')
      +'<button type="button" class="btn" data-emp="ai">✦<span><b>اسأل المساعد يخطط يومك</b><small>هيقترح بلوكات وإنت توافق عليها.</small></span></button></div></div></li>'}
  function empAct(a){var type=D.type,other=type==='off'?'work':'off';
    if(a==='copy')Y.confirm('تنسخ جدول '+(other==='off'?'يوم الأجازة':'يوم الشغل')+'؟','البلوكات هتتنسخ لكل '+(type==='off'?'أيام الأجازة':'أيام الشغل')+'، وتقدر تعدّلها من الإعدادات › البلوكات.',function(){var st=Y.settings();st.sched[type]=Y.clone(st.sched[other]).map(function(b){b.id=Y.uid();b.tasks=(b.tasks||[]).map(function(x){x.id=Y.uid();return x});return b});Y.store(Y.K.set,st);render()},'انسخ');
    else if(a==='add'){try{window.parent.postMessage({yawmiNav:'prefs',sub:'blocks-'+type},'*')}catch(e){}}
    else if(a==='rest'){rec.restDay=true;saveDay();render()}
    else if(a==='undo'){delete rec.restDay;saveDay();render()}
    else if(a==='ai'){try{window.parent.postMessage({yawmiAsk:'خطط لي يومي النهارده واقترح بلوكات'},'*')}catch(e){}}}
  // ---- أول خطوات ليك (بعد أسئلة البداية بس)
  function gGet(){try{var g=JSON.parse(localStorage.getItem('yawmi-guide')||'null');return g&&typeof g==='object'?g:null}catch(e){return null}}
  function gState(){var ks=Y.dayKeys(),task=false,meal=false;ks.forEach(function(k){var d=Y.day(k);if(d.on.some(function(id){return id.indexOf('t:')===0}))task=true;if(Object.keys(d.ate).some(function(i){return d.ate[i]}))meal=true});
    var ai=false;try{ai=!!localStorage.getItem('yawmi-ai-chat')||!!localStorage.getItem('yawmi-ai-chats')}catch(e){}return{task:task,meal:meal,ai:ai}}
  function guide(){var el=$('guide'),g=gGet(),show=view===C.today&&g&&g.on&&!g.hide;
    if(!show){if(el)el.remove();return}
    if(!el){el=document.createElement('section');el.id='guide';el.className='card gd';el.setAttribute('aria-label','أول خطوات ليك');$('sum').parentNode.insertBefore(el,$('sum'))}
    var st=gState(),rows=[['q',true,'جاوبت على الأسئلة ويومك اتبنى',''],['task',st.task,'علّم أول مهمة خلصتها في بلوك','وريني'],['meal',st.meal,'سجّل أول وجبة','سجّل'],['ai',st.ai,'جرّب ✦ اسأل المساعد','جرّب']],n=rows.filter(function(r){return r[1]}).length;
    el.innerHTML='<h2>أول خطوات ليك <small>· '+n+' من 4</small></h2>'+rows.map(function(r){return '<div class="gd-r'+(r[1]?' ok':'')+'"><i aria-hidden="true">'+(r[1]?'✓':'')+'</i><span>'+r[2]+'</span>'+(!r[1]&&r[3]?'<button type="button" class="btn" data-gd="'+r[0]+'">'+r[3]+'</button>':'')+'</div>'}).join('')
      +(n===4?'<p class="gd-ok">تمام! كده عرفت يومي. 👏</p>':'')+'<button type="button" class="btn gd-x" data-gd="hide">'+(n===4?'اقفل':'خبّي الخطوات دي')+'</button>'}
  function gdAct(a){if(a==='hide'){var g=gGet()||{};g.hide=true;try{localStorage.setItem('yawmi-guide',JSON.stringify(g))}catch(e){}guide();return}
    if(a==='task'){var t=-1;B.forEach(function(o,i){if(t<0&&!o.b.pre&&o.items.some(function(x){return x.k!=='pray'}))t=i});if(t<0)return;var n=nowIdx();if(n>-1&&B[n].items.length)t=n;open[B[t].b.id]=true;render();var el=document.querySelector('[data-open="'+B[t].b.id+'"]');if(el)try{el.scrollIntoView({block:'center'});el.focus()}catch(e){}return}
    if(a==='meal'){try{window.parent.location.hash='food'}catch(e){}return}
    if(a==='ai'){try{window.parent.postMessage({yawmiAsk:''},'*')}catch(e){}}}
  document.querySelector('.body').addEventListener('click',function(ev){var t=ev.target.closest('[data-emp],[data-gd]');if(!t)return;if(t.dataset.emp)empAct(t.dataset.emp);else gdAct(t.dataset.gd)});
  function plH(n){return n===1?'ساعة':(n===2?'ساعتين':(n<=10?n+' ساعات':n+' ساعة'))}
  function plM(n){return n===1?'دقيقة':(n===2?'دقيقتين':(n<=10?n+' دقايق':n+' دقيقة'))}
  function slDur(m){var h=Math.floor(m/60),mm=m%60;return !h?plM(mm):(mm===0?plH(h):(mm===30?plH(h)+' ونص':plH(h)+' و'+plM(mm)))}
  function sleptMin(){if(typeof rec.wake!=='number')return null;var r=Y.record(shift(view,-1),S);return r.hrs===null||!r.hasWake?null:Math.round(r.hrs*60)}
  function wakeLi(b){var isT=view===C.today,w=typeof rec.wake==='number'?rec.wake:null,bt=function(a,l,c){return '<button type="button" class="btn'+(c?' '+c:'')+'" data-wk="'+a+'">'+l+'</button>'},sm=sleptMin(),need=Y.sleepMin(S),h='';
    var pick=wkPick?'<div class="slp-pick"><input class="field" type="time" id="wk-t" aria-label="صحيت الساعة كام" value="'+(w!==null?pad(Math.floor(w/60))+':'+pad(w%60):'')+'">'+bt('save','سجّل','primary')+'</div>':'';
    if(w!==null)h='<span class="wk-t"><b>صحيت '+fmt(w)+'</b>'+(sm===null?'<small>ميعاد نومك امبارح مش متسجل، فمدة النوم مش محسوبة.</small>':'<small class="'+(sm<need?'warn':'good')+'">نمت '+slDur(sm)+(sm<need?'، أقل من '+slDur(need):'')+'</small>')+'</span><div class="slp">'+bt('pick','عدّل الساعة')+bt('undo','تراجع')+'</div>'+pick;
    else if(view>C.today)return '';
    else if(isT&&C.min<b.e)h='<span class="wk-t"><b>صحيت؟</b><small>سجّل الساعة عشان مدة نومك تتحسب صح.</small></span><div class="slp">'+bt('now','صحيت دلوقتي','primary')+bt('pick','اختار الساعة')+'</div>'+pick;
    else h='<span class="wk-t"><b>صحيت الساعة كام؟</b><small>ما اتسجلش. لو ما سجلتش، هحسبه '+fmt(b.s)+' (بداية أول بلوك).</small></span><div class="slp">'+bt('pick','اختار الساعة','primary')+'</div>'+pick;
    return '<li class="wk">'+h+'</li>'}
  function wakeTask(on){var B0=B[0]&&B[0].b.pre?B[1]:B[0];if(!B0)return;B0.items.forEach(function(q){if(String(q.t||'').trim()==='صحيان')Y.setDone(rec,q.id,on)})}
  function wakeAct(a){if(view>C.today)return;
    if(a==='now'){if(view!==C.today)return;rec.wake=C.min;wkPick=false;wakeTask(true)}
    else if(a==='pick')wkPick=!wkPick;
    else if(a==='save'){var v=($('wk-t')||{}).value;if(!/^\d\d:\d\d$/.test(v||''))return;rec.wake=+v.slice(0,2)*60+ +v.slice(3,5);wkPick=false;wakeTask(true)}
    else if(a==='undo'){delete rec.wake;wkPick=false;wakeTask(false)}
    saveDay();render()}
  var slpPick=false;
  function dlTxt(m){return m%1440===0?'12 بالليل':fmt(m)}
  function sleepRow(x,b){var isT=view===C.today,bed=typeof rec.bed==='number'?rec.bed:null,dl=b.e,h='',bt=function(a,l,c){return '<button type="button" class="btn'+(c?' '+c:'')+'" data-slp="'+a+'">'+l+'</button>'};
    if(done(x))return bed!==null?'<em>نمت '+fmt(bed)+'</em>':'';
    var pick=slpPick?'<div class="slp-pick"><input class="field" type="time" id="slp-t" aria-label="نمت الساعة كام" value="'+(bed!==null?pad(Math.floor(bed%1440/60))+':'+pad(bed%60):'')+'">'+bt('save','سجّل','primary')+'</div>':'';
    if(rec.late)return '<em>ما نمتش قبل '+dlTxt(dl)+(bed!==null?' · نمت '+fmt(bed):'')+'</em><div class="slp">'+(bed===null&&isT?bt('now','نمت دلوقتي','primary'):'')+bt('pick',bed===null?'اختار الساعة':'عدّل الساعة')+bt('undo','تراجع')+'</div>'+pick;
    if(isT&&C.min<dl)return C.min>=b.s-60?'<div class="slp">'+bt('late','ما نمتش قبل '+dlTxt(dl))+'</div>':'';
    if(isT||view<C.today)return '<em>عدّى ميعاد '+dlTxt(dl)+'. نمت الساعة كام؟</em><div class="slp">'+(isT?bt('now','نمت دلوقتي','primary'):'')+bt('pick','اختار الساعة')+'</div>'+pick;
    return ''}
  function setBed(m,b){var x=null;b.items.forEach(function(q){if(q.k==='sleep')x=q});if(!x)return;if(m<b.b.e){Y.setDone(rec,x.id,true);delete rec.late}else{Y.setDone(rec,x.id,false);rec.late=true}rec.bed=m;slpPick=false;saveDay()}
  function sleepAct(a){var bo=null;B.forEach(function(o){o.items.forEach(function(q){if(q.k==='sleep')bo=o})});if(!bo)return;
    if(a==='late'){rec.late=true;delete rec.bed}
    else if(a==='now')setBed(C.min,bo);
    else if(a==='pick')slpPick=!slpPick;
    else if(a==='save'){var v=($('slp-t')||{}).value;if(!v)return;var m=+v.slice(0,2)*60+ +v.slice(3,5);if(m<(Y.settings().dayEnd||0))m+=1440;setBed(m,bo)}
    else if(a==='undo'){delete rec.late;delete rec.bed;slpPick=false}
    saveDay();render()}
  // تجهيز بكرة: القايمة بتتبني من خطة اليوم اللي بعد اليوم المعروض
  var prepAdd=false,DN2=['الأحد','الاتنين','التلات','الأربع','الخميس','الجمعة','السبت'];
  function prepDone(){var o=Y.prepState(view,rec,S);if(!o.P)o.P=Y.prepItems(view,S);return o}
  // ---- تمرين النهارده (جوه بلوك الجيم): من النظام الحالي في الإعدادات، ومحفوظ في rec.gw
  var gHow={},rest=null,rtick=null;
  function n1(v){return (Math.round(v*10)/10).toString()}
  function nRep(n){return n+(n>2&&n<11?' عدات':' عدة')}
  function rTop(r){var p=String(r).split('-');return +(p[1]||p[0])}
  function restTxt(s){return s>=60?(s%60?Math.floor(s/60)+':'+pad(s%60)+' د':s/60+' د'):s+' ث'}
  function gwOf(T,make){var g=rec.gw;if(g&&g.sys===T.sys.id&&g.pos===T.pos)return g;if(!make)return{sets:{},test:{}};rec.gw={sys:T.sys.id,pos:T.pos,sets:{},test:{}};return rec.gw}
  function gCnt(e,gw){return (gw.sets[e.id]||[]).slice(0,e.s).filter(Boolean).length}
  function gAll(d,gw){return d.ex.length>0&&d.ex.every(function(e){return gCnt(e,gw)>=e.s})}
  function gymHtml(){var T=Y.trainDay(view,S),d=T.day,gw=gwOf(T),tests=S.train.test,h='',dn=0;
    h='<div class="gp"><div class="gp-h"><div><b>تمرين النهارده: '+esc(d.n)+'</b><small>'+esc(T.sys.n)+' · يوم '+(T.pos+1)+' من '+T.sys.week.length+' في الدورة</small></div>';
    if(!d.ex.length)return h+'</div><p class="hint">اليوم ده مفيهوش تمارين. ضيفها من الإعدادات، «أنظمة التمرين».</p></div>';
    d.ex.forEach(function(e){if(gCnt(e,gw)>=e.s)dn++});
    h+='<span class="gp-c">'+dn+' من '+d.ex.length+'</span></div>';
    if(T.deload)h+='<div class="msg">أسبوع تخفيف: استخدم حوالي 60% من أوزانك المعتادة، ونفس عدد المجموعات.</div>';
    h+='<ol class="gx">';
    d.ex.forEach(function(e){var x=Y.EXDB[e.id],s=gw.sets[e.id]||[],ok=gCnt(e,gw)>=e.s,isT=tests.indexOf(e.id)>-1;
      h+='<li class="'+(ok?'ok':'')+'"><img class="th" src="'+Y.exImg(e.id,0)+'" alt="'+esc(x.n)+': كبّر الصورة" data-zoom="'+e.id+'" data-zi="0"><div class="gx-b"><div class="gx-t"><b>'+esc(x.n)+'</b>'+(isT?'<span class="fixed">قياس</span>':'')+'</div><small>'+e.s+' × '+esc(e.r)+' عدة · راحة '+restTxt(e.rest)+'</small>'
        +'<div class="sets" role="group" aria-label="مجموعات '+esc(x.n)+'">';
      for(var i=0;i<e.s;i++)h+='<button type="button" data-gset="'+e.id+':'+i+'" aria-pressed="'+!!s[i]+'" aria-label="مجموعة '+(i+1)+' من '+e.s+'">'+(s[i]?'✓':(i+1))+'</button>';
      h+='</div>';
      if(isT){var t=gw.test[e.id],L=Y.lastTest(e.id,view),ago=L?Math.round((toDate(view)-toDate(L.d))/864e5):99;
        if(t){var m=Y.e1rm(t.w,t.r),pm=L?Y.e1rm(L.w,L.r):null,nx=t.r>=rTop(e.r)?t.w+2.5:t.w;
          h+='<div class="tst"><b>قياس الأسبوع: '+n1(t.w)+' كجم × '+t.r+'</b><small>أقصى وزن متوقع لعدة واحدة: '+n1(m)+' كجم'+(pm!==null?' · القياس اللي قبله '+n1(pm)+' ('+(m-pm>=0?'+':'')+n1(m-pm)+')':' · أول قياس')+'</small>'
            +'<small>القياس الجاي: '+(nx>t.w?'جرّب '+n1(nx)+' كجم (كمّلت '+nRep(rTop(e.r))+')':'نفس الوزن وحاول توصل '+nRep(rTop(e.r)))+'</small><button type="button" class="lnk" data-gtedit="'+e.id+'">عدّل</button></div>'}
        else if(ago<7)h+='<p class="hint">قياس الأسبوع اتسجل يوم '+Y.dmy(L.d)+': '+n1(L.w)+' كجم × '+L.r+'. القياس الجاي من يوم '+Y.dmy(shift(L.d,7))+'.</p>';
        else h+='<form class="tst" novalidate data-gtest="'+e.id+'"><b>قياس الأسبوع: أتقل مجموعة</b>'+(L?'<small>آخر قياس '+Y.dmy(L.d)+': '+n1(L.w)+' كجم × '+L.r+'</small>':'')+'<div class="tst-f"><input class="field" type="number" inputmode="decimal" step="0.5" min="1" max="400" id="tw-'+e.id+'" placeholder="الوزن (كجم)" aria-label="الوزن بالكيلو"><span>×</span><input class="field" type="number" inputmode="numeric" min="1" max="30" id="tr-'+e.id+'" placeholder="العدات" aria-label="عدد العدات"><button type="submit" class="btn primary">سجّل</button></div></form>'}
      h+='<button type="button" class="lnk" data-ghow="'+e.id+'" aria-expanded="'+!!gHow[e.id]+'">'+(gHow[e.id]?'اقفل الشرح':'إزاي أعمله؟')+'</button>';
      if(gHow[e.id])h+='<div class="how2"><div class="pics"><img src="'+Y.exImg(e.id,0)+'" alt="'+esc(x.n)+': البداية" data-zoom="'+e.id+'" data-zi="0"><img src="'+Y.exImg(e.id,1)+'" alt="'+esc(x.n)+': النهاية" data-zoom="'+e.id+'" data-zi="1"></div><ol>'+x.how.map(function(q){return '<li>'+esc(q)+'</li>'}).join('')+'</ol>'+(x.tip?'<p class="hint">'+esc(x.tip)+'</p>':'')+'</div>';
      h+='</div></li>'});
    return h+'</ol>'+(dn===d.ex.length?'<div class="msg">خلّصت تمرين النهارده. علامة الجيم اتعلمت لوحدها.</div>':'<p class="hint">دوس على رقم المجموعة لما تخلّصها، ومؤقت الراحة يبدأ لوحده. دوس على الصورة عشان تكبّرها.</p>')+'</div>'}
  function gymMark(on){B.forEach(function(o){if(o.b.gym)o.items.forEach(function(q){if(q.k==='gym')Y.setDone(rec,q.id,on)})})}
  function gSet(id,i){var T=Y.trainDay(view,S),d=T.day,e=d.ex.filter(function(q){return q.id===id})[0];if(!e||view!==C.today)return;
    var gw=gwOf(T,true),was=gAll(d,gw),s=gw.sets[id]=(gw.sets[id]||[]).slice(0,e.s);while(s.length<e.s)s.push(false);s[i]=!s[i];
    var now=gAll(d,gw);if(now&&!was){gymMark(true);gw.auto=true}else if(!now&&was&&gw.auto){gymMark(false);delete gw.auto}
    saveDay();if(s[i])startRest(e.id,e.rest);render()}
  function bar(on){try{window.parent.postMessage({yawmiBar:on},'*')}catch(e){}}
  function restBar(){var el=$('restbar');if(!rest){if(el){el.remove();bar(false)}return}
    if(!el){bar(true);el=document.createElement('div');el.id='restbar';el.className='restbar';el.setAttribute('role','status');document.body.appendChild(el)}
    var lf=Math.max(0,Math.round((rest.end-Date.now())/1000));
    el.innerHTML='<div><b>'+(lf?'راحة '+Math.floor(lf/60)+':'+pad(lf%60):'الراحة خلصت، يلا المجموعة الجاية')+'</b><small>'+esc(Y.EXDB[rest.id].n)+'</small></div><button type="button" data-rest="add">+30 ث</button><button type="button" data-rest="stop">'+(lf?'وقّف':'تمام')+'</button>';
    if(!lf&&rtick){clearInterval(rtick);rtick=null;try{if(navigator.vibrate)navigator.vibrate(300)}catch(e){}}}
  function startRest(id,sec){rest={id:id,end:Date.now()+sec*1000};if(rtick)clearInterval(rtick);rtick=setInterval(restBar,250);restBar()}
  $('tl').addEventListener('click',function(ev){var t=ev.target.closest('[data-gset],[data-ghow],[data-gtedit]');if(!t)return;var d=t.dataset;
    if(d.gset){var p=d.gset.split(':');gSet(p[0],+p[1])}
    else if(d.ghow){gHow[d.ghow]=!gHow[d.ghow];render()}
    else if(d.gtedit){var T=Y.trainDay(view,S),gw=gwOf(T);if(gw.test[d.gtedit]){var o=gw.test[d.gtedit];delete gw.test[d.gtedit];saveDay();render();var w=$('tw-'+d.gtedit),r=$('tr-'+d.gtedit);if(w){w.value=o.w;r.value=o.r;w.focus()}}}});
  document.addEventListener('click',function(ev){var t=ev.target.closest('[data-rest]');if(!t)return;
    if(t.dataset.rest==='add'){if(rest){rest.end=Math.max(rest.end,Date.now())+30000;if(!rtick)rtick=setInterval(restBar,250);restBar()}}
    else{rest=null;if(rtick){clearInterval(rtick);rtick=null}restBar()}});
  $('tl').addEventListener('submit',function(ev){var f=ev.target.closest('[data-gtest]');if(!f)return;ev.preventDefault();if(view!==C.today)return;var id=f.dataset.gtest,w=+$('tw-'+id).value,r=+$('tr-'+id).value;
    if(!(w>0&&w<=400&&r>=1&&r<=30&&Math.round(r)===r)){f.querySelector('b').textContent='اكتب الوزن (1 لـ 400 كجم) والعدات (1 لـ 30)';return}
    var T=Y.trainDay(view,S),gw=gwOf(T,true);gw.test[id]={w:Math.round(w*2)/2,r:r};saveDay();render()});
  function prepRow(x){var o=prepDone(),P=o.P,r=rec.prep||{},dis=view>C.today?' disabled':'';
    var h='<div class="prep"><p class="hint">لبكرة '+DN2[toDate(P.k).getDay()]+' '+Y.dmy(P.k)+' ('+(P.type==='off'?'أجازة':'شغل')+') · '+o.c+' من '+o.n+'</p><ul>';
    P.items.forEach(function(q){h+='<li><label><input type="checkbox" data-prep="'+esc(q.id)+'"'+(r[q.id]?' checked':'')+dis+'><span><b class="tx">'+esc(q.t)+'</b>'+(q.d?'<small>'+esc(q.d)+'</small>':'')+(q.auto?'<small class="auto">من خطة بكرة</small>':'')+'</span></label>'
      +(q.fid?'<button type="button" class="x" data-prepdel="'+esc(q.fid)+'" aria-label="شيل '+esc(q.t)+' من القايمة">×</button>':'')+'</li>'});
    h+='</ul>'+(prepAdd?'<form class="prep-add" data-prepform="1"><input class="field" id="prep-in" maxlength="40" placeholder="مثلًا: شاحن الموبايل" aria-label="حاجة ثابتة تتجهز كل يوم"><button type="submit" class="btn primary">ضيف</button></form>':'<button type="button" class="btn prep-more" data-prepadd="1">+ ضيف حاجة ثابتة</button>')
      +'<p class="hint">الحاجات الثابتة بتظهر كل يوم. علب الأكل وشنطة الجيم بتظهر لوحدها لو موجودين في خطة بكرة.</p></div>';
    return h}
  function prepSync(){var o=prepDone(),id=null;rec.prepAll=o.P.items.map(function(q){return q.id});o=prepDone();B.forEach(function(b){b.items.forEach(function(q){if(q.k==='prep')id=q.id})});if(id)Y.setDone(rec,id,o.n>0&&o.c===o.n)}
  function go(k){prepAdd=false;slpPick=false;view=k;open={};replan=null;render()}
  $('tl').addEventListener('submit',function(ev){if(!ev.target.dataset.prepform)return;ev.preventDefault();var v=($('prep-in').value||'').trim();if(!v)return;var s2=Y.settings();s2.prepList=(s2.prepList||[]).concat([{id:Y.uid(),t:v}]);Y.store(Y.K.set,s2);prepAdd=false;render()});
  $('prev').addEventListener('click',function(){go(shift(view,-1))});
  $('next').addEventListener('click',function(){go(shift(view,1))});
  $('tags').addEventListener('click',function(ev){var t=ev.target.closest('button');if(!t)return;
    if(t.id==='gotoday')go(C.today);
    if(t.id==='flip'){var fl=function(){if(stopAll()){saveDay();timerOff()}Y.setType(view,D.type==='off'?'work':'off');go(view)},ex=(S.exc||[]).filter(function(e){return e.d===view})[0];
      if(ex&&ex.n){Y.confirm('ترجّع اليوم لطبيعته؟','اليوم ده متسجل استثنائي بملاحظة «'+ex.n+'»، والملاحظة هتتمسح.',fl,'رجّعه');return}fl()}});
  var lastMin=C.min;
  setInterval(function(){var c=Y.clock(S),el=$('h-timer');
    if(c.min!==lastMin||c.today!==C.today){lastMin=c.min;render();return}
    if(el&&running(el.dataset.b))el.textContent=hms(elapsed(el.dataset.b));
    [].forEach.call(document.querySelectorAll('.tm-live'),function(x){if(running(x.dataset.b))x.textContent=hms(elapsed(x.dataset.b))})},1000);
  window.addEventListener('message',function(ev){if(ev.data&&ev.data.yawmiRefresh)render()});
  // زرار الرجوع (src/back.js): فورم الحاجات الثابتة، اختيار المعاد، الشرح المفتوح، ثم يوم تاني يرجع للنهارده
  window.backStep=function(){
    if(prepAdd)return{form:document.querySelector('[data-prepform]'),ask:'الحاجة اللي كتبتها مش هتتضاف.',run:function(){prepAdd=false;render()}};
    if(wkPick)return{run:function(){wkPick=false;render()}};
    if(slpPick)return{run:function(){slpPick=false;render()}};
    if(replan!==null)return{run:function(){replan=null;render()}};
    if(Object.keys(gHow).some(function(k){return gHow[k]}))return{run:function(){gHow={};render()}};
    if(view!==C.today)return{why:'today',run:function(){go(C.today)}};
    return null};
  render();
})();
