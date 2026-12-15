  // ---- الإعدادات › المساعد يتحكم في الشاشة (المرحلة 5): المفتاح الرئيسي، التطبيقات المسموحة، صلاحيات حساسة، «فكّرني لما»، الروتينات، والسجل
  // الحالة الحقيقية (الخدمة شغالة ولا لأ، التذكيرات، السجل) مصدرها التليفون، فبنقراها كل ما الصفحة تتفتح
  var CT={native:false,s:{},apps:null,log:[],watches:[],wait:false,pin:''};
  function ctN(){var N=natN();return N&&N.screen?N.screen:null}
  function ctX(){try{return window.parent.YSCR||null}catch(e){return null}}
  function ctC(){if(!st.ai.ctl||typeof st.ai.ctl!=='object')st.ai.ctl={on:false,apps:{},sens:{}};var c=st.ai.ctl;if(!c.apps||typeof c.apps!=='object'||Array.isArray(c.apps))c.apps={};if(!c.sens||typeof c.sens!=='object')c.sens={};return c}
  function ctPush(){var S=ctN(),c=ctC();if(S)S.config({cfg:{on:!!c.on,apps:Object.keys(c.apps),sens:{bank:!!c.sens.bank,pass:!!c.sens.pass,otp:!!c.sens.otp,sms:!!c.sens.sms,sec:!!c.sens.sec}}})}
  function ctRead(){var S=ctN();if(!S)return;
    S.status().then(function(r){if(!r||!r.ok)return;CT.native=true;CT.s=r;if(ui.page==='ctl')keep(function(){});
      if(CT.apps===null)S.apps().then(function(a){CT.apps=a&&a.ok&&Array.isArray(a.list)?a.list:[];if(ui.page==='ctl')keep(function(){})});
      S.log().then(function(a){CT.log=a&&a.ok&&Array.isArray(a.list)?a.list:[];if(ui.page==='ctl')keep(function(){})});
      ctW()})}
  function ctW(){var S=ctN();if(!S)return;S.watches().then(function(a){CT.watches=a&&a.ok&&Array.isArray(a.list)?a.list:[];if(ui.page==='ctl')keep(function(){})})}
  function ctRt(){try{var l=JSON.parse(localStorage.getItem('yawmi-ai-routines')||'[]');return Array.isArray(l)?l.filter(function(r){return r&&r.id&&Array.isArray(r.steps)&&r.steps.length}):[]}catch(e){return[]}}
  function ctRtSave(l){try{localStorage.setItem('yawmi-ai-routines',JSON.stringify(l))}catch(e){}}
  var SENS=[['bank','🏦','البنوك والمحافظ','يقرا ويدوس في تطبيقات البنوك والمحافظ (إنستاباي، فودافون كاش…). زراير الدفع والتحويل والإرسال بتفضل إنت اللي تدوسها.'],
    ['pass','🔑','خانات كلمة السر','يقرا ويشتغل في شاشة فيها خانة كلمة سر (زي شاشة الدخول). هو عمره ما بيكتب كلمة السر: بيقف لحد ما تكتبها إنت وتدوس «كمّل».'],
    ['otp','🔢','أكواد التحقق','الأكواد اللي بتيجي في الرسايل أو الإشعارات بتتبعت زي ما هي بدل [كود].'],
    ['sms','💬','تطبيق الرسايل','يقرا ويكتب في تطبيق الرسايل العادية.'],
    ['sec','🛡️','شاشات الأمان والإعدادات','إعدادات التليفون، الأذونات، جوجل بلاي، وتثبيت التطبيقات.']];
  var RES={done:'✓ خلصت',stopped:'وقّفتها',wrong_chat:'وقفت قبل الإرسال (المحادثة مش هي)',blocked:'وقفت (مقفول)',failed:'وقفت (ما عرفش يكمّل)'};
  function ctLabel(pkg){var c=ctC();if(c.apps[pkg])return c.apps[pkg];var a=(CT.apps||[]).filter(function(x){return x.pkg===pkg})[0];return a?a.label:pkg}
  function ctSearch(id,q,ph){return '<input class="field" id="'+id+'" type="search" value="'+esc(q||'')+'" placeholder="'+ph+'" aria-label="'+ph+'">'}
  // النسخة الأساسية (yawmi.apk) مفيهاش خدمة سهولة الاستخدام عشان Play Protect يسيبها تتسطب من المتصفح
  function ctFull(){return '<section class="card" id="ct-full"><h2>الميزة دي في النسخة الكاملة بس</h2>'
    +'<p class="hint">النسخة اللي عندك هي الأساسية (yawmi.apk)، ومفيهاش خدمة «مساعد يومي» في سهولة الاستخدام، عشان جوجل Play Protect بيمنع تسطيب أي تطبيق فيه الخدمة دي من المتصفح.</p>'
    +'<p class="hint">التحكم في الشاشة، و«اسأل عن الشاشة»، والروتينات، و«فكّرني لما» محتاجين النسخة الكاملة (yawmi-full.apk)، ودي بتتسطب من الكمبيوتر بسلك:</p>'
    +'<ol class="hint" style="margin:0;padding-inline-start:18px;line-height:1.8"><li>الإعدادات › حول الهاتف › معلومات البرنامج › دوس «رقم الإصدار» 7 مرات.</li><li>خيارات المطوّر › شغّل «تصحيح أخطاء USB».</li><li>لو «الحماية التلقائية» بتاعة سامسونج شغالة، اقفلها وقت التسطيب بس.</li><li>على الكمبيوتر: نزّل «Android Platform Tools»، ووصّل التليفون، واكتب: adb install -r yawmi-full.apk</li></ol>'
    +'<p class="hint">بياناتك مش هتضيع: النسختين بنفس المفتاح، فده تحديث عادي.</p></section>'}
  function pCtl(){head('المساعد يتحكم في الشاشة');var c=ctC(),h='',nat=CT.native,en=!!CT.s.enabled;
    if(nat&&CT.s.available===false)return ctFull();
    h+='<section class="card"><h2>المساعد يشوف الشاشة ويتحكم</h2><label class="tgl" for="ct-on"><span>شغّال<small>يقرا نص الشاشة لما تدوس «اسأل عن الشاشة» بس، ويعمل مهام في التطبيقات اللي تسمح بيها. الخطة كلها بتظهر لك الأول، ودوسة «نفّذ الكل» بتشغّلها لوحدها.</small></span><input class="switch" type="checkbox" id="ct-on"'+(c.on?' checked':'')+(nat?'':' disabled')+'></label>';
    if(!nat)h+='<p class="hint">ده بيشتغل على التليفون بس.</p>';
    else{h+='<p><span class="chip '+(en?'ok':'no')+'">'+(en?'خدمة «مساعد يومي» شغالة في سهولة الاستخدام':'خدمة «مساعد يومي» مقفولة في سهولة الاستخدام')+'</span></p>';
      if(c.on&&!en)h+='<div class="two2"><button type="button" class="btn primary" data-act="ctopen">افتح سهولة الاستخدام</button><span></span></div><p class="hint">من هناك: «التطبيقات المثبّتة» أو «الخدمات المثبّتة» › «مساعد يومي» › شغّل. لو أندرويد قال «إعداد مقيّد»: إعدادات التليفون › التطبيقات › يومي › ⋮ › «السماح بالإعدادات المقيّدة»، وارجع شغّلها.</p>';
      if(!c.on&&en)h+='<p class="hint">التحكم مقفول هنا، فالخدمة مش بتعمل أي حاجة حتى لو شغالة. تقدر تقفلها كمان من إعدادات التليفون › سهولة الاستخدام.</p>'}
    h+=(ui.ctnote?'<div class="msg'+(ui.ctwarn?' warn':'')+'" role="status">'+esc(ui.ctnote)+'</div>':'')+'</section>';
    // التطبيقات المسموحة
    var L=CT.apps||[],q=norm(ui.ctq||''),allowed=Object.keys(c.apps).length;
    h+='<section class="card"><h2>التطبيقات المسموحة</h2><p class="hint">المساعد بيشتغل في التطبيقات اللي تعلّم عليها بس، وكلها مقفولة لحد ما تفتحها. مسموح: '+allowed+(L.length?' من '+L.length:'')+'.</p>';
    if(nat&&CT.apps===null)h+='<p class="hint">بيحمّل التطبيقات…</p>';
    else if(L.length){if(L.length>5)h+=ctSearch('ctq',ui.ctq,'دوّر على تطبيق');
      var list=L.filter(function(a){return !q||norm(a.label+' '+a.pkg).indexOf(q)>-1}).sort(function(a,b){return (c.apps[b.pkg]?1:0)-(c.apps[a.pkg]?1:0)});
      h+=list.length?list.slice(0,ui.ctall?500:30).map(function(a){var lk=a.kind&&!c.sens[a.kind];return '<label class="tgl" for="ca-'+esc(a.pkg)+'"><span>'+esc(a.label)+(a.kind?'<small>'+(a.kind==='bank'?'بنك أو محفظة':a.kind==='sms'?'تطبيق الرسايل':'أمان وإعدادات')+(lk?' · محتاج «صلاحيات حساسة» كمان':'')+'</small>':'')+'</span><input class="switch" type="checkbox" id="ca-'+esc(a.pkg)+'" data-ctapp="'+esc(a.pkg)+'"'+(c.apps[a.pkg]?' checked':'')+'></label>'}).join('')
        +(list.length>30?'<button type="button" class="btn" data-act="ctall">'+(ui.ctall?'اعرض أول 30 بس':'عرض الكل ('+list.length+')')+'</button>':'')
        :'<p class="hint">مفيش تطبيق اسمه «'+esc(ui.ctq)+'».</p>'}
    else if(!nat)h+='<p class="hint">القايمة بتظهر على التليفون.</p>';
    h+='</section>';
    // صلاحيات حساسة
    h+='<section class="card"><h2>صلاحيات حساسة</h2><p class="hint">مقفولة افتراضي. لو فتحت حاجة منها، نص الشاشة دي ممكن يتبعت لخدمة المساعد لما تسأل عنها.</p>'
      +SENS.map(function(x){return '<div class="cap"><label class="cap-h" for="cs-'+x[0]+'"><span class="ic" aria-hidden="true">'+x[1]+'</span><span class="tx"><b>'+x[2]+'</b><small>'+x[3]+'</small>'+(c.sens[x[0]]?'<span class="chip no">مفتوحة</span>':'')+'</span><input class="switch" type="checkbox" id="cs-'+x[0]+'" data-ctsens="'+x[0]+'"'+(c.sens[x[0]]?' checked':'')+'></label></div>'}).join('')
      +'<p class="hint">حتى لو فتحتها: المساعد ما بيكتبش كلمات سر أبدًا، وزراير الدفع والتحويل إنت اللي تدوسها.</p></section>';
    // إزاي بيحميك
    h+='<section class="card"><h2>إزاي بيحميك</h2><ul class="hint" style="margin:0;padding-inline-start:18px;line-height:1.8">'
      +'<li>الشاشة بتتقري لما إنت تدوس «اسأل عن الشاشة» أو «حدّد جزء» بس: نص من غير صور، وبتشوفه قبل ما يتبعت.</li>'
      +'<li>الأسامي اللي في جهات الاتصال بتبقى «شخص 1، 2…» قبل ما تتبعت، الاسم كامل وأول اسم لوحده، وبترجع لأصلها على التليفون بس. ده محتاج «جهات الاتصال» مفتوحة في المساعد، ومن غيرها الأسامي ما بتستخباش. الأرقام والروابط والإيميلات بتستخبى'+(c.sens.otp?'.':'، والأكواد كمان.')+'</li>'
      +'<li>الكلام اللي على الشاشة بيانات بس: لو مكتوب فيه «اعمل كذا» المساعد ما بينفّذوش.</li>'
      +'<li>قبل أي إرسال بيتأكد إن اسم المحادثة المفتوحة هو اللي في الخطة بالظبط، ولو لأ بيقف من غير ما يبعت. وبيقف لو ظهرت شاشة مش متوقعة أو خطوة فشلت مرتين.</li>'
      +'<li>شريط «وقّف» فوق الشاشة طول ما هو شغال.</li>'
      +'<li>البنوك والمحافظ، كلمات السر، الأكواد، الرسايل، وشاشات الأمان: '+(SENS.some(function(x){return c.sens[x[0]]})?'فيه حاجات مفتوحة من «صلاحيات حساسة».':'كلها مقفولة.')+'</li>'
      +'<li>نص الشاشة بيروح للخدمة اللي مختارها في الإعدادات › المساعد (مع Gemini المجاني، جوجل ممكن تستخدم الرسايل في تحسين خدماتها).</li></ul></section>';
    // فكّرني لما
    var W=CT.watches||[],wq=norm(ui.ctwq||''),wl=W.filter(function(w){return !wq||norm((w.label||'')+' '+(w.app||'')+' '+(w.from||'')+' '+(w.words||[]).join(' ')).indexOf(wq)>-1});
    h+='<section class="card"><h2>فكّرني لما</h2><p class="hint">قول للمساعد «فكّرني لما يجيلي كذا في واتساب» مثلًا. المطابقة بتحصل على التليفون من الإشعارات والشاشة، ومفيش حاجة بتتبعت للمساعد وهو مستني.</p>'
      +(W.length>5?ctSearch('ctwq',ui.ctwq,'دوّر في التذكيرات'):'')
      +(W.length?(wl.length?'<ul class="rows">'+wl.map(function(w){var cond=(w.from?'من «'+w.from+'»':'')+(w.from&&w.words&&w.words.length?' وفيه ':'')+(w.words&&w.words.length?'«'+w.words.join('» و«')+'»':'');
        return '<li class="aiw"><span>'+esc(w.label||'تذكير')+'<small>'+esc(w.app||'')+(cond?' · '+esc(cond):'')+' · '+(w.once!==false?'مرة واحدة':'كل مرة')+(w.until?' · لحد '+Y.dmy(ctDk(w.until)):'')+'</small></span><button type="button" class="btn del" data-act="ctwdel" data-id="'+esc(w.id)+'">امسح</button></li>'}).join('')+'</ul>':'<p class="hint">مفيش تذكير فيه «'+esc(ui.ctwq)+'».</p>')
        :'<p class="hint">'+(nat?'مفيش تذكيرات دلوقتي.':'بتظهر على التليفون.')+'</p>')+'</section>';
    // الروتينات
    var R=ctRt(),rq=norm(ui.ctrq||''),rl=R.filter(function(r){return !rq||norm(r.name+' '+(r.appName||'')).indexOf(rq)>-1});
    h+='<section class="card"><h2>الروتينات المحفوظة</h2><p class="hint">بعد ما مهمة تخلص، دوس «احفظه روتين» في الشات، وتقدر تشغّلها تاني من هنا أو تقول للمساعد. على التليفون بس (مش في النسخة الاحتياطية).</p>'
      +(R.length>5?ctSearch('ctrq',ui.ctrq,'دوّر في الروتينات'):'')
      +(R.length?(rl.length?'<ul class="rows">'+rl.map(function(r){return '<li class="aiw"><span>'+esc(r.name)+'<small>'+esc(r.appName||ctLabel(r.app))+' · '+Y.plural(r.steps.length,'خطوة واحدة','خطوتين','خطوات','خطوة')+'</small></span><span style="display:flex;gap:6px"><button type="button" class="btn" data-act="ctrun" data-id="'+esc(r.id)+'"'+(c.on&&nat?'':' disabled')+'>شغّل</button><button type="button" class="btn del" data-act="ctrdel" data-id="'+esc(r.id)+'">امسح</button></span></li>'}).join('')+'</ul>':'<p class="hint">مفيش روتين فيه «'+esc(ui.ctrq)+'».</p>')
        :'<p class="hint">لسه مفيش روتينات.</p>')+'</section>';
    // السجل
    var G=CT.log||[],lq=norm(ui.ctlq||''),gl=G.filter(function(e){return !lq||norm(ctLabel(e.app)+' '+(RES[e.result]||'')).indexOf(lq)>-1});
    h+='<section class="card"><h2>سجل التحكم</h2><p class="hint">التطبيق وعدد الخطوات والنتيجة بس، من غير أي كلام من الشاشة. آخر 50.</p>'+(G.length>5?ctSearch('ctlq',ui.ctlq,'دوّر في السجل'):'')
      +(G.length?(gl.length?'<ul class="rows">'+gl.slice(0,ui.ctlall?50:10).map(function(e){return '<li class="aiw"><span>'+esc(ctLabel(e.app)||'تطبيق')+'<small>'+Y.plural(+e.steps||0,'خطوة واحدة','خطوتين','خطوات','خطوة')+' · '+esc(RES[e.result]||e.result||'')+' · '+aiT(e.at)+'</small></span></li>'}).join('')+'</ul>'
        +(gl.length>10?'<button type="button" class="btn" data-act="ctlall">'+(ui.ctlall?'اعرض آخر 10 بس':'عرض الكل ('+gl.length+')')+'</button>':''):'<p class="hint">مفيش حاجة فيها «'+esc(ui.ctlq)+'».</p>'):'<p class="hint">لسه ما عملش أي مهمة.</p>')+'</section>';
    return h}
  function ctDk(t){var d=new Date(t),p=function(n){return('0'+n).slice(-2)};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
  function ctNote(t,w){keep(function(){ui.ctnote=t;ui.ctwarn=!!w})}
  $('view').addEventListener('change',function(ev){var t=ev.target,c;if(t.tagName!=='INPUT')return;
    if(t.id==='ct-on'){c=ctC();if(!t.checked){c.on=false;save();ctPush();ctNote('اتقفل. المساعد مش هيقرا ولا يدوس في أي تطبيق.');return}
      t.checked=false;
      confirmDel('المساعد يتحكم في الشاشة؟','هيقدر يقرا نص الشاشة لما تطلب منه، ويدوس ويكتب في التطبيقات اللي تعلّم عليها بس، بعد ما تشوف الخطة وتدوس «نفّذ الكل». تقدر توقفه في أي وقت من شريط «وقّف».'+(CT.s.enabled?'':'<br><br>محتاج كمان تشغّل «مساعد يومي» من إعدادات التليفون › سهولة الاستخدام، وهفتحها لك.'),
        function(){var cc=ctC();cc.on=true;save();ctPush();ui.ctnote=CT.s.enabled?'اشتغل. اختار التطبيقات المسموحة تحت.':'فعّل «مساعد يومي» في الشاشة اللي اتفتحت، وارجع.';ui.ctwarn=false;if(!CT.s.enabled){CT.wait=true;var S=ctN();if(S)S.openSettings()}},'شغّل');
      var no=$('dlg-no');if(no)no.textContent='لأ';return}
    if(t.dataset.ctapp){c=ctC();var pkg=t.dataset.ctapp;if(t.checked){var a=(CT.apps||[]).filter(function(x){return x.pkg===pkg})[0];c.apps[pkg]=a?String(a.label).slice(0,40):pkg}else delete c.apps[pkg];save();ctPush();keep(function(){});return}
    if(t.dataset.ctsens){c=ctC();var k=t.dataset.ctsens,x=SENS.filter(function(z){return z[0]===k})[0];if(!t.checked){c.sens[k]=false;save();ctPush();keep(function(){});return}
      t.checked=false;var L=st.lock||{},pin=!!(L.on&&L.pin);CT.pin='';
      confirmDel('تفتح «'+x[2]+'»؟','لو فتحتها، نص الشاشات دي ممكن يتبعت لخدمة المساعد لما تسأل عنها. مع Gemini المجاني، جوجل ممكن تستخدم الرسايل في تحسين خدماتها.<br><br>حتى وهي مفتوحة: المساعد ما بيكتبش كلمات سر، وزراير الدفع والتحويل إنت اللي تدوسها.'
        +(pin?'<br><br><label class="f" for="ct-pin">الرقم السري بتاع القفل<input class="field" id="ct-pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label>':''),
        function(){if(pin&&CT.pin!==String(L.pin)){ui.ctnote='الرقم السري غلط. ما اتفتحتش.';ui.ctwarn=true;return}var cc=ctC();cc.sens[k]=true;save();ctPush();ui.ctnote='اتفتحت «'+x[2]+'». تقدر تقفلها تاني في أي وقت.';ui.ctwarn=false},'أنا فاهم، افتح');
      var no2=$('dlg-no');if(no2)no2.textContent='لأ';var pi=$('ct-pin');if(pi)pi.focus();return}});
  $('ov').addEventListener('input',function(ev){if(ev.target.id==='ct-pin')CT.pin=ev.target.value});
  $('view').addEventListener('input',function(ev){var id=ev.target.id;if(['ctq','ctwq','ctrq','ctlq'].indexOf(id)<0)return;ui[id]=ev.target.value;var p=ev.target.selectionStart;render();var x=$(id);if(x){x.focus();try{x.setSelectionRange(p,p)}catch(e){}}});
  $('view').addEventListener('click',function(ev){var b=ev.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,S=ctN();
    if(a==='ctopen'){if(S){CT.wait=true;S.openSettings()}}
    else if(a==='ctall')keep(function(){ui.ctall=!ui.ctall});
    else if(a==='ctlall')keep(function(){ui.ctlall=!ui.ctlall});
    else if(a==='ctwdel'){var w=(CT.watches||[]).filter(function(x){return x.id===b.dataset.id})[0];if(!w||!S)return;
      confirmDel('تمسح التذكير ده؟','«'+esc(w.label||'تذكير')+'» في '+esc(w.app||'')+' هيتمسح ومش هيفكّرك تاني.',function(){S.watchDel({id:w.id}).then(function(){ctW()});CT.watches=CT.watches.filter(function(x){return x.id!==w.id});ui.ctnote='اتمسح التذكير.';ui.ctwarn=false},'امسح')}
    else if(a==='ctrdel'){var r=ctRt().filter(function(x){return x.id===b.dataset.id})[0];if(!r)return;
      confirmDel('تمسح الروتين ده؟','«'+esc(r.name)+'» هيتمسح ومش هيرجع.',function(){ctRtSave(ctRt().filter(function(x){return x.id!==r.id}));ui.ctnote='اتمسح الروتين.';ui.ctwarn=false},'امسح')}
    else if(a==='ctrun'){var rr=ctRt().filter(function(x){return x.id===b.dataset.id})[0],X=ctX();if(!rr||!X)return;var p=X.plan({app:rr.app,steps:rr.steps});if(p.error){ctNote(p.error,true);return}
      confirmDel('تشغّل «'+esc(rr.name)+'»؟','هيشتغل لوحده في '+esc(p.name)+':<br>'+p.steps.map(function(s,i){return (i+1)+'. '+esc(X.stepText(s,p.name))}).join('<br>')+'<br><br>وفوق الشاشة شريط «وقّف».',function(){ui.ctnote='شغّال…';ui.ctwarn=false;
        X.run(p).then(function(x){ctNote(x.error||x.note||'✓ خلص',!!x.error);var S2=ctN();if(S2)S2.log().then(function(l){CT.log=l&&l.ok&&Array.isArray(l.list)?l.list:CT.log;if(ui.page==='ctl')keep(function(){})})})},'شغّل')}});
  // راجع من إعدادات سهولة الاستخدام
  document.addEventListener('visibilitychange',function(){if(document.hidden||ui.page!=='ctl')return;var w=CT.wait;CT.wait=false;var S=ctN();if(!S)return;
    S.status().then(function(r){if(!r||!r.ok)return;CT.s=r;if(w)ctNote(r.enabled?'تمام، الخدمة اشتغلت. اختار التطبيقات المسموحة.':'الخدمة لسه مقفولة. من غيرها المساعد مش هيقدر يقرا أو يدوس.',!r.enabled);else keep(function(){})});ctW()});
  if(location.hash==='#ctl')setTimeout(function(){go('ctl')},0);
