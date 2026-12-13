  // ---- الإعدادات › المساعد: المزوّد والمفتاح (برّه النسخة الاحتياطية)، الموديل، الصوت، واللي عمله المساعد مع «ارجع فيه»
  var AIP={gemini:['Gemini من جوجل (فيه مجاني)','المفتاح من aistudio.google.com ← Get API key. المجاني ليه حد طلبات في اليوم، وجوجل ممكن تستخدم الرسايل في تحسين خدماتها.'],
    claude:['Claude من Anthropic (مدفوع)','المفتاح من console.anthropic.com، والدفع بالاستهلاك من رصيدك. حط حد صرف شهري من هناك.'],
    or:['OpenRouter (فيه موديلات مجانية)','المفتاح من openrouter.ai. الموديل المجاني بيختار لوحده من الموديلات المجانية، وليه حد طلبات في اليوم.']};
  var CLM=[['claude-opus-5-5','Claude Opus 5.5 (الأقوى)'],['claude-sonnet-5-5','Claude Sonnet 5.5 (أسرع وأرخص)'],['claude-haiku-5-5','Claude Haiku 5.5 (الأرخص)']];
  function aiT(ts){var d=new Date(ts),h=d.getHours(),p2=function(n){return ('0'+n).slice(-2)};return Y.dmy(d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()))+' '+(h%12||12)+':'+p2(d.getMinutes())+(h<12?' ص':' م')}
  function pAI(){head('المساعد');var A=window.YAI;if(!A)return '<section class="card"><p class="hint">المساعد مش متاح.</p></section>';
    var a=st.ai,p=a.prov,key=A.getKey(p),h='';
    h+='<section class="card"><h2>المزوّد</h2>'+gsel('الخدمة','ai.prov',Object.keys(AIP).map(function(k){return[k,AIP[k][0]]}),1);
    if(p==='claude')h+=gsel('الموديل','ai.model.claude',CLM,1);
    if(p==='or')h+='<label class="f" for="ai-orm">الموديل<input class="field" id="ai-orm" dir="ltr" maxlength="80" value="'+esc(a.model.or||'')+'" placeholder="'+A.MODELS.or+'"></label><p class="hint">سيبه فاضي للمجاني. أي موديل آخره :free مجاني.</p>';
    h+='<form data-form="aikey" style="display:flex;flex-direction:column;gap:8px"><label class="f" for="ai-key">المفتاح<input class="field" id="ai-key" dir="ltr" type="'+(ui.aishow?'text':'password')+'" autocomplete="off" spellcheck="false" value="'+esc(key)+'" placeholder="الصق المفتاح هنا"></label>'
      +'<div class="two2"><button type="submit" class="btn primary">احفظ المفتاح</button><button type="button" class="btn" data-act="aishow">'+(ui.aishow?'اخفي':'اظهر')+'</button></div>'
      +'<div class="two2"><button type="button" class="btn" data-act="aitest"'+(key?'':' disabled')+'>جرّب المفتاح</button>'+(key?'<button type="button" class="btn del" data-act="aidel">امسح المفتاح</button>':'<span></span>')+'</div></form>'
      +(ui.ainote?'<div class="msg'+(ui.aiwarn?' warn':'')+'" role="status">'+esc(ui.ainote)+'</div>':'')
      +'<p class="hint">'+AIP[p][1]+'</p><p class="hint">المفتاح بيتحفظ على التليفون بس، في مكان لوحده: مش بيدخل في النسخة الاحتياطية ولا في أي ملف تصدير.</p></section>';
    h+='<section class="card"><h2>الصوت والمرفقات</h2>'+gtg('ابعت لوحده لما أسكت<small>بعد ما تخلص كلام بالمايك، الرسالة بتتبعت من غير ما تدوس «ابعت»</small>','ai.auto')
      +'<p class="hint">🎤 تحويل كلامك لكتابة بيحصل على التليفون (عربي مصري)، والصوت نفسه مش بيتبعت. 🎙️ الفويس المسجّل بيتبعت كصوت. الملفات: صور، فيديو، فويسات، PDF، وWord وExcel وPowerPoint (بتتحول لنص على التليفون الأول). doc وxls القديمة: احفظها docx أو PDF. الصوت والفيديو مع Gemini بس.</p></section>';
    h+='<section class="card"><h2>بيتبعت إيه؟</h2><p class="hint">مع كل سؤال بيتبعت: رسالتك، والمرفقات لو فيه، والبيانات اللي المساعد بيطلبها من يومك عشان يجاوب (البلوكات، الأكل، الكورسات، التقدّم). مفيش حاجة بتتبعت من غير ما تسأل، وأي تعديل بيستنى «نفّذ». الملفات الكبيرة اللي بتترفع لجوجل بتتمسح من عندهم بعد يومين، والمرفقات مش بتدخل النسخة الاحتياطية.</p></section>';
    var L=A.log(),q=norm(ui.aiq||''),list=L.filter(function(e){return !q||norm(e.h+' '+e.l).indexOf(q)>-1});
    h+='<section class="card"><h2>اللي عمله المساعد</h2>'+(L.length>5?'<input class="field" id="aiq" type="search" value="'+esc(ui.aiq||'')+'" placeholder="دوّر في التعديلات" aria-label="دوّر في تعديلات المساعد">':'');
    h+=L.length?(list.length?'<ul class="rows">'+list.slice(0,ui.aiall?50:10).map(function(e){return '<li class="aiw"><span>'+esc(e.h)+'<small>'+esc(e.l)+(e.l?' · ':'')+aiT(e.at)+(e.u?' · اترجع فيه':'')+'</small></span>'+(e.u?'':'<button type="button" class="btn" data-act="aiundo" data-id="'+esc(e.id)+'">ارجع فيه</button>')+'</li>'}).join('')+'</ul>'
      +(list.length>10?'<button type="button" class="btn" data-act="aiall">'+(ui.aiall?'اعرض آخر 10 بس':'عرض الكل ('+Y.plural(list.length,'تعديل واحد','تعديلين','تعديلات','تعديل')+')')+'</button>':''):'<p class="hint">مفيش تعديل فيه «'+esc(ui.aiq)+'».</p>')
      :'<p class="hint">لسه ما عملش أي تعديل.</p>';
    return h+'<p class="hint">بيتحفظ آخر 50 تعديل.</p></section>'}
  $('view').addEventListener('submit',function(ev){if(ev.target.dataset.form!=='aikey')return;ev.preventDefault();var v=$('ai-key').value.trim();
    if(!v){keep(function(){ui.ainote='الصق المفتاح الأول.';ui.aiwarn=true});return}window.YAI.setKey(st.ai.prov,v);keep(function(){ui.ainote='اتحفظ المفتاح. دوس «جرّب المفتاح» تتأكد إنه شغال.';ui.aiwarn=false})});
  $('view').addEventListener('click',function(ev){var b=ev.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,A=window.YAI;
    if(a==='aishow')keep(function(){ui.aishow=!ui.aishow});
    else if(a==='aiall')keep(function(){ui.aiall=!ui.aiall});
    else if(a==='aidel')confirmDel('تمسح المفتاح؟','المساعد هيقف لحد ما تحط مفتاح تاني.',function(){A.setKey(st.ai.prov,'');ui.ainote='اتمسح المفتاح.';ui.aiwarn=false},'امسح');
    else if(a==='aitest'){b.disabled=true;b.textContent='بيجرّب…';A.test(st.ai.prov).then(function(){keep(function(){ui.ainote='✓ المفتاح شغال.';ui.aiwarn=false})},function(e){keep(function(){ui.ainote=(e&&e.message)||'المفتاح مش شغال.';ui.aiwarn=true})})}
    else if(a==='aiundo'){var id=b.dataset.id,run=function(force){var r=A.undo(id,force);if(r==='changed'){confirmDel('ترجع فيه؟','البيانات دي اتغيرت تاني بعد ما المساعد عدّلها. لو رجعت فيه، التغيير اللي بعده هيضيع كمان.',function(){A.undo(id,true);st=Y.settings();ui.ainote='اترجع فيه.';ui.aiwarn=false},'ارجع فيه');return}
      st=Y.settings();keep(function(){ui.ainote=r==='ok'?'اترجع فيه.':'التعديل ده اترجع فيه قبل كده.';ui.aiwarn=false})};
      confirmDel('ترجع في التعديل ده؟','البيانات هترجع زي ما كانت قبل ما المساعد يعدّلها.',function(){run(false)},'ارجع فيه')}});
  $('view').addEventListener('input',function(ev){if(ev.target.id==='aiq'){ui.aiq=ev.target.value;var p=ev.target.selectionStart;render();var x=$('aiq');if(x){x.focus();try{x.setSelectionRange(p,p)}catch(e){}}}});
  $('view').addEventListener('change',function(ev){if(ev.target.id==='ai-orm'){st.ai.model.or=ev.target.value.trim();save()}});
  if(location.hash==='#ai')setTimeout(function(){go('ai')},0);
