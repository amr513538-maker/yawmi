  // ---- التموين: نظامين (طبخ كمية / تجهيز مكونات)، جلسات الأسبوع، هتطبخ إيه، التلاجة (3 لـ 4 أيام)، وقائمة الشراء
  var DNS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],FRESH=4,RAW=2;
  function pv(){return st.prov}
  function ck(f){return f&&+f.cook||0}
  function dnm(k){return DNS[Y.toDate(k).getDay()]}
  function dk(k){return dnm(k)+' '+Y.dmy(k)}
  function wd(k){return Y.toDate(k).getDay()}
  function nextWd(k,w,incl){var x=k;if(!incl)x=Y.addDays(x,1);while(wd(x)!==w)x=Y.addDays(x,1);return x}
  function prepBlock(){var b=Y.blocks('off',S).filter(function(x){return /تجهيز الأسبوع/.test(x.n)})[0];return b}
  // الجلسات: الجمعة بتغطي الجمعة لحد يوم قبل الجلسة التانية، والجلسة التانية بتغطي لحد الخميس
  function sessions(){var P=pv(),f1=nextWd(TODAY,5,true),out=[];
    if(P.sys==='batch'){var s2=nextWd(TODAY,1,true);
      out.push({k:f1,from:f1,to:Y.addDays(f1,3),n:1});out.push({k:s2,from:Y.addDays(s2,1),to:Y.addDays(s2,3),n:2})}
    else out.push({k:f1,from:f1,to:Y.addDays(f1,6),n:1});
    return out.sort(function(a,b){return a.k<b.k?-1:1})}
  function dayNeed(k,acc,filt){var t=Y.typeOf(k,S);st.meals.filter(function(m){return t==='off'?m.off:m.work}).forEach(function(m){optItems(m).forEach(function(q){var f=food(q[0]);if(f&&filt(f))acc[q[0]]=(acc[q[0]]||0)+q[1]})});return acc}
  function rangeNeed(a,b,filt){var acc={},k=a;while(k<=b){dayNeed(k,acc,filt);k=Y.addDays(k,1)}return acc}
  function nDays(a,b){return Math.round((Y.toDate(b)-Y.toDate(a))/864e5)+1}
  function plDay(n){return n===1?'يوم':(n===2?'يومين':(n<=10?n+' أيام':n+' يوم'))}
  function qty(id,n){var f=food(id);return n+' × '+esc(f.u)}
  function fridgeState(b){var age=Math.round((Y.toDate(TODAY)-Y.toDate(b.d))/864e5),left=FRESH-1-age,last=Y.addDays(b.d,FRESH-1);
    return age>FRESH-1?{c:'bad',t:'عدّى '+(age)+' أيام من الطبخ. ارميه، ما تاكلوش.',last:last}:(left===0?{c:'warn',t:'النهارده آخر يوم تاكل منه.',last:last}:{c:'ok',t:'كُله لحد '+dk(last)+' · فاضل '+plDay(left)+' بعد النهارده.',last:last})}
  function tabProv(){var P=pv(),h='',ss=sessions(),pb=prepBlock();
    h+='<section class="card"><h2>نظام التموين</h2><div class="sys2" role="group" aria-label="نظام التموين">'
      +[['batch','طبخ كمية','بتطبخ مرتين في الأسبوع وتقسّم في علب. الأيام العادية من غير طبخ.'],['prep','تجهيز مكونات','بتجهّز المكونات مرة في الأسبوع، وتطبخ كل يوم أكل بكرة طازة.']].map(function(x){return '<button type="button" data-act="psys" data-v="'+x[0]+'" aria-pressed="'+(P.sys===x[0])+'"><b>'+x[1]+'</b><small>'+x[2]+'</small></button>'}).join('')+'</div>'
      +'<p class="hint">الأكل المطبوخ يقعد في التلاجة من 3 لـ 4 أيام بس، والفراخ واللحمة النية يومين (وزارة الزراعة الأمريكية USDA).'+(P.sys==='batch'?' عشان كده الطبخ مرتين في الأسبوع.':'')+'</p></section>';
    // الجلسات
    h+='<section class="card"><h2>'+(P.sys==='batch'?'جلسات الطبخ':'يوم التجهيز')+'</h2><ul class="rows ses">'+ss.map(function(s,i){var nx=i===0;return '<li class="'+(nx?'nx':'')+'"><span><b>'+(nx?'الجاية: ':'')+dk(s.k)+'</b><small>'+(s.n===1&&pb?'بلوك «'+esc(pb.n)+'» '+Y.fmt(pb.s)+' · ':(s.n===2?'بالليل بعد الشغل · ':''))+(P.sys==='batch'?'بتغطي من '+dnm(s.from)+' لحد '+dnm(s.to)+' ('+plDay(nDays(s.from,s.to))+')':'تجهيز الأسبوع كله')+'</small></span></li>'}).join('')+'</ul>'
      +(P.sys==='batch'?'<p class="hint">ليه الاثنين؟ أكل الجمعة آخره الاثنين (يوم 4)، وأكل الاثنين آخره الخميس. أي يوم تاني يخلّي الأكل يعدّي 4 أيام.</p>'
        :'<p class="hint">كل يوم بالليل: اطبخ أكل بكرة من المكونات الجاهزة، وحطه في علب.</p>')+'</section>';
    // هتطبخ / هتجهّز إيه
    var s0=ss[0];
    if(P.sys==='batch'){var nd=rangeNeed(s0.from,s0.to,function(f){return ck(f)>0}),ids=Object.keys(nd),box=0,k=s0.from;
      while(k<=s0.to){var t=Y.typeOf(k,S);st.meals.filter(function(m){return t==='off'?m.off:m.work}).forEach(function(m){if(optItems(m).some(function(q){return ck(food(q[0]))>0}))box++});k=Y.addDays(k,1)}
      h+='<section class="card"><h2>هتطبخ إيه '+dnm(s0.k)+'</h2><p class="hint">من اختياراتك الحالية في الوجبات، لـ '+plDay(nDays(s0.from,s0.to))+'.</p>'+(ids.length?'<ul class="rows">'+ids.map(function(id){return '<li><span>'+esc(food(id).n)+(ck(food(id))===2?' <span class="tg2">نية</span>':'')+'</span><b>'+qty(id,nd[id])+'</b></li>'}).join('')+'</ul><div class="kv"><span>علب</span><b>'+(box===1?'علبة واحدة':(box===2?'علبتين':(box<=10?box+' علب':box+' علبة')))+'</b></div>'+(ids.some(function(id){return ck(food(id))===2})?'<p class="hint">الفراخ واللحمة النية: اشتريها قبل الطبخ بيومين بالكتير، أو حطها في الفريزر.</p>':''):'<p class="hint">مفيش أكلات بتتطبخ في اختياراتك.</p>')
        +'<button type="button" class="btn primary" data-act="cooked">طبخت النهارده</button><p class="hint">لما تدوس، الأكل ده بيتسجل في التلاجة بتاريخ النهارده.</p></section>'}
    else{var nd2=rangeNeed(s0.from,s0.to,function(f){return ck(f)>0}),ids2=Object.keys(nd2);
      h+='<section class="card"><h2>هتجهّز إيه '+dnm(s0.k)+'</h2><p class="hint">من اختياراتك الحالية، لأسبوع كامل.</p>'+(ids2.length?'<ul class="rows">'+ids2.map(function(id){var f=food(id),c=ck(f);return '<li class="pvi"><span><b>'+esc(f.n)+': '+qty(id,nd2[id])+'</b><small>'+(c===2?'قسّمها حصة لكل يوم في أكياس. حصص أول يومين في التلاجة، والباقي في الفريزر، وانقل حصة كل يوم للتلاجة من الليلة اللي قبلها.':'نقّي واغسل وقيس حصة كل يوم في علبة أو كيس.')+'</small></span></li>'}).join('')+'</ul>':'<p class="hint">مفيش أكلات بتتطبخ في اختياراتك.</p>')+'</section>'}
    // التلاجة
    var fr=st.fridge.slice().sort(function(a,b){return a.d<b.d?1:-1});
    h+='<section class="card"><h2>التلاجة</h2>'+(fr.length?'<ul class="rows fr">'+fr.map(function(b){var s=fridgeState(b);return '<li class="'+s.c+'"><span><b>اتطبخ '+dk(b.d)+'</b><small>'+b.items.map(function(q){var f=food(q[0]);return f?esc(f.n):''}).filter(Boolean).join('، ')+'</small><small class="st"><i aria-hidden="true">'+(s.c==='ok'?'✓':'!')+'</i>'+s.t+'</small></span><button type="button" class="btn'+(s.c==='bad'?' primary':'')+'" data-act="frdel" data-d="'+b.d+'">'+(s.c==='bad'?'رميته':'خلص')+'</button></li>'}).join('')+'</ul>'
      :'<p class="hint">مفيش أكل مطبوخ متسجل. '+(P.sys==='batch'?'بعد ما تطبخ، دوس «طبخت النهارده».':'في نظام تجهيز المكونات الأكل بيتطبخ يوم بيوم.')+'</p>')+'</section>';
    // الأكلات اللي بتتطبخ
    var cn=st.foods.filter(function(f){return ck(f)>0}).length;
    h+='<details class="card ckd"><summary><b>الأكلات اللي بتتطبخ</b><span class="hint">'+cn+' من '+st.foods.length+'</span></summary><p class="hint">اللي بتتطبخ بتدخل في جلسات الطبخ والتلاجة. الفراخ واللحمة النية ليها مدة أقصر.</p><ul class="rows">'+st.foods.map(function(f){return '<li><span>'+esc(f.n)+'</span><select class="field" data-ck="'+f.id+'" aria-label="'+esc(f.n)+': بتتطبخ؟">'+[[0,'مش بتتطبخ'],[1,'بتتطبخ'],[2,'فراخ أو لحمة نية']].map(function(x){return '<option value="'+x[0]+'"'+(ck(f)===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></li>'}).join('')+'</ul></details>';
    // قائمة الشراء (اتنقلت هنا)
    h+=shopCard();
    return h}
