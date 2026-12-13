  // ---- الإعدادات › المساعد على التليفون: الفقاعة فوق التطبيقات، وويدجت الإحصائيات
  // حالة الفقاعة مصدرها التليفون نفسه (ممكن تتقفل من الإشعار)، فبنسألها كل ما الصفحة تتفتح
  var HB={native:false,perm:false,on:false};
  function hbH(){var N=window.YawmiNative;return N&&N.home&&N.isNative()?N.home:null}
  function hbRead(){var H=hbH();if(!H)return;H.bubbleStatus().then(function(r){if(!r||!r.ok)return;HB.native=true;HB.perm=!!r.perm;HB.on=!!r.on&&!!r.perm;if(ui.page==='phoneai')render()})}
  var WOPT=[['score','رقم النهارده'],['meals','الوجبات'],['block','البلوك الحالي والجاي'],['course','حصة الكورس'],['prayer','الصلاة الجاية']];
  function pPhoneAI(){head('المساعد على التليفون');var h='',on=HB.native&&HB.on;
    h+='<section class="card"><h2>الفقاعة</h2><label class="tgl" for="hb-on"><span>الفقاعة فوق كل التطبيقات<small>تدوس عليها تفتح الشات فوق أي شاشة</small></span><input class="switch" type="checkbox" id="hb-on"'+(on?' checked':'')+(HB.native?'':' disabled')+'></label>'
      +'<p class="hint">'+(!HB.native?'الفقاعة بتشتغل على التليفون بس.':on?'شغالة. بتحتاج إذن «الظهور فوق التطبيقات التانية»، وإشعار ثابت صغير. تقدر تخفيها مؤقتًا بسحبها على ✕.':'مقفولة. لما تشغّلها هتروح لإعدادات أندرويد تدي الإذن مرة واحدة.')+'</p>'
      +(ui.hbnote?'<div class="msg'+(ui.hbwarn?' warn':'')+'" role="status">'+esc(ui.hbnote)+'</div>':'')+'</section>';
    var W=st.widget||{},none=!WOPT.some(function(o){return W[o[0]]!==false});
    h+='<section class="card"><h2>ويدجت الإحصائيات</h2><p class="hint">اختار اللي يظهر فيها:</p>'
      +WOPT.map(function(o){return '<label class="tgl wck" for="w-'+o[0]+'"><span>'+o[1]+'</span><input type="checkbox" id="w-'+o[0]+'" data-set="widget.'+o[0]+'" data-rr="1" style="width:22px;height:22px;flex:none;accent-color:var(--accent);margin:0"'+(W[o[0]]!==false?' checked':'')+'></label>'}).join('')
      +(none?'<p class="hint warn">مفيش حاجة مختارة: الويدجت هتقول «اختار اللي يظهر من الإعدادات.»</p>':'')
      +(W.prayer!==false&&!(st.prayer&&st.prayer.on)?'<p class="hint">«الصلاة الجاية» بتظهر لما الصلاة تبقى شغالة من الإعدادات › الصلاة.</p>':'')
      +'<p class="hint">بتتحدّث لوحدها كل ما تعلّم على حاجة. دوسة على أي جزء تفتح شاشته.</p></section>';
    h+='<section class="card"><h2>إزاي تحط الويدجت</h2><p class="hint">دوس مطوّل على مكان فاضي في الشاشة الرئيسية، ثم «الأدوات» أو Widgets، ودوّر على «يومي». فيه: الشات (4×2)، والإحصائيات (4×2)، والرقم الصغير (2×2).</p>'
      +'<p class="hint">الويدجت مش بيقبل كتابة جواه (قاعدة من أندرويد). «اسأل…» بتفتح نافذة شات صغيرة فوق الشاشة الرئيسية من غير ما يفتح التطبيق كله.</p></section>';
    return h}
  function hbStart(){var H=hbH();if(!H)return;H.bubble({on:true}).then(function(r){HB.on=!!(r&&r.ok);keep(function(){ui.hbnote=HB.on?'الفقاعة اشتغلت':'ما قدرتش أشغّل الفقاعة.';ui.hbwarn=!HB.on})})}
  $('view').addEventListener('change',function(ev){if(ev.target.id!=='hb-on')return;var H=hbH();if(!H)return;
    if(!ev.target.checked){H.bubble({on:false}).then(function(){HB.on=false;keep(function(){ui.hbnote='';ui.hbwarn=false})});return}
    if(HB.perm)return hbStart();
    ev.target.checked=false;
    confirmDel('محتاج إذن من أندرويد','عشان الفقاعة تظهر فوق أي تطبيق، أندرويد محتاج إذن «الظهور فوق التطبيقات التانية». هتفتح لك شاشة الإذن، فعّله وارجع.',function(){ui.hbwait=true;H.askOverlay()},'افتح الإذن');
    var no=$('dlg-no');if(no)no.textContent='مش دلوقتي'});
  // راجع من شاشة الإذن بتاعة أندرويد
  document.addEventListener('visibilitychange',function(){if(document.hidden||!ui.hbwait)return;ui.hbwait=false;var H=hbH();if(!H)return;
    H.bubbleStatus().then(function(r){HB.perm=!!(r&&r.perm);if(HB.perm)hbStart();else keep(function(){ui.hbnote='من غير الإذن الفقاعة مش هتظهر';ui.hbwarn=true})})});
  if(location.hash==='#phoneai')setTimeout(function(){go('phoneai')},0);
