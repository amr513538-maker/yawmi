  // ---- الإعدادات › المساعد: المزوّد والمفتاح (برّه النسخة الاحتياطية)، الموديل، الصوت، واللي عمله المساعد مع «ارجع فيه»
  var AIP={gemini:['Gemini من جوجل (فيه مجاني)','المفتاح من aistudio.google.com ← Get API key. المجاني ليه حد طلبات في اليوم، وجوجل ممكن تستخدم الرسايل في تحسين خدماتها.'],
    claude:['Claude من Anthropic (مدفوع)','المفتاح من console.anthropic.com، والدفع بالاستهلاك من رصيدك. حط حد صرف شهري من هناك.'],
    or:['OpenRouter (فيه موديلات مجانية)','المفتاح من openrouter.ai. الموديل المجاني بيختار لوحده من الموديلات المجانية، وليه حد طلبات في اليوم.']};
  var CLM=[['claude-opus-5-5','Claude Opus 5.5 (الأقوى)'],['claude-sonnet-5-5','Claude Sonnet 5.5 (أسرع وأرخص)'],['claude-haiku-5-5','Claude Haiku 5.5 (الأرخص)']];
  function aiT(ts){var d=new Date(ts),h=d.getHours(),p2=function(n){return ('0'+n).slice(-2)};return Y.dmy(d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()))+' '+(h%12||12)+':'+p2(d.getMinutes())+(h<12?' ص':' م')}
  function pAI(){head('المساعد');var A=window.YAI;if(!A)return '<section class="card"><p class="hint">المساعد مش متاح.</p></section>';
    var a=st.ai,p=a.prov,key=A.getKey(p),h='';
    h+='<section class="card"><h2>الخدمة</h2>'+gsel('اختار الخدمة','ai.prov',Object.keys(AIP).map(function(k){return[k,AIP[k][0]]}),1);
    if(p==='claude')h+=gsel('الموديل','ai.model.claude',CLM,1);
    if(p==='or')h+='<label class="f" for="ai-orm">الموديل<input class="field" id="ai-orm" dir="ltr" maxlength="80" value="'+esc(a.model.or||'')+'" placeholder="'+A.MODELS.or+'"></label><p class="hint">سيبه فاضي للمجاني. أي موديل آخره :free مجاني.</p>';
    h+='<form data-form="aikey" style="display:flex;flex-direction:column;gap:8px"><label class="f" for="ai-key">المفتاح<input class="field" id="ai-key" dir="ltr" type="'+(ui.aishow?'text':'password')+'" autocomplete="off" spellcheck="false" value="'+esc(ui.aikey!=null?ui.aikey:key)+'" placeholder="الصق المفتاح هنا"></label>'
      +'<div class="two2"><button type="submit" class="btn primary">احفظ المفتاح</button><button type="button" class="btn" data-act="aishow">'+(ui.aishow?'اخفي':'اظهر')+'</button></div>'
      +'<div class="two2"><button type="button" class="btn" data-act="aitest">جرّب المفتاح</button>'+(key?'<button type="button" class="btn del" data-act="aidel">امسح المفتاح</button>':'<span></span>')+'</div></form>'
      +(ui.ainote?'<div class="msg'+(ui.aiwarn?' warn':'')+'" role="status">'+esc(ui.ainote)+'</div>':'')
      +'<p class="hint">'+AIP[p][1]+'</p><p class="hint">المفتاح بيتحفظ على التليفون بس، في مكان لوحده: مش بيدخل في نسخة يومي الاحتياطية ولا في أي ملف تصدير. بس لو نسخ جوجل الاحتياطي للتليفون شغال، أندرويد ممكن ينسخ بيانات التطبيقات كلها ومعاها المفتاح لحسابك على جوجل.</p></section>';
    h+='<section class="card"><h2>الصوت والمرفقات</h2>'+gtg('ابعت لوحده لما أسكت<small>بعد ما تخلص كلام بالمايك، الرسالة بتتبعت من غير ما تدوس «ابعت»</small>','ai.auto')
      +'<p class="hint">🎤 تحويل كلامك لكتابة بيحصل على التليفون (عربي مصري)، والصوت نفسه مش بيتبعت. 🎙️ الفويس المسجّل بيتبعت كصوت. الملفات: صور، فيديو، فويسات، PDF، وWord وExcel وPowerPoint (بتتحول لنص على التليفون الأول). doc وxls القديمة: احفظها docx أو PDF. الصوت والفيديو مع Gemini بس.</p></section>';
    h+='<section class="card"><h2>بيتبعت إيه؟</h2><p class="hint">مع كل سؤال بيتبعت: رسالتك، والمرفقات لو فيه، والبيانات اللي المساعد بيطلبها من يومك عشان يجاوب (البلوكات، الأكل، الكورسات، التقدّم). ولو «جهات الاتصال» مفتوحة: أسامي وأرقام أقرب 5 نتايج للاسم اللي طلبته بس، مش كل جهات الاتصال. مفيش حاجة بتتبعت من غير ما تسأل، وأي تعديل بيستنى «نفّذ». الملفات الكبيرة اللي بتترفع لجوجل بتتمسح من عندهم بعد يومين، والمرفقات مش بتدخل النسخة الاحتياطية.</p></section>';
    h+=pCaps();
    var L=A.log(),q=norm(ui.aiq||''),list=L.filter(function(e){return !q||norm(e.h+' '+e.l).indexOf(q)>-1});
    h+='<section class="card"><h2>اللي عمله المساعد</h2>'+(L.length>5?'<input class="field" id="aiq" type="search" value="'+esc(ui.aiq||'')+'" placeholder="دوّر في التعديلات" aria-label="دوّر في تعديلات المساعد">':'');
    h+=L.length?(list.length?'<ul class="rows">'+list.slice(0,ui.aiall?50:10).map(function(e){return '<li class="aiw"><span>'+esc(e.h)+'<small>'+esc(e.l)+(e.l?' · ':'')+aiT(e.at)+(e.u?' · اترجع فيه':'')+(e.x?' · على التليفون':'')+'</small></span>'+(e.u||e.x?'':'<button type="button" class="btn" data-act="aiundo" data-id="'+esc(e.id)+'">ارجع فيه</button>')+'</li>'}).join('')+'</ul>'
      +(list.length>10?'<button type="button" class="btn" data-act="aiall">'+(ui.aiall?'اعرض آخر 10 بس':'عرض الكل ('+Y.plural(list.length,'تعديل واحد','تعديلين','تعديلات','تعديل')+')')+'</button>':''):'<p class="hint">مفيش تعديل فيه «'+esc(ui.aiq)+'».</p>')
      :'<p class="hint">لسه ما عملش أي تعديل.</p>';
    return h+'<p class="hint">بيتحفظ آخر 50 تعديل.</p></section>'}
  // ---- المساعد والتليفون (المستوى 2): مفتاح لكل حاجة في st.ai.phone، وجنبه حالة إذن التليفون نفسه
  var PCAP=[['cal','📅','التقويم','يقرا مواعيدك عشان يرتّب يومك، ويضيف موعد بنفسه بعد ما تأكد.','calendar'],
    ['contacts','👥','جهات الاتصال','يدوّر على الاسم اللي تقوله، حتى لو قلت أسامي قريبة منه، ويسألك «تقصد مين؟». قراية بس: ما بيعدّلش ولا بيمسح.','contacts'],
    ['call','📞','المكالمات','يتصل بنفسه بعد ما تأكد: مكالمة عادية أو واتساب، وبيسألك على أنهي رقم. محتاج «جهات الاتصال» كمان.','call'],
    ['sms','💬','الرسايل','يبعت الرسالة بنفسه بعد ما تأكد: SMS بتتبعت على طول، وواتساب بتتفتح جاهزة وتدوس «إرسال». ما بيقراش رسايلك. محتاج «جهات الاتصال» كمان.','sms'],
    ['alarm','⏰','المنبه والمؤقت','يظبط المنبه أو المؤقت بنفسه بعد ما تأكد.',''],
    ['health','❤️','Health Connect','الخطوات والنوم والوزن من ساعتك أو تطبيقات الصحة. قراية بس.','health'],
    ['usage','📱','وقت الاستخدام','كام دقيقة على كل تطبيق النهارده. بيتفتح من إعدادات التليفون.','usage'],
    ['dev','🔋','البطارية والمساحة','نسبة الشحن والمساحة الفاضية.','']];
  var PS={native:false,s:{},wait:null};
  // صفحة الإعدادات جوه إطار: الجزء الأصلي (native.js) متحمّل في الصفحة الأم بس
  function natN(){var N=window.YawmiNative;if(!N)try{N=window.parent.YawmiNative}catch(e){}return N&&N.isNative&&N.isNative()?N:null}
  function psN(){var N=natN();return N&&N.phone?N.phone:null}
  // التقويم: القراية والإضافة إذنين، واللي كان سامح بالقراية بس قبل التحديث بيفضل يقرا
  function pst(c){var s=PS.s;if(c[0]!=='cal')return s[c[4]];return s.calendar==='granted'&&s.calendarWrite==='granted'?'granted':s.calendar==='granted'?'read':'denied'}
  function psRead(){var F=psN();if(!F)return;F.status().then(function(r){if(!r||!r.ok)return;PS.native=true;PS.s=r;if(ui.page==='ai')render()})}
  (function(){if(document.getElementById('cap-css'))return;var c=document.createElement('style');c.id='cap-css';
    c.textContent='.cap{border-top:1px solid var(--line);padding:10px 0}.cap:first-of-type{border-top:0}.cap-h{display:flex;align-items:center;gap:10px;min-height:44px}.cap-h .ic{font-size:22px;width:30px;text-align:center;flex:none}.cap-h .tx{flex:1}.cap-h b{display:block}.cap-h small{color:var(--muted);font-size:13px;display:block;line-height:1.45}'
      +'.chip{display:inline-block;font-size:12px;border-radius:999px;padding:1px 9px;margin-top:4px;border:1px solid var(--line);color:var(--muted)}.chip.ok{border-color:var(--accent);color:var(--accent);font-weight:700}.chip.no{border-color:var(--now);color:var(--now);font-weight:700}.cap-b{margin:6px 40px 0 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center}';
    document.head.appendChild(c)})();
  function pCaps(){var P=st.ai.phone||{},h='<section class="card"><h2>المساعد والتليفون</h2><p class="hint">اختار المساعد يوصل لإيه. كله مقفول لحد ما تفتحه، وتقدر تقفله في أي وقت. البيانات بتتقري لما تسأل بس، وأي فعل (منبه، موعد، مكالمة، رسالة) بيسألك عليه الأول.</p>';
    if(!PS.native)h+='<p class="hint">ده بيشتغل على التليفون بس.</p>';
    PCAP.forEach(function(c){var on=!!P[c[0]],ps=pst(c),need=PS.native&&c[4]&&ps!=='granted'&&ps!=='unsupported',chip='';
      if(PS.native)chip=!c[4]?'<span class="chip ok">مش محتاج إذن</span>':ps==='unsupported'?'<span class="chip no">التليفون ده ما بيدعمهاش</span>':ps==='granted'?'<span class="chip ok">مسموح في التليفون</span>':ps==='read'?'<span class="chip no">القراية مسموحة، الإضافة لأ</span>':'<span class="chip no">لسه مش مسموح</span>';
      h+='<div class="cap"><label class="cap-h" for="g-ai.phone.'+c[0]+'"><span class="ic" aria-hidden="true">'+c[1]+'</span><span class="tx"><b>'+c[2]+'</b><small>'+c[3]+'</small>'+chip+'</span><input class="switch" type="checkbox" id="g-ai.phone.'+c[0]+'" data-cap="'+c[0]+'"'+(on?' checked':'')+'></label>';
      if(on&&need)h+='<div class="cap-b"><span class="hint" style="margin:0">مفتوح هنا بس التليفون لسه ما سمحش.</span><button type="button" class="btn primary" data-act="capask" data-cap="'+c[0]+'">'+(c[0]==='usage'?'افتح إعدادات التليفون':'اسمح')+'</button></div>';
      if(on&&(c[0]==='call'||c[0]==='sms')&&!P.contacts)h+='<p class="hint warn" style="margin:6px 40px 0 0">افتح «جهات الاتصال» كمان، عشان يعرف يوصل للاسم.</p>';
      h+='</div>'});
    if(PS.native&&PS.s.whatsapp===false&&(P.call||P.sms))h+='<p class="hint">واتساب مش متسطّب على التليفون، فالمكالمات والرسايل هتبقى عادية بس.</p>';
    return h+(ui.capnote?'<div class="msg'+(ui.capwarn?' warn':'')+'" role="status">'+esc(ui.capnote)+'</div>':'')
      +'<p class="hint">📍 الموقع والكاميرا والمايك ليهم إذن لوحدهم وقت ما تستخدمهم (الصلاة، 📎، 🎤).</p><p class="hint">لو قفلت حاجة هنا، المساعد مش هيقدر يطلبها حتى لو التليفون سامح. ولو عايز تشيل الإذن من التليفون نفسه: إعدادات التليفون › التطبيقات › يومي.</p></section>'}
  function capAsk(c){var F=psN(),cap=PCAP.filter(function(x){return x[0]===c})[0];if(!F||!cap||!cap[4])return;
    if(c==='usage')PS.wait=c;
    F.ask({what:cap[4]}).then(function(r){if(c==='usage'){if(!r||!r.ok){PS.wait=null;keep(function(){ui.capnote='ما قدرتش أفتح إعدادات التليفون. افتحها من: الإعدادات › التطبيقات › الوصول الخاص › الوصول لبيانات الاستخدام.';ui.capwarn=true})}else keep(function(){});return}
      var ok=r&&r.ok&&r.state==='granted';if(r&&r.ok&&r.state&&c!=='cal')PS.s[cap[4]]=r.state;
      keep(function(){ui.capnote=ok?'تمام، اتسمح.':r&&r.state==='unsupported'?'التليفون ده ما بيدعمش Health Connect.':'التليفون رفض. تقدر تسمح بعدين من إعدادات التليفون › التطبيقات › يومي.'+(c==='sms'?' ولو أندرويد قال «إعداد مقيّد»: إعدادات التليفون › التطبيقات › يومي › ⋮ › «السماح بالإعدادات المقيّدة»، وبعدين دوس «اسمح» تاني.':'');ui.capwarn=!ok});psRead()})}
  $('view').addEventListener('change',function(ev){var c=ev.target.dataset&&ev.target.dataset.cap;if(!c||ev.target.tagName!=='INPUT')return;
    if(!st.ai.phone||typeof st.ai.phone!=='object')st.ai.phone={};st.ai.phone[c]=ev.target.checked;save();ui.capnote='';
    var cap=PCAP.filter(function(x){return x[0]===c})[0],ps=pst(cap);
    if(ev.target.checked&&PS.native&&cap[4]&&ps!=='granted'&&ps!=='unsupported')return capAsk(c);keep(function(){})});
  $('view').addEventListener('click',function(ev){var b=ev.target.closest('[data-act=capask]');if(b)capAsk(b.dataset.cap)});
  // راجع من صفحة «الوصول لبيانات الاستخدام»
  document.addEventListener('visibilitychange',function(){if(document.hidden)return;if(ui.page==='ai')psRead();if(PS.wait){var w=PS.wait;PS.wait=null;var F=psN();if(!F)return;
    F.status().then(function(r){if(!r||!r.ok)return;PS.s=r;keep(function(){var ok=r.usage==='granted';ui.capnote=ok?'تمام، اتسمح.':'لسه مقفول. تقدر تفتحه بعدين من نفس الزرار.';ui.capwarn=!ok})})}});
  $('view').addEventListener('submit',function(ev){if(ev.target.dataset.form!=='aikey')return;ev.preventDefault();var v=$('ai-key').value.trim();
    if(!v){keep(function(){ui.ainote='الصق المفتاح الأول.';ui.aiwarn=true});return}window.YAI.setKey(st.ai.prov,v);keep(function(){ui.aikey=null;ui.ainote='اتحفظ المفتاح. دوس «جرّب المفتاح» تتأكد إنه شغال.';ui.aiwarn=false})});
  $('view').addEventListener('click',function(ev){var b=ev.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,A=window.YAI;
    if(a==='aishow')keep(function(){ui.aishow=!ui.aishow});
    else if(a==='aiall')keep(function(){ui.aiall=!ui.aiall});
    else if(a==='aidel')confirmDel('تمسح المفتاح؟','المساعد هيقف لحد ما تحط مفتاح تاني.',function(){A.setKey(st.ai.prov,'');ui.aikey=null;ui.ainote='اتمسح المفتاح.';ui.aiwarn=false},'امسح');
    else if(a==='aitest'){b.disabled=true;b.textContent='بيجرّب…';var kv=$('ai-key')?$('ai-key').value.trim():'';A.test(st.ai.prov,kv||undefined).then(function(){keep(function(){ui.ainote='✓ المفتاح شغال.';ui.aiwarn=false})},function(e){keep(function(){ui.ainote=(e&&e.message)||'المفتاح مش شغال.';ui.aiwarn=true})})}
    else if(a==='aiundo'){var id=b.dataset.id,run=function(force){var r=A.undo(id,force);if(r==='changed'){confirmDel('ترجع فيه؟','البيانات دي اتغيرت تاني بعد ما المساعد عدّلها. لو رجعت فيه، اللي المساعد عمله بس هو اللي هيتشال.',function(){run(true)},'ارجع فيه');return}
      st=Y.settings();keep(function(){ui.ainote=r==='ok'?'اترجع فيه.':'التعديل ده اترجع فيه قبل كده أو مش موجود في السجل.';ui.aiwarn=false})};
      confirmDel('ترجع في التعديل ده؟','هيرجع الجزء اللي المساعد عمله بس.',function(){run(false)},'ارجع فيه')}});
  $('view').addEventListener('input',function(ev){if(ev.target.id==='ai-key'){ui.aikey=ev.target.value;return}if(ev.target.id==='aiq'){ui.aiq=ev.target.value;var p=ev.target.selectionStart;render();var x=$('aiq');if(x){x.focus();try{x.setSelectionRange(p,p)}catch(e){}}}});
  $('view').addEventListener('change',function(ev){if(ev.target.id==='g-ai.prov')ui.aikey=null;if(ev.target.id==='ai-orm'){st.ai.model.or=ev.target.value.trim();save()}});
  // المساعد ممكن يغيّر حاجات وإنت فاتح الإعدادات: نقرا الإعدادات من التخزين تاني عشان أي حفظ بعدها ما يمسحش تعديله
  window.addEventListener('message',function(ev){if(ev.data&&ev.data.yawmiRefresh){st=Y.settings();render()}});
  if(location.hash==='#ai')setTimeout(function(){go('ai')},0);
