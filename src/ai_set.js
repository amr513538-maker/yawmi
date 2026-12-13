  // ---- الإعدادات › المساعد: المزوّد والمفتاح (برّه النسخة الاحتياطية)، الموديل، الصوت، واللي عمله المساعد مع «ارجع فيه»
  var AIP={gemini:['Gemini من جوجل (فيه مجاني)','المفتاح من aistudio.google.com ← Get API key. المجاني ليه حد طلبات في اليوم، وجوجل ممكن تستخدم الرسايل في تحسين خدماتها.'],
    claude:['Claude من Anthropic (مدفوع)','المفتاح من console.anthropic.com، والدفع بالاستهلاك من رصيدك. حط حد صرف شهري من هناك.'],
    local:['على التليفون (مجاني، من غير نت)','مجاني بالكامل، من غير نت ومن غير مفتاح. رسايلك ما بتخرجش من التليفون.'],
    or:['OpenRouter (فيه موديلات مجانية)','المفتاح من openrouter.ai. الموديل المجاني بيختار لوحده من الموديلات المجانية، وليه حد طلبات في اليوم.']};
  var CLM=[['claude-opus-5-5','Claude Opus 5.5 (الأقوى)'],['claude-sonnet-5-5','Claude Sonnet 5.5 (أسرع وأرخص)'],['claude-haiku-5-5','Claude Haiku 5.5 (الأرخص)']];
  function aiT(ts){var d=new Date(ts),h=d.getHours(),p2=function(n){return ('0'+n).slice(-2)};return Y.dmy(d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()))+' '+(h%12||12)+':'+p2(d.getMinutes())+(h<12?' ص':' م')}
  function pAI(){head('المساعد');var A=window.YAI;if(!A)return '<section class="card"><p class="hint">المساعد مش متاح.</p></section>';
    var a=st.ai,p=a.prov,key=A.getKey(p),h='';
    h+='<section class="card"><h2>الخدمة</h2>'+gsel('اختار الخدمة','ai.prov',Object.keys(AIP).map(function(k){return[k,AIP[k][0]]}),1);
    if(p==='claude')h+=gsel('الموديل','ai.model.claude',CLM,1);
    if(p==='or')h+='<label class="f" for="ai-orm">الموديل<input class="field" id="ai-orm" dir="ltr" maxlength="80" value="'+esc(a.model.or||'')+'" placeholder="'+A.MODELS.or+'"></label><p class="hint">سيبه فاضي للمجاني. أي موديل آخره :free مجاني.</p>';
    if(p==='local')h+='</section>'+pLocal();else{
    h+='<form data-form="aikey" style="display:flex;flex-direction:column;gap:8px"><label class="f" for="ai-key">المفتاح<input class="field" id="ai-key" dir="ltr" type="'+(ui.aishow?'text':'password')+'" autocomplete="off" spellcheck="false" value="'+esc(ui.aikey!=null?ui.aikey:key)+'" placeholder="الصق المفتاح هنا"></label>'
      +'<div class="two2"><button type="submit" class="btn primary">احفظ المفتاح</button><button type="button" class="btn" data-act="aishow">'+(ui.aishow?'اخفي':'اظهر')+'</button></div>'
      +'<div class="two2"><button type="button" class="btn" data-act="aitest">جرّب المفتاح</button>'+(key?'<button type="button" class="btn del" data-act="aidel">امسح المفتاح</button>':'<span></span>')+'</div></form>'
      +(ui.ainote?'<div class="msg'+(ui.aiwarn?' warn':'')+'" role="status">'+esc(ui.ainote)+'</div>':'')
      +'<p class="hint">'+AIP[p][1]+'</p><p class="hint">المفتاح بيتحفظ على التليفون بس، في مكان لوحده: مش بيدخل في نسخة يومي الاحتياطية ولا في أي ملف تصدير. بس لو نسخ جوجل الاحتياطي للتليفون شغال، أندرويد ممكن ينسخ بيانات التطبيقات كلها ومعاها المفتاح لحسابك على جوجل.</p></section>';
    }
    if(p!=='local')h+='<section class="card"><h2>لو مفيش نت</h2>'+gtg('يرد الموديل اللي على التليفون<small>'+(A.localReady&&A.localReady()?'الرد بيبقى أبطأ وبيرد على الأسئلة بس، ولما النت يرجع المحادثة بتكمّل عادي.':'لازم تحمّل الموديل الأول: اختار «على التليفون» من الخدمة وحمّله، وبعدين ارجع للخدمة دي.')+'</small>','ai.offLocal')+'</section>';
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
  $('view').addEventListener('change',function(ev){if(ev.target.id==='g-ai.prov'){ui.aikey=null;LS.r=null;LS.msg=''}if(ev.target.id==='ai-orm'){st.ai.model.or=ev.target.value.trim();save()}});
  // المساعد ممكن يغيّر حاجات وإنت فاتح الإعدادات: نقرا الإعدادات من التخزين تاني عشان أي حفظ بعدها ما يمسحش تعديله
  window.addEventListener('message',function(ev){if(ev.data&&ev.data.yawmiRefresh){st=Y.settings();render()}});
  // ---- الموديل على التليفون (Gemma 4): اختيار، تحميل بإشعار، قياس السرعة، مسح بتأكيد
  var LS={r:null,busy:false,msg:'',warn:false,wifi:false,sp:null,poll:null};
  function lN(){var N=natN();return N&&N.local?N.local:null}
  function gb(b){return (Math.round((+b||0)/1e7)/100).toFixed(2)}
  (function(){if(document.getElementById('loc-css'))return;var c=document.createElement('style');c.id='loc-css';
    c.textContent='.lopt{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:12px;padding:10px;margin-top:8px;cursor:pointer}.lopt input{margin-top:4px;width:18px;height:18px;accent-color:var(--accent);flex:none}.lopt b{display:block}.lopt small{display:block;color:var(--muted);font-size:12.5px}.lopt.sel{border-color:var(--accent)}'
      +'.ltag{display:inline-block;font-size:11px;border:1px solid var(--accent);color:var(--accent);border-radius:999px;padding:0 8px;margin-inline-start:6px;font-weight:700}'
      +'.lbar{height:10px;background:var(--line);border-radius:999px;overflow:hidden;margin:10px 0 4px}.lbar i{display:block;height:100%;background:var(--accent)}.lrow{display:flex;justify-content:space-between;gap:8px;font-size:14px;padding:6px 0;border-top:1px solid var(--line)}.lrow:first-child{border-top:0}';
    document.head.appendChild(c)})();
  // حالة التحميل بتتحدّث كل ثانية وهو شغال (أو أول ما تفتح الصفحة)
  function lRead(){var L=lN();if(!L)return;L.status().then(function(r){if(!r||!r.ok)return;var old=LS.r;LS.r=r;var A=window.YAI;
    Object.keys(r.models||{}).forEach(function(k){var m=r.models[k];if(A)A.lsave(k,{have:!!m.have,tps:m.tps,be:m.backend,at:m.at})});
    var id=lId(),m=r.models&&r.models[id],now=Date.now();
    if(m&&(m.state==='dl'||m.state==='retry')){if(LS.sp&&LS.sp.id===id&&m.done>LS.sp.b){var v=(m.done-LS.sp.b)/((now-LS.sp.t)/1000);LS.sp.v=LS.sp.v?LS.sp.v*0.7+v*0.3:v}if(!LS.sp||LS.sp.id!==id||now-LS.sp.t>3000)LS.sp={id:id,b:m.done,t:now,v:LS.sp&&LS.sp.id===id?LS.sp.v:0}}else LS.sp=null;
    var live=m&&['dl','retry','check'].indexOf(m.state)>-1;if(live&&!LS.poll)LS.poll=setInterval(function(){if(ui.page!=='ai'||st.ai.prov!=='local'){clearInterval(LS.poll);LS.poll=null;return}lRead()},1000);
    if(!live&&LS.poll){clearInterval(LS.poll);LS.poll=null}
    if(ui.page==='ai'&&JSON.stringify(old)!==JSON.stringify(r))keep(function(){})})}
  function lId(){var m=st.ai.model&&st.ai.model.local;return m==='e2b'?'e2b':'e4b'}
  function pLocal(){var L=lN(),id=lId(),r=LS.r,m=r&&r.models?r.models[id]:null,h='<section class="card"><h2>الموديل على التليفون</h2>';
    [['e4b','Gemma 4 E4B','3.66 جيجا · أذكى · محتاج رامات 8 جيجا أو أكتر',1],['e2b','Gemma 4 E2B','2.59 جيجا · أسرع وأخف · أضعف شوية',0]].forEach(function(x){var on=x[0]===id,mm=r&&r.models?r.models[x[0]]:null;
      h+='<label class="lopt'+(on?' sel':'')+'"><input type="radio" name="lm" data-lm="'+x[0]+'"'+(on?' checked':'')+'><span><b>'+x[1]+(x[3]?'<span class="ltag">مقترح</span>':'')+(mm&&mm.have?'<span class="ltag">متحمّل</span>':'')+'</b><small>'+x[2]+'</small></span></label>'});
    if(!L){if(!LS.r)h+='<p class="hint" style="margin-top:10px">التحميل والتشغيل بيحصلوا في تطبيق يومي على التليفون الأندرويد بس.</p>';return h+lMsg()+'</section>'+lTrial()}
    if(!r){lRead();return h+'<p class="hint" style="margin-top:10px">بيشوف حالة الموديل…</p></section>'+lTrial()}
    var tot=m?m.total:0,done=m?m.done:0,pct=tot?Math.floor(done*100/tot):0,other=r.downloading&&r.downloading!==id;
    if(m&&m.have){h+='<div class="msg" style="margin-top:10px">✓ الموديل جاهز على التليفون.</div><div style="margin-top:6px"><div class="lrow"><span>الموديل</span><b>'+(id==='e2b'?'Gemma 4 E2B':'Gemma 4 E4B')+'</b></div><div class="lrow"><span>المساحة</span><b>'+gb(tot)+' جيجا</b></div>'
        +(m.at?'<div class="lrow"><span>اتحمّل يوم</span><b>'+aiT(m.at).split(' ')[0]+'</b></div>':'')
        +'<div class="lrow"><span>السرعة على تليفونك</span><b>'+(m.tps?(Math.round(m.tps*10)/10)+' كلمة في الثانية تقريبًا':'لسه ما اتقاستش')+'</b></div>'
        +(m.backend?'<div class="lrow"><span>شغال على</span><b>'+(m.backend==='gpu'?'كارت الشاشة':'المعالج')+'</b></div>':'')+'</div>'
        +'<div class="two2"><button type="button" class="btn" data-act="lbench"'+(LS.busy?' disabled':'')+'>'+(LS.busy==='bench'?'بيقيس… (أول مرة بتاخد وقت)':'⚡ قيس السرعة')+'</button><button type="button" class="btn del" data-act="ldel"'+(LS.busy?' disabled':'')+'>🗑 امسح الموديل</button></div>'}
    else if(m&&['dl','retry','check'].indexOf(m.state)>-1){var sp=LS.sp&&LS.sp.v>0?LS.sp.v:0,eta=sp?Math.ceil((tot-done)/sp/60):0;
      h+='<div class="lbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div><div class="lrow"><span>'+pct+'%</span><span>'+gb(done)+' من '+gb(tot)+' جيجا</span></div>'
        +(m.state==='check'?'<p class="hint">بيتأكد إن الملف سليم…</p>':m.state==='retry'?'<p class="hint">النت فصل… بيحاول تاني لوحده.</p>':'<div class="lrow"><span>الوقت الباقي</span><span>'+(eta?'حوالي '+Y.plural(eta,'دقيقة','دقيقتين','دقايق','دقيقة'):'بيحسب…')+'</span></div>')
        +(m.state==='check'?'':'<div class="two2"><button type="button" class="btn" data-act="lpause">⏸ وقّف مؤقت</button><button type="button" class="btn del" data-act="lcancel">✕ الغي</button></div>')}
    else if(m&&m.state==='paused'){h+='<div class="lbar"><i style="width:'+pct+'%"></i></div><div class="lrow"><span>واقف مؤقت عند '+pct+'%</span><span>'+gb(done)+' من '+gb(tot)+' جيجا</span></div>'
        +'<div class="two2"><button type="button" class="btn primary" data-act="ldl"'+(other?' disabled':'')+'>▶ كمّل</button><button type="button" class="btn del" data-act="lcancel">✕ الغي</button></div>'}
    else if(m&&m.state==='fail'){h+='<div class="msg warn" style="margin-top:10px">التحميل وقف'+(done?' عند '+pct+'%':'')+'.<br>السبب: '+esc(m.err||'مش معروف')+(done?'<br>اللي اتحمّل محفوظ، ومش هيتحمّل تاني من الأول.':'')+'</div>'
        +'<button type="button" class="btn primary" data-act="ldl" style="margin-top:10px;width:100%"'+(other?' disabled':'')+'>↻ كمّل التحميل</button>'}
    else{h+='<div style="margin-top:10px"><div class="lrow"><span>المساحة الفاضية على التليفون</span><b>'+gb(r.free)+' جيجا</b></div><div class="lrow"><span>هيحتاج</span><b>'+gb(tot)+' جيجا</b></div></div>'
        +'<button type="button" class="btn primary" data-act="ldl" style="margin-top:10px;width:100%"'+(other?' disabled':'')+'>⬇ حمّل الموديل</button>'
        +'<p class="hint" style="margin-top:8px">بيتحمّل مرة واحدة بس من Hugging Face (المصدر الرسمي للموديل)، وبعدها بيشتغل من غير نت. التحميل بيكمّل لو قفلت التطبيق، وبيظهر في الإشعارات.</p>'}
    if(other)h+='<p class="hint">فيه موديل تاني بيتحمّل دلوقتي. استنى لحد ما يخلص أو الغيه.</p>';
    if(LS.wifi)h+='<div class="msg warn" style="margin-top:10px">إنت مش على واي فاي.<br>التحميل '+gb(tot)+' جيجا هياكل من باقة الموبايل.<div class="two2" style="margin-top:8px"><button type="button" class="btn" data-act="lwait">استنى الواي فاي</button><button type="button" class="btn" data-act="lany">حمّل برضه</button></div></div>';
    return h+lMsg()+'</section>'+lTrial()}
  function lMsg(){return LS.msg?'<div class="msg'+(LS.warn?' warn':'')+'" role="status" style="margin-top:10px">'+esc(LS.msg)+'</div>':''}
  function lTrial(){return '<section class="card"><h2>في التجربة دي</h2><div class="lrow"><span>الشات والأسئلة</span><b style="color:var(--accent)">✓ شغال</b></div><div class="lrow"><span>الأدوات (مكالمات، واتساب، مهام، تعديل يومك)</span><span>بعدين</span></div><div class="lrow"><span>الصور والصوت</span><span>بعدين</span></div>'
    +'<p class="hint" style="margin-top:8px">لو طلبت حاجة محتاجة أداة وإنت على «على التليفون»، المساعد هيقولك إنها لسه مش متاحة، ولو فيه مفتاح Gemini هيعرض يبعتها ليه المرة دي.</p><p class="hint">🎤 تحويل كلامك لكتابة بيحصل على التليفون نفسه.</p></section>'}
  function lDl(any){var L=lN(),id=lId();if(!L)return;LS.msg='';LS.warn=false;
    if(any)LS.anyOk=true;if(!LS.anyOk&&LS.r&&LS.r.metered){keep(function(){LS.wifi=true});return}LS.wifi=false;
    L.download({m:id}).then(function(x){if(x&&x.ok){LS.sp=null;lRead();return}
      keep(function(){LS.warn=true;LS.msg=x&&x.code==='NO_SPACE'?'المساحة مش كفاية: الفاضي '+gb(LS.r&&LS.r.free)+' جيجا، والموديل محتاج حوالي '+gb((LS.r&&LS.r.models[id].total)||0)+' جيجا. فضّي مساحة'+(id==='e4b'?' أو اختار E2B (2.59 جيجا).':'.'):x&&x.code==='BUSY'?'فيه موديل تاني بيتحمّل دلوقتي.':'ما قدرتش أبدأ التحميل: '+((x&&x.error)||'')})})}
  $('view').addEventListener('change',function(ev){var t=ev.target;if(!t.dataset||!t.dataset.lm)return;if(!st.ai.model||typeof st.ai.model!=='object')st.ai.model={};st.ai.model.local=t.dataset.lm;save();LS.msg='';LS.wifi=false;LS.sp=null;keep(function(){});lRead()});
  $('view').addEventListener('click',function(ev){var b=ev.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,L=lN(),id=lId();if(a.charAt(0)!=='l'||!L)return;
    if(a==='ldl')lDl(false);else if(a==='lany')lDl(true);else if(a==='lwait')keep(function(){LS.wifi=false;LS.msg='تمام. افتح الصفحة دي تاني لما تبقى على واي فاي ودوس «حمّل الموديل».';LS.warn=false});
    else if(a==='lpause')L.pause().then(function(){setTimeout(lRead,800)});
    else if(a==='lcancel')confirmDel('تلغي التحميل؟','اللي اتحمّل لحد دلوقتي هيتمسح، ولو حبيت تحمّله تاني هيبدأ من الأول.',function(){L.cancel({m:id}).then(function(){setTimeout(lRead,800)})},'الغي التحميل');
    else if(a==='ldel'){var mm=LS.r&&LS.r.models[id];confirmDel('تمسح الموديل؟','هيفضى '+gb(mm&&mm.total)+' جيجا. لو حبيت ترجعه هتحتاج تحمّله تاني.',function(){LS.busy='del';L.remove({m:id}).then(function(x){LS.busy=false;var A=window.YAI;if(A)A.lsave(id,{have:false});LS.msg=x&&x.ok?'اتمسح الموديل.':'ما قدرتش أمسحه: '+((x&&x.error)||'');LS.warn=!(x&&x.ok);lRead();keep(function(){})})},'امسح')}
    else if(a==='lbench'){LS.busy='bench';keep(function(){LS.msg='';});L.bench({m:id}).then(function(x){LS.busy=false;if(x&&x.ok)LS.msg='السرعة: حوالي '+(Math.round(x.tps*10)/10)+' كلمة في الثانية على '+(x.backend==='gpu'?'كارت الشاشة':'المعالج')+'، وأول كلمة بعد '+(Math.round(x.first*10)/10)+' ثانية.';else{LS.msg=x&&x.code==='NO_MEMORY'?'التليفون ما فيهوش ذاكرة فاضية كفاية دلوقتي. اقفل تطبيقات تانية وجرّب تاني.':'ما قدرتش أشغّل الموديل: '+((x&&x.error)||'');LS.warn=true}if(x&&x.ok)LS.warn=false;lRead();keep(function(){})})}});
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&ui.page==='ai'&&st.ai.prov==='local')lRead()});
  if(location.hash==='#ai')setTimeout(function(){go('ai')},0);
