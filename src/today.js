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
  function left(i){return itemsOf(i).filter(function(o){return !o.x.opt&&!done(o.x)&&!has(rec.skip,o.x.id)})}
  function state(i){var rel=view<C.today?-1:(view>C.today?1:0),b=B[i].b,it=itemsOf(i).filter(function(o){return !o.x.opt}),l=left(i).length;
    var t=rel<0?'past':(rel>0?'next':(C.min>=b.e?'past':(C.min>=b.s?'now':'next')));
    if(t==='past'){var all=itemsOf(i),allDone=all.length&&all.every(function(o){return done(o.x)||has(rec.skip,o.x.id)});return (it.length&&!l)||(!it.length&&allDone)?'done':(l?'miss':'past')}return t}
  function nowIdx(){if(view!==C.today)return -1;for(var i=0;i<B.length;i++)if(C.min>=B[i].b.s&&C.min<B[i].b.e)return i;return -1}
  function targetOf(){var n=nowIdx();if(n>-1)return n;for(var i=0;i<B.length;i++)if(B[i].b.s>C.min)return i;return -1}
  function elapsed(id){var t=rec.timer[id];if(!t)return 0;return (t.acc||0)+(t.start?Date.now()-t.start:0)}
  function running(id){return !!(rec.timer[id]&&rec.timer[id].start)}
  function defOpen(i){return i===nowIdx()||(view===C.today&&!!B[i].b.timer&&running(B[i].b.id))}
  function stopAll(){var n=0,now=Date.now();Object.keys(rec.timer).forEach(function(k){var o=rec.timer[k];if(o&&o.start){o.acc=(o.acc||0)+now-o.start;o.start=0;n++}});return n}
  function timerOff(){try{window.parent.postMessage({yawmiTimer:{on:false}},'*')}catch(e){}}
  function toggleTimer(b){if(Y.closeStale())rec=Y.day(view);var tm=rec.timer[b.id]||{acc:0,start:0},now=Date.now();
    if(tm.start){tm.acc+=now-tm.start;tm.start=0}
    else{Object.keys(rec.timer).forEach(function(k){var o=rec.timer[k];if(k!==b.id&&o&&o.start){o.acc=(o.acc||0)+now-o.start;o.start=0}});tm.start=now}
    rec.timer[b.id]=tm;saveDay();tellTimer(b)}
  function tellTimer(b){var t=rec.timer[b.id];try{window.parent.postMessage({yawmiTimer:{on:!!(t&&t.start),name:b.n,day:view,id:b.id,since:t&&t.start?t.start-(t.acc||0):0,end:b.e}},'*')}catch(e){}}
  function score(){var all=[];B.forEach(function(o){o.items.forEach(function(x){all.push(x)})});var got=0,of=0,chips='',n=0,dn=0;
    S.marks.filter(function(m){return m.on}).forEach(function(m){var its=all.filter(function(x){return x.k===m.k});if(!its.length)return;
      var c=its.filter(done).length,tl=its.length;if(m.k==='prep'){var pd=prepDone();if(pd.n){c=pd.c;tl=pd.n}}var ok=c===tl;n++;if(ok)dn++;of+=m.p;got+=m.p*c/tl;
      chips+='<div class="chip'+(ok?' ok':'')+'">'+esc(m.n)+(tl>1?' '+c+' من '+tl:'')+'</div>'});
    return{chips:chips,n:n,dn:dn,s:of?Math.round(100*got/of):0}}

  var shown=view;
  function render(){S=Y.applyLook();C=Y.clock(S);if(C.today!==shown){if(view===shown)view=C.today;open={};replan=null;shown=C.today;Y.closeStale()}D=Y.dayItems(view,S);rec=D.rec;B=D.blocks;
    var d=toDate(view),rel=view<C.today?-1:(view>C.today?1:0),type=D.type,ni=nowIdx(),auto=type===Y.natural(view,S);
    $('dayname').textContent=DAYS[d.getDay()]+(rel===0?'':(view===shift(C.today,-1)?' (أمس)':(view===shift(C.today,1)?' (بكرة)':'')));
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
      }else{var nx=null;B.forEach(function(o){if(!nx&&o.b.s>C.min)nx=o.b});
        hero.innerHTML=nx?'<div class="hero-top"><small>فاصل</small><span class="left">بعد '+dur(nx.s-C.min)+'</span></div><h2>الجاي: '+esc(nx.n)+'</h2><p>يبدأ '+fmt(nx.s)+'</p>'
          :'<div class="hero-top"><small>خلص</small></div><h2>اليوم خلص</h2><p>اليوم الجديد يبدأ '+(S.dayEnd?'بعد '+fmt(S.dayEnd):'12 ص')+'.</p>';}
    }
    var sc=score();
    $('sum').innerHTML=sc.n?'<div class="sum-h"><h2>الرقم اليومي</h2><b>'+sc.s+' من 100</b></div><div class="bar"><i style="width:'+sc.s+'%"></i></div><div class="chips">'+sc.chips+'</div>'
      :'<div class="sum-h"><h2>الرقم اليومي</h2><b>–</b></div><p style="margin:0;font-size:13px">مفيش علامات في اليوم ده.</p>';
    var h='';
    if(!B.length)h='<li class="gap"><span></span><span class="rail"></span><span class="gtx">مفيش بلوكات لليوم ده. ضيفها من الإعدادات.</span></li>';
    B.forEach(function(o,i){var b=o.b;
      if(i&&b.s-B[i-1].b.e>0)h+='<li class="gap"><span></span><span class="rail"></span><span class="gtx">فاصل '+dur(b.s-B[i-1].b.e)+'</span></li>';
      var s=state(i),it=itemsOf(i),dn=it.filter(function(q){return done(q.x)}).length,missed=left(i),isOpen=open[b.id]!==undefined?open[b.id]:defOpen(i),bt=rel===0&&b.timer&&i!==ni,brun=bt&&running(b.id),bel=bt?elapsed(b.id):0;
      h+='<li class="st-'+s+'"><div class="tm"><b>'+fmt(b.s).split(' ')[0]+'</b>'+fmt(b.s).split(' ')[1]+'</div><span class="rail"><span class="dot">'+(s==='done'?'✓':(s==='miss'?'!':''))+'</span></span>'
        +'<div class="card bk"><button type="button" class="bk-h" data-open="'+b.id+'" aria-expanded="'+isOpen+'"><span class="t">'+esc(b.n)+'</span><span class="h">لحد '+fmt(b.e)+' · '+dur(b.e-b.s)+(brun?' · المؤقت شغال':'')+'</span>'
        +'<span class="c'+(it.length&&dn===it.length?' done':'')+'">'+(it.length?dn+' من '+it.length:'')+'</span></button>';
      if(isOpen&&bt)h+='<div class="timer bt"><b><span>مؤقت '+esc(b.n)+'</span><i class="tm-live" data-b="'+b.id+'" style="font-style:normal">'+hms(bel)+'</i></b>'
        +'<button type="button" class="btn'+(brun?'':' primary')+'" data-btimer="'+i+'">'+(brun?'إيقاف مؤقت':(bel?'كمّل':'ابدأ'))+'</button>'
        +'<button type="button" class="btn" data-btreset="'+i+'"'+(bel||brun?'':' disabled')+'>صفّر</button></div>';
      if(isOpen){h+='<ul class="items">';
        if(!it.length)h+='<li class="info">'+(b.rest?'راحة':'مفيش مهام في البلوك ده')+'</li>';
        it.forEach(function(q){var x=q.x,sk=has(rec.skip,x.id);
          h+='<li'+(sk?' class="skipd"':'')+'><label><input type="checkbox" data-id="'+esc(x.id)+'"'+(done(x)?' checked':'')+(rel>0?' disabled':'')+'><span><b class="tx">'+esc(x.t)+'</b>'
            +(x.d&&!(q.from&&x.id.indexOf('sup:')===0)?'<small>'+esc(x.d)+'</small>':'')+(q.from?'<em>منقولة من '+esc(q.from)+'</em>':'')+(sk?'<em>اتلغت النهارده</em>':'')+'</span></label>'+(x.k==='sleep'?sleepRow(x,b):'')+(x.k==='prep'?prepRow(x):'')+'</li>'});
        h+='</ul>'}
      if(s==='miss'){var tg2=targetOf();h+='<div class="miss"><div class="miss-row"><span>فاتك '+missed.length+(missed.length===1?' مهمة':' مهام')+'</span><button type="button" class="btn" data-replan="'+b.id+'">أعد التخطيط</button></div>';
        if(replan===b.id)h+='<div class="miss-opts"><button type="button" class="btn primary" data-move="'+i+'"'+(view===C.today&&tg2>-1?'':' disabled')+'>انقلهم لـ'+(view===C.today&&tg2>-1?esc(B[tg2].b.n):'بلوك جاي')+'</button><button type="button" class="btn" data-skip="'+i+'">الغيهم النهارده</button></div>';
        h+='</div>'}
      h+='</div></li>'});
    $('tl').innerHTML=h}

  document.querySelector('.body').addEventListener('click',function(ev){var t=ev.target.closest('button');if(!t)return;var d=t.dataset,i,b;if(d.slp){sleepAct(d.slp);return}if(d.prepadd){prepAdd=true;render();var e=$('prep-in');if(e)e.focus();return}if(d.prepdel){var st=Y.settings(),it=(st.prepList||[]).filter(function(q){return q.id===d.prepdel})[0];if(!it)return;Y.confirm('تشيل «'+esc(it.t)+'» من القايمة؟','هتختفي من قايمة التجهيز كل يوم. اللي اتعلم عليه قبل كده مش هيتأثر.',function(){var s2=Y.settings();s2.prepList=s2.prepList.filter(function(q){return q.id!==d.prepdel});Y.store(Y.K.set,s2);render()},'شيل');return}
    if(d.open!==undefined){var oi=-1;B.forEach(function(o,j){if(o.b.id===d.open)oi=j});var cur=open[d.open]!==undefined?open[d.open]:(oi>-1&&defOpen(oi));open[d.open]=!cur}
    else if(d.replan!==undefined){replan=replan===d.replan?null:d.replan}
    else if(d.move!==undefined){var tg=targetOf();if(tg<0)return;left(+d.move).forEach(function(q){rec.moved[q.x.id]=B[tg].b.id});open[B[tg].b.id]=true;replan=null;saveDay()}
    else if(d.skip!==undefined){left(+d.skip).forEach(function(q){if(!has(rec.skip,q.x.id))rec.skip.push(q.x.id)});replan=null;saveDay()}
    else if(d.timer!==undefined||d.btimer!==undefined){b=B[+(d.timer!==undefined?d.timer:d.btimer)].b;toggleTimer(b)}
    else if(d.treset!==undefined||d.btreset!==undefined){b=B[+(d.treset!==undefined?d.treset:d.btreset)].b;Y.confirm('تصفّر المؤقت؟','وقت «'+b.n+'» المتسجل النهارده هيتمسح.',function(){delete rec.timer[b.id];saveDay();tellTimer(b);render()},'صفّر');return}
    else if(t.id==='reset'){Y.confirm('تمسح علامات اليوم ده؟','كل علامات ومؤقتات يوم '+$('date').textContent+' هتتمسح، ومعاها اللي أكلته في اليوم ده.',function(){var r=Object.keys(rec.timer).some(function(k){return rec.timer[k]&&rec.timer[k].start});rec={};Y.saveDay(view,{});if(r)timerOff();render()},'امسح');return}
    else return;
    render()});
  $('tl').addEventListener('change',function(ev){var pid=ev.target.dataset.prep;if(pid){rec.prep=rec.prep||{};if(ev.target.checked)rec.prep[pid]=true;else delete rec.prep[pid];prepSync();saveDay();render();return}var id=ev.target.dataset.id;if(!id)return;var on=ev.target.checked,x=null;B.forEach(function(o){o.items.forEach(function(q){if(q.id===id)x=q})});
    if(x&&x.k==='prep'){var pl=Y.prepItems(view,S);rec.prep={};if(on)pl.items.forEach(function(q){rec.prep[q.id]=true});prepSync();saveDay();render();return}
    Y.setDone(rec,id,on);if(x&&x.k==='sleep'){var sb=null;B.forEach(function(o){o.items.forEach(function(q){if(q.id===id)sb=o.b})});if(on&&view===C.today&&sb&&C.min>=sb.e){Y.setDone(rec,id,false);rec.late=true;rec.bed=C.min}else if(on&&view===C.today&&sb&&C.min>=sb.s-60){rec.bed=C.min;delete rec.late}else if(!on){delete rec.bed;delete rec.late}}saveDay();render()});
  // النوم: الميعاد هو نهاية بلوك مهمة النوم. بعده النوم بيتسجل متأخر بساعته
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
  render();
})();
