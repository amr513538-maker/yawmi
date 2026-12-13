// شات المساعد فوق كل الشاشات: زرار «✦ اسأل»، ورقة الشات، الاقتراحات و«نفّذ»/«ارجع فيه»، المايك، والمرفقات.
// بيشتغل في index.html (برّه الإطار) عشان يفضل فاتح وإنت بتتنقل بين الشاشات.
(function(){
  var Y=window.Y,A=window.YAI,N=window.YawmiNative,phone=document.getElementById('phone'),frame=document.getElementById('frame');
  if(!Y||!A||!phone)return;
  // نافذة الشات الصغيرة (mini.html): من غير زرار، وبتقفل النافذة نفسها
  var MINI=window.YAI_MINI||null,H=N&&N.home,CK='yawmi-ai-chat';
  var MAX=15*1024*1024,BIGMAX=200*1024*1024,LONG=40;
  var S={open:false,rev:0,msgs:[],busy:false,att:[],menu:false,lis:false,rec:null,chat:null,errs:[],draft:'',scr:null,grab:false},seq=0;
  // المرحلة 5: «اسأل عن الشاشة» و«حدّد جزء» في النافذة الصغيرة بس (ai_screen.js)
  function X(){return window.YSCR||null}
  function canScr(){var x=X();return !!(MINI&&x&&x.on()&&x.native())}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function fmtText(t){return esc(t).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>')}
  var PN={gemini:'Gemini',claude:'Claude',or:'OpenRouter'};
  var CH=[['فاضل إيه النهارده؟','فاضل إيه النهارده؟'],['علّم اللي خلصته','علّم اللي خلصته النهارده لحد دلوقتي'],['صوّر الأكل','cam'],['إزاي أسبوعي؟','إزاي أسبوعي؟ لخّصلي آخر 7 أيام']];
  // الأنواع اللي بتتقبل: صور، فيديو، صوت، PDF، أوفيس الجديد، نص
  var OK_EXT=['pdf','docx','xlsx','pptx','txt','csv'];

  var fab=document.createElement('button');fab.type='button';fab.className='ai-fab';fab.id='ai-fab';fab.innerHTML='✦<span class="ai-fabt">&nbsp;اسأل</span>';fab.setAttribute('aria-label','اسأل المساعد');fab.setAttribute('aria-haspopup','dialog');phone.appendChild(fab);
  // وإنت بتنزل في الصفحة الزرار بيصغر لدايرة ✦ عشان ما يغطّيش، ولما تقف بيرجع كبير
  if(frame){var fabT=0,fabY=0,fabH=function(){try{var w=frame.contentWindow;if(!w||w.yawmiFab)return;w.yawmiFab=1;fabY=w.scrollY||0;fab.classList.remove('sm');
    w.addEventListener('scroll',function(){var y=w.scrollY||0;if(y>fabY+2)fab.classList.add('sm');fabY=y;clearTimeout(fabT);fabT=setTimeout(function(){fab.classList.remove('sm')},1200)},{passive:true})}catch(e){}};
    frame.addEventListener('load',fabH);try{if(frame.contentDocument&&frame.contentDocument.readyState==='complete')fabH()}catch(e){}}
  var box=document.createElement('div');box.id='ai';phone.appendChild(box);
  var files=document.createElement('div');files.hidden=true;files.innerHTML='<input type="file" id="ai-cam" accept="image/*" capture="environment"><input type="file" id="ai-gal" accept="image/*,video/*" multiple><input type="file" id="ai-file" accept=".pdf,.docx,.xlsx,.pptx,.doc,.xls,.txt,.csv,audio/*,application/pdf" multiple>';phone.appendChild(files);
  function refresh(){try{if(frame)frame.contentWindow.postMessage({yawmiRefresh:1},'*')}catch(e){}if(N)N.sync().catch(function(){});if(window.YHome)window.YHome.soon()}
  function hasKey(){return !!A.getKey(A.conf().prov)}
  function err(t){if(S.errs.indexOf(t)<0)S.errs.push(t)}

  // ---- حفظ المحادثة: بتكمل بين الشات الصغير والتطبيق، وبعد ما التطبيق يتقفل. برّه النسخة الاحتياطية
  function persist(force){if(S.busy&&!force)return;try{var o=JSON.parse(localStorage.getItem(CK)||'null');if(o&&o.rev>S.rev)return;
    // اتمسحت من برّه (مسح كل البيانات): ما نرجّعهاش
    if(!o&&S.rev>0){S.rev=0;S.msgs=[];S.chat=null;return}
    var msgs=S.msgs.slice(-60).map(function(m){if(m.t!=='p')return{t:m.t,x:m.x,att:m.att,key:m.key};
      var cur=m.st==='wait'&&S.chat&&m.chat===S.chat&&S.chat.wait&&m.pend===S.chat.wait.pend;
      return cur?{t:'p',id:m.id,w:1}:{t:'p',id:m.id,st:m.st==='wait'||m.st==='run'?'end':m.st,pend:m.pend.map(function(p){return{id:p.id,P:{h:p.P.h,l:p.P.l,items:p.P.items,rows:p.P.rows,note:p.P.note,go:p.P.go,rt:p.P.rt},saved:p.saved,st:m.st==='wait'&&p.st==='wait'?'no':m.st==='run'&&p.st==='wait'?'run':p.st,log:p.log,u:p.u,ext:p.ext,note:p.note,err:p.err}})}});
    var d={rev:Date.now(),seq:seq,msgs:msgs,chat:S.chat?S.chat.dump():null},j=JSON.stringify(d);if(j.length>1500000){d.chat=null;j=JSON.stringify(d)}
    localStorage.setItem(CK,j);S.rev=d.rev;if(window.YHome)window.YHome.soon()}catch(e){}}
  function newer(){try{var o=JSON.parse(localStorage.getItem(CK)||'null');return !!o&&o.rev>S.rev}catch(e){return false}}
  function restore(){var o;try{o=JSON.parse(localStorage.getItem(CK)||'null')}catch(e){}if(!o||!Array.isArray(o.msgs)||!(o.rev>S.rev))return false;
    var ch=o.chat?A.Chat.load(o.chat):null;S.chat=ch;seq=Math.max(seq,+o.seq||0);S.rev=o.rev;
    S.msgs=o.msgs.filter(function(m){return m&&typeof m==='object'}).map(function(m){if(m.t!=='p')return m;
      if(m.w)return ch&&ch.wait?{t:'p',id:m.id,st:'wait',pend:ch.wait.pend,chat:ch}:{t:'p',id:m.id,st:'end',pend:[],chat:ch};
      return{t:'p',id:m.id,st:m.st||'end',pend:Array.isArray(m.pend)?m.pend:[],chat:ch}}).filter(function(m){return m.t!=='p'||m.pend.length});
    return true}

  // ---- الرسم
  function head(m){if(m.st==='wait')return 'محتاج موافقتك';if(m.st==='run')return 'بينفّذ…';if(m.pend.some(function(p){return p.st==='run'}))return 'مش معروف اتنفّذ ولا لأ';
    var d=m.pend.filter(function(p){return p.st==='done'}).length,u=m.pend.filter(function(p){return p.u}).length;
    if(d&&u===d)return 'اترجع فيه';if(d===m.pend.length)return 'اتنفّذ ✓';if(d)return 'اتنفّذ '+d+' من '+m.pend.length;return 'ما اتنفّذش'}
  function card(m){var wait=m.st==='wait',h='<div class="ai-act'+(wait?'':' '+(m.pend.some(function(p){return p.st==='done'})?'done':'no'))+'" data-m="'+m.id+'">';
    h+='<b class="h">'+head(m)+'</b>';
    h+='<ul class="ai-pl">'+m.pend.map(function(p,i){var P=p.P;return '<li>'+(wait?'<label class="ai-ck"><input type="checkbox" data-pick="'+i+'"'+(p.pick!==false?' checked':'')+'> ':'<span>')+esc(P.h)+(P.l?'<small>'+esc(P.l)+'</small>':'')+(wait?'</label>':'</span>')
      +(P.items?'<ul class="ai-det">'+P.items.map(function(x,j){return '<li><span class="nm" dir="auto">'+esc(x.name)+'<small>'+x.p+' جم بروتين · '+x.kc+' سعرة للـ'+esc(x.unit)+(x.fid?' · من مكتبتك':'')+'</small></span>'+(wait?'<span class="ai-stp"><button type="button" data-q="'+i+':'+j+':-0.5" aria-label="نقّص '+esc(x.name)+'"'+(x.qty<=0.5?' disabled':'')+'>−</button><b aria-live="polite">'+x.qty+'</b><button type="button" data-q="'+i+':'+j+':0.5" aria-label="زوّد '+esc(x.name)+'">+</button></span>':'<b>'+x.qty+'</b>')+'</li>'}).join('')+'</ul>':'')
      +(P.rows&&P.rows.length?'<dl class="ai-sum">'+P.rows.map(function(r){return '<div><dt>'+esc(r[0])+'</dt><dd dir="auto">'+esc(r[1])+'</dd></div>'}).join('')+'</dl>':'')+(wait&&P.note?'<small>'+esc(P.note)+'</small>':'')+(p.st==='done'&&p.ext?'<small>'+esc(p.note||'اتعمل على التليفون.')+'</small>':'')+(p.st==='run'&&m.st!=='run'?'<small>النافذة اتقفلت وهو بينفّذ. شوف «اللي عمله المساعد» في الإعدادات.</small>':'')+(p.st==='fail'?'<small>ما اتنفّذش'+(p.err?': '+esc(p.err):'')+'</small>':'')+(!wait&&m.st!=='run'&&p.st==='no'?'<small>ما اتنفّذش</small>':'')
      +(p.st==='done'&&p.ext&&P.rt&&X()?(p.saved?'<small>اتحفظ روتين. تلاقيه في الإعدادات › المساعد يتحكم في الشاشة.</small>':'<button type="button" class="ai-btn sm" data-rt="'+m.id+':'+i+'">احفظه روتين</button>'):'')
      +(p.st==='done'&&p.log&&!p.ext&&!p.u?'<button type="button" class="ai-btn sm" data-undo="'+esc(p.log)+'">ارجع فيه</button>':'')+(p.u?'<small>اترجع فيه</small>':'')+'</li>'}).join('')+'</ul>';
    if(wait)h+='<div class="ai-row"><button type="button" class="ai-btn p" data-do="'+m.id+'"'+(S.busy?' disabled':'')+'>'+esc(m.pend.length===1&&m.pend[0].P.go||'نفّذ')+'</button><button type="button" class="ai-btn" data-no="'+m.id+'"'+(S.busy?' disabled':'')+'>لأ</button></div>';
    return h+'</div>'}
  function chatHtml(){var h='';
    if(!S.msgs.length)h+='<div class="ai-b a">أهلًا! أقدر أقرا يومك وأكلك وكورساتك وتقدّمك، وأسجّل أو أعدّل حاجة بعد ما توافق بـ«نفّذ». اكتب، أو دوس 🎤 واتكلم، أو 📎 لصورة أو ملف.</div>';
    S.msgs.forEach(function(m){
      if(m.t==='u')h+='<div class="ai-b u" dir="auto">'+(m.att&&m.att.length?'<span class="ai-files">'+m.att.map(function(x){return esc(x)}).join('<br>')+'</span>':'')+fmtText(m.x)+'</div>';
      else if(m.t==='a')h+='<div class="ai-b a" dir="auto">'+fmtText(m.x)+'</div>';
      else if(m.t==='e')h+='<div class="ai-b e" role="alert">'+esc(m.x)+(m.key?'<br><button type="button" class="ai-btn sm" data-a="set">افتح إعدادات المساعد</button>':'')+'</div>';
      else if(m.t==='p')h+=card(m)});
    if(S.busy)h+='<div class="ai-typing" role="status">بيفكّر…</div>';
    if(!S.busy&&S.chat&&S.chat.size()>LONG)h+='<p class="ai-note">المحادثة طولت، وده بيبطّأ ويكلّف أكتر. ابدأ «محادثة جديدة» من فوق لو الموضوع اتغير.</p>';
    return h}
  function render(){var q=document.getElementById('ai-q');if(q)S.draft=q.value;persist();
    var fe=document.activeElement,fk=fe&&box.contains(fe)?(fe.dataset&&(fe.dataset.q?'[data-q="'+fe.dataset.q+'"]':fe.id?'#'+fe.id:'')):'';
    fab.hidden=S.open||!!MINI;if(!S.open){box.innerHTML='';return}var c=A.conf();
    box.innerHTML='<div class="ai-sheet" data-a="bg"><section class="ai-sh" role="dialog" aria-modal="true" aria-labelledby="ai-t"><header class="ai-shh"><span><b id="ai-t">'+(MINI?'مساعد يومي':'المساعد')+'</b><small>'+(MINI?(MINI.from==='home'?'من الشاشة الرئيسية':'فوق التطبيق اللي انت فيه'):PN[c.prov])+(hasKey()?'':' · لسه مفيش مفتاح')+' · أي تعديل بيستنى «نفّذ»</small></span>'
      +(S.msgs.length?'<button type="button" class="ai-btn" data-a="new">محادثة جديدة</button>':'')+'<button type="button" class="ai-btn" data-a="close" aria-label="اقفل المساعد">اقفل ✕</button></header>'
      +'<div class="ai-chat" id="ai-chat" aria-live="polite">'+chatHtml()+'</div>'
      +(canScr()&&!S.scr?'<div class="ai-chips"><button type="button" data-a="scr"'+(S.busy||S.grab?' disabled':'')+'>🔎 اسأل عن الشاشة</button><button type="button" data-a="reg"'+(S.busy||S.grab?' disabled':'')+'>✂️ حدّد جزء</button></div>':'')
      +(S.scr?scrHtml():'')
      +(MINI?'':'<div class="ai-chips">'+CH.map(function(x,i){return '<button type="button" data-chip="'+i+'"'+(S.busy?' disabled':'')+'>'+esc(x[0])+'</button>'}).join('')+'</div>')
      +(S.menu?'<div class="ai-menu"><button type="button" data-att="cam"><span aria-hidden="true">📷</span>كاميرا</button><button type="button" data-att="gal"><span aria-hidden="true">🖼️</span>صور وفيديو</button><button type="button" data-att="file"><span aria-hidden="true">📄</span>ملف (PDF، أوفيس، صوت)</button><button type="button" data-att="voice"><span aria-hidden="true">🎙️</span>سجّل فويس</button></div>':'')
      +(S.att.length?'<div class="ai-att">'+S.att.map(function(x,i){return '<span>'+esc(x.label)+' <button type="button" data-attdel="'+i+'" aria-label="شيل '+esc(x.label)+'">×</button></span>'}).join('')+'</div>':'')
      +(S.errs.length?'<p class="ai-note" role="alert">'+S.errs.map(esc).join('<br>')+'</p>':'')
      +(S.lis?'<p class="ai-note lis" role="status">🎤 بيسمعك… '+(A.conf().auto?'اتكلم، والكلام بيتكتب في الخانة':'اتكلم براحتك، ولما تخلص دوس 🎤 أو «ابعت»')+'</p>':'')
      +(S.rec?'<div class="ai-recbar"><b id="ai-rect">● بيسجّل فويس '+tm(S.rec.t)+'</b><button type="button" class="ai-btn" data-a="recno">إلغاء</button><button type="button" class="ai-btn p" data-a="recok">ضيف الفويس</button></div>'
      :'<form class="ai-inp" id="ai-form"><button type="button" class="ai-ic" data-a="menu" aria-label="ضيف مرفق" aria-expanded="'+S.menu+'">📎</button><input id="ai-q" dir="auto" placeholder="اكتب أو دوس 🎤 واتكلم…" autocomplete="off" aria-label="رسالتك للمساعد"><button type="button" class="ai-ic'+(S.lis?' rec':'')+'" data-a="mic" aria-label="'+(S.lis?'وقّف الاستماع':'اتكلم بدل ما تكتب')+'">'+(S.lis?'⏹':'🎤')+'</button>'
        +(S.busy?'<button type="button" class="ai-btn" data-a="stop">وقّف</button>':'<button type="submit" class="ai-btn p">ابعت</button>')+'</form>')
      +(MINI?'<button type="button" class="ai-full" data-a="full">افتح المحادثة كاملة في يومي</button>':'')
      +'</section></div>';
    var ch=document.getElementById('ai-chat');ch.scrollTop=ch.scrollHeight;var q2=document.getElementById('ai-q');if(q2)q2.value=S.draft;
    if(fk){var nf=box.querySelector(fk);if(nf&&nf.disabled)nf=nf.parentNode.querySelector('button:not([disabled])');if(nf)nf.focus()}}
  // معاينة نص الشاشة قبل ما يتبعت: بعد إخفاء الأسامي والأرقام
  function scrHtml(){var c=S.scr;return '<div class="ai-scr" role="group" aria-label="نص الشاشة"><b>ده اللي هيتبعت من شاشة '+esc(c.app)+':</b><div class="ai-scrt" dir="auto" tabindex="0">'+c.lines.map(esc).join('<br>')+'</div>'
    +'<small>نص بس، من غير صورة. '+(c.named?'الأسامي اللي في جهات الاتصال بقت «شخص 1، 2…»، ':'الأسامي ما اتخبتش (جهات الاتصال مقفولة للمساعد)، ')+'والأرقام والروابط والإيميلات اتخبت.'+(c.cut?' الشاشة أطول، والباقي مش هيتبعت.':'')+(c.password?' خانة كلمة السر ما اتقريتش.':'')+'</small><div class="ai-row"><button type="button" class="ai-btn p" data-a="scrok">ضيفه للرسالة</button><button type="button" class="ai-btn" data-a="scrno">لأ</button></div></div>'}
  function grab(region){var x=X();if(!x||S.grab)return;S.grab=true;S.errs=[];render();
    x.grab(region).then(function(r){S.grab=false;if(r.cancel)return render();if(r.error){err(r.error);return render()}S.scr=r;render()},function(){S.grab=false;err('ما قدرتش أقرا الشاشة.');render()})}
  function tm(s){return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}
  function open(){S.open=true;S.errs=[];render();setTimeout(function(){var q=document.getElementById('ai-q');if(q)q.focus()},50)}
  function close(){if(S.lis)micStop();if(S.rec)recStop(false);render();if(MINI){if(H)H.closeMini();return}S.open=false;S.menu=false;render();fab.focus()}

  // ---- الإرسال
  function chat(){if(!S.chat||S.chat.prov!==A.conf().prov||S.chat.model!==A.modelOf(A.conf().prov))S.chat=new A.Chat();return S.chat}
  function fail(e){S.busy=false;var nokey=e&&e.message==='NOKEY';S.msgs.push({t:'e',x:nokey?'لسه ما حطّيتش مفتاح للمساعد. حطه من الإعدادات › المساعد.':(e&&e.message)||'حصل خطأ.',key:nokey});render()}
  function got(r,ch){S.busy=false;if(r.text)S.msgs.push({t:'a',x:X()?X().unmask(r.text):r.text});if(r.pending&&r.pending.length)S.msgs.push({t:'p',id:++seq,pend:r.pending,st:'wait',chat:ch});
    else if(!r.text&&!r.stale)S.msgs.push({t:'e',x:'مفيش رد من الخدمة. جرّب تاني.'});render()}
  function send(text){text=String(text||'').trim();if(S.busy||(!text&&!S.att.length))return;
    if(S.att.some(function(x){return !x.part})){S.errs=['استنى لحد ما المرفقات تجهز.'];return render()}
    S.errs=[];var att=S.att.slice(),parts=[];S.att=[];att.forEach(function(x){parts.push(x.part)});parts.push({text:text||'شوف المرفق.'});
    // اقتراحات قديمة ما اتردش عليها بتتلغي
    S.msgs.forEach(function(m){if(m.t==='p'&&m.st==='wait'){m.st='no';m.pend.forEach(function(p){p.st='no'})}});
    S.msgs.push({t:'u',x:text,att:att.map(function(x){return x.label})});S.busy=true;S.draft='';var qe=document.getElementById('ai-q');if(qe)qe.value='';render();
    var ch;try{ch=chat();ch.send(parts).then(function(r){got(r,ch)},fail);persist(true)}catch(e){fail(e)}}
  function decide(m,yes){if(S.busy)return;if(newer()){restore();render();return}var ok={},edit={};m.pend.forEach(function(p){if(yes&&p.pick!==false)ok[p.id]=true;if(p.P.items)edit[p.id]=p.P});
    var ch=m.chat;m.st='run';S.busy=true;render();
    // الاقتراح بيتنفّذ في نفس المحادثة اللي طلعته (حتى لو الخدمة اتغيرت من الإعدادات)
    var fin=function(){m.st='end'};
    // بيتحفظ قبل التنفيذ: لو النافذة اتقفلت في النص، الكارت ما يرجعش يطلب «نفّذ» تاني (والمحرك بيلغي الطلب المستني لما تبعت رسالة جديدة)
    persist(true);var job=ch?ch.decide(ok,edit):Promise.resolve({text:'',stale:true});
    job.then(function(r){fin();if(r.stale)S.msgs.push({t:'e',x:'الاقتراح ده قديم وما اتنفّذش. اسأل تاني.'});if((r.done||[]).length)refresh();got(r,ch)},function(e){fin();if((e&&e.done||[]).length)refresh();fail(e)})}
  function undo(id){Y.confirm('ترجع في التعديل ده؟','هيرجع الجزء اللي المساعد عمله بس.',function(){run(false)},'ارجع فيه','لأ');
    function run(force){var r=A.undo(id,force);
      if(r==='changed'){Y.confirm('ترجع فيه برضه؟','البيانات دي اتغيرت تاني بعد ما المساعد عدّلها. لو رجعت فيه، اللي المساعد عمله بس هو اللي هيتشال.',function(){run(true)},'ارجع فيه','لأ');return}
      if(r==='ok'){S.msgs.forEach(function(m){if(m.t==='p')m.pend.forEach(function(p){if(p.log===id)p.u=true})});refresh()}
      else S.msgs.push({t:'e',x:'التعديل ده اترجع فيه قبل كده أو مش موجود في السجل.'});render()}}
  function fresh(){S.chat=null;S.msgs=[];S.att=[];S.errs=[];S.rev=0;S.scr=null;if(X())X().reset();try{localStorage.removeItem(CK)}catch(e){}render()}

  // ---- المرفقات
  function b64(buf){var b=new Uint8Array(buf),s='',i;for(i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s)}
  // الصور بتتصغّر لـ1600 بكسل JPEG: أرخص وأسرع، وClaude ما بيقبلش أكبر من 5 ميجا
  function shrink(f){if(!/^image\/(jpeg|png|webp|heic|heif)$/.test(f.type)||!window.createImageBitmap)return Promise.resolve(null);
    return createImageBitmap(f).then(function(bm){var k=Math.min(1,1600/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
      return new Promise(function(ok){c.toBlob(function(b){ok(b)},'image/jpeg',0.85)})}).then(function(b){return b?b.arrayBuffer().then(function(buf){return{mime:'image/jpeg',buf:buf}}):null},function(){return null})}
  function addFile(f){var n=f.name||'ملف',ext=(n.indexOf('.')>-1?n.split('.').pop():'').toLowerCase(),prov=A.conf().prov,mt=f.type||'';
    if(ext==='doc'||ext==='xls'||ext==='ppt'){err('«'+n+'» نوعه قديم. احفظه docx أو xlsx أو PDF وابعته تاني.');return render()}
    var media=/^(image|video|audio)\//.test(mt);
    if(!media&&OK_EXT.indexOf(ext)<0){err('«'+n+'» نوعه مش مدعوم. ابعت صورة أو فيديو أو صوت أو PDF أو Word/Excel/PowerPoint أو ملف نص.');return render()}
    if(prov!=='gemini'&&/^(video|audio)\//.test(mt)){err('«'+n+'»: الصوت والفيديو بيشتغلوا مع Gemini بس.');return render()}
    if(f.size>(prov==='gemini'?BIGMAX:MAX)){err('«'+n+'» أكبر من '+(prov==='gemini'?'200':'15')+' ميجا.');return render()}
    var ic=/^image\//.test(mt)?'🖼️':/^video\//.test(mt)?'🎬':/^audio\//.test(mt)?'🎙️':'📄',lab=ic+' '+n,it={label:lab+' (بيتجهز…)'};S.att.push(it);render();
    var mime=mt||(ext==='pdf'?'application/pdf':'text/plain'),job;
    // الكبير بيترفع من غير ما يتقري كله في الذاكرة
    if(f.size>MAX)job=upload(f,mime).then(function(u){return{uri:{mime:mime,uri:u}}});
    else job=shrink(f).then(function(sm){if(sm)return{file:{mime:sm.mime,data:b64(sm.buf),name:n}};return f.arrayBuffer().then(function(buf){
      if(ext==='docx'||ext==='xlsx'||ext==='pptx')return window.YOffice.text(buf,ext).then(function(t){if(!t.trim())throw new Error('empty');return{doc:{name:n,text:cut(t)}}});
      if(ext==='txt'||ext==='csv')return{doc:{name:n,text:cut(new TextDecoder().decode(buf))}};
      return{file:{mime:mime,data:b64(buf),name:n}}})});
    job.then(function(part){if(S.att.indexOf(it)<0)return;it.part=part;it.label=lab;render()},function(e){var i=S.att.indexOf(it);if(i>-1)S.att.splice(i,1);err(e&&e.message==='up'?'ما قدرتش أرفع «'+n+'». جرّب تاني.':e&&e.message==='proc'?'«'+n+'» اترفع بس جوجل ما خلّصش تجهيزه. جرّب كمان شوية.':'ما قدرتش أقرا «'+n+'».');render()})}
  function cut(t){var L=60000;return t.length>L?t.slice(0,L)+'\n[… الملف أطول من كده، والباقي اتقطع]':t}
  // ملف كبير لـGemini: بيترفع عندهم ويتمسح لوحده بعد يومين. الفيديو بيفضل «بيتجهز» شوية، فبنستنى لحد ما يبقى جاهز
  function upload(f,mime){var key=A.getKey('gemini'),G='https://generativelanguage.googleapis.com';
    return fetch(G+'/upload/v1beta/files',{method:'POST',headers:{'x-goog-api-key':key,'X-Goog-Upload-Protocol':'resumable','X-Goog-Upload-Command':'start','X-Goog-Upload-Header-Content-Length':String(f.size),'X-Goog-Upload-Header-Content-Type':mime,'content-type':'application/json'},body:JSON.stringify({file:{display_name:f.name}})})
      .then(function(r){var u=r.headers.get('x-goog-upload-url');if(!r.ok||!u)throw new Error('up');return fetch(u,{method:'POST',headers:{'X-Goog-Upload-Offset':'0','X-Goog-Upload-Command':'upload, finalize'},body:f})})
      .then(function(r){return r.json().then(null,function(){throw new Error('up')})}).then(function(j){if(!j.file||!j.file.uri)throw new Error('up');return ready(j.file,0)});
    function ready(fl,n){if(!fl.state||fl.state==='ACTIVE')return fl.uri;if(fl.state==='FAILED'||n>=45)throw new Error('proc');
      return new Promise(function(ok){setTimeout(ok,2000)}).then(function(){return fetch(G+'/v1beta/'+fl.name,{headers:{'x-goog-api-key':key}})}).then(function(r){return r.json()}).then(function(j){return ready(j.uri?j:fl,n+1)})}}
  [['ai-cam'],['ai-gal'],['ai-file']].forEach(function(x){document.getElementById(x[0]).addEventListener('change',function(e){S.errs=[];[].forEach.call(e.target.files||[],addFile);e.target.value=''})});

  // ---- الفويس: تسجيل WAV على التليفون (16 كيلوهرتز مونو) عشان يتبعت كصوت
  function recStart(){if(A.conf().prov!=='gemini'){err('الفويس بيشتغل مع Gemini بس. استخدم 🎤 بدل كده.');return render()}
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){err('التسجيل مش متاح هنا.');return render()}
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){var Ctx=window.AudioContext||window.webkitAudioContext,ctx=new Ctx(),src=ctx.createMediaStreamSource(st),pr=ctx.createScriptProcessor(4096,1,1),chunks=[];
      pr.onaudioprocess=function(e){chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))};src.connect(pr);pr.connect(ctx.destination);
      S.rec={st:st,ctx:ctx,pr:pr,src:src,chunks:chunks,rate:ctx.sampleRate,t:0,iv:setInterval(function(){S.rec.t++;var b=document.getElementById('ai-rect');if(b)b.textContent='● بيسجّل فويس '+tm(S.rec.t);if(S.rec.t>=300)recStop(true)},1000)};S.menu=false;render()},function(){err('محتاج إذن المايك عشان تسجّل.');render()})}
  function recStop(keep){var R=S.rec;if(!R)return;S.rec=null;clearInterval(R.iv);try{R.src.disconnect();R.pr.disconnect();R.st.getTracks().forEach(function(t){t.stop()});R.ctx.close()}catch(e){}
    if(keep&&R.t>0){var wav=toWav(R.chunks,R.rate);S.att.push({label:'🎙️ فويس '+tm(R.t),part:{file:{mime:'audio/wav',data:b64(wav),name:'فويس.wav'}}})}
    else if(keep)err('الفويس أقصر من ثانية، ما اتضافش.');render()}
  function toWav(chunks,rate){var out=16000,len=0;chunks.forEach(function(c){len+=c.length});var all=new Float32Array(len),o=0;chunks.forEach(function(c){all.set(c,o);o+=c.length});
    var n=Math.floor(len*out/rate),buf=new ArrayBuffer(44+n*2),v=new DataView(buf),w=function(p,s){for(var i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i))};
    w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,out,true);v.setUint32(28,out*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
    for(var i=0;i<n;i++){var x=Math.max(-1,Math.min(1,all[Math.floor(i*rate/out)]||0));v.setInt16(44+i*2,x<0?x*0x8000:x*0x7fff,true)}return buf}

  // ---- المايك: الكلام بيتكتب في الخانة بعد اللي إنت كاتبه، وتقدر تعدّله قبل «ابعت» (أو يتبعت لوحده لو الإعداد شغال)
  function micStop(){S.lis=false;if(N&&N.unlisten)N.unlisten();render()}
  // أندرويد بيقفل السماع لوحده عند أي سكتة: من غير «ابعت لوحده» بنفتحه تاني على طول لحد ما تدوس 🎤 أو «ابعت»
  function micStart(){if(!N||!N.isNative()||!N.listen){err('المايك بيشتغل على التليفون بس.');return render()}
    var q=document.getElementById('ai-q'),base=q&&q.value.trim()?q.value.trim()+' ':'';S.lis=true;S.errs=[];S.micE=0;S.micF=0;render();micRun(base)}
  function micRun(base){var id=S.micId=(S.micId||0)+1,t0=Date.now(),got=false;
    N.listen(function(t){if(id!==S.micId||!S.lis)return;if(t)got=true;var v=base+t;S.draft=v;var q3=document.getElementById('ai-q');if(q3)q3.value=v},function(){if(id!==S.micId||!S.lis)return;
      var q4=document.getElementById('ai-q');if(q4)S.draft=q4.value;var v=S.draft.trim();
      if(A.conf().auto){S.lis=false;render();if(v&&v!==base.trim()){S.draft='';send(v)}return}
      S.micE=got?0:S.micE+1;S.micF=(!got&&Date.now()-t0<1500)?S.micF+1:0;
      // سكوت طويل (حوالي دقيقة) أو المايك بيقفل على طول: نقفله بدل ما يفضل يعيد
      if(S.micE>=12||S.micF>=3){S.lis=false;if(S.micF>=3)err('المايك وقف. دوس 🎤 تاني.');render();return}
      micRun(v?v+' ':'')})
      .then(function(r){if(id!==S.micId)return;if(!r||!r.ok){S.lis=false;err(r&&r.why==='perm'?'محتاج إذن المايك. اسمح بيه من إعدادات التليفون.':'التعرف على الكلام مش متاح على التليفون ده.');render()}})}

  // ---- الأحداث
  fab.addEventListener('click',open);
  box.addEventListener('click',function(e){var t=e.target,b=t.closest('button,[data-a]');if(!b||b.disabled)return;var d=b.dataset;
    if(d.a==='bg'){if(t===b)close();return}
    if(d.a==='close')return close();
    if(d.a==='new'){Y.confirm('تبدأ محادثة جديدة؟','الكلام اللي فات هيتشال من الشات (التعديلات اللي اتنفّذت بتفضل في السجل).',fresh,'ابدأ جديدة','لأ');return}
    if(d.a==='stop'){A.abort();return}
    if(d.a==='set'){if(MINI){if(H)H.openMain({to:'ai-set'});return}close();try{location.hash='prefs'}catch(x){}frame.src='settings.html#ai';return}
    if(d.a==='full'){persist();if(H)H.openMain({to:'chat'});return}
    if(d.a==='menu'){S.menu=!S.menu;return render()}
    if(d.a==='scr'||d.a==='reg')return grab(d.a==='reg');
    if(d.a==='scrno'){S.scr=null;return render()}
    if(d.a==='scrok'){var c=S.scr;S.scr=null;if(c&&S.att.length<10)S.att.push({label:c.label,part:c.part});render();var q4=document.getElementById('ai-q');if(q4)q4.focus();return}
    if(d.rt){var ix=d.rt.split(':'),m2=S.msgs.filter(function(x){return x.t==='p'&&x.id===+ix[0]})[0],p2=m2&&m2.pend[+ix[1]];if(!p2||!p2.P.rt||p2.saved)return;
      if(X().addRoutine(p2.P.rt))p2.saved=true;else S.errs=['ما قدرتش أحفظ الروتين (الحد 50).'];return render()}
    if(d.a==='mic'){return S.lis?micStop():micStart()}
    if(d.a==='recno')return recStop(false);if(d.a==='recok')return recStop(true);
    if(d.att){S.menu=false;if(d.att==='voice')return recStart();document.getElementById('ai-'+d.att).click();return render()}
    if(d.attdel!==undefined){S.att.splice(+d.attdel,1);return render()}
    if(d.chip!==undefined){var c=CH[+d.chip];if(c[1]==='cam'){if(!S.draft.trim()){S.draft='سجّل الأكل اللي في الصورة';var q=document.getElementById('ai-q');if(q)q.value=S.draft}document.getElementById('ai-cam').click();return}return send(c[1])}
    var m;if(d.do||d.no){m=S.msgs.filter(function(x){return x.id===+(d.do||d.no)&&x.t==='p'})[0];if(m&&m.st==='wait')decide(m,!!d.do);return}
    if(d.q){var a=d.q.split(':'),mm=S.msgs.filter(function(x){return x.t==='p'&&x.st==='wait'}).pop();if(!mm)return;var it=mm.pend[+a[0]].P.items[+a[1]];it.qty=Math.max(0.5,Math.round((it.qty+ +a[2])*2)/2);return render()}
    if(d.undo)return undo(d.undo)});
  box.addEventListener('change',function(e){var d=e.target.dataset;if(d.pick!==undefined){var mm=S.msgs.filter(function(x){return x.t==='p'&&x.st==='wait'}).pop();if(mm)mm.pend[+d.pick].pick=e.target.checked}});
  box.addEventListener('input',function(e){if(e.target.id==='ai-q')S.draft=e.target.value});
  box.addEventListener('submit',function(e){e.preventDefault();var q=document.getElementById('ai-q'),v=q.value;if(S.lis)micStop();send(v)});
  box.addEventListener('keydown',function(e){if(e.key==='Escape'&&S.open&&!document.querySelector('.ov'))close();
    // التركيز يفضل جوه الشات
    if(e.key==='Tab'&&S.open){var f=[].filter.call(box.querySelectorAll('button,input,[tabindex]'),function(x){return !x.disabled&&x.offsetParent!==null});if(!f.length)return;var first=f[0],last=f[f.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
  // زرار الرجوع: يقفل رسالة التأكيد، أو القايمة، أو الشات الأول
  var back0=window.yawmiBack;window.yawmiBack=function(){if(S.open&&!document.getElementById('lock')){var ov=document.querySelector('.ov #dlg-no');if(ov){ov.click();return 'ai-dlg'}if(S.menu){S.menu=false;render();return 'ai-menu'}close();return 'ai'}return back0?back0():null};
  window.YAIUI={open:open,close:close,state:S,send:send};
  // شريط تحت الصفحة (مؤقت الراحة): الزرار يطلع فوقه عشان ما يغطّيش زراير الشريط
  window.addEventListener('message',function(ev){if(ev.data&&ev.data.yawmiBar!==undefined)fab.classList.toggle('up',!!ev.data.yawmiBar)});
  if(frame)frame.addEventListener('load',function(){fab.classList.remove('up')});
  // رجعت للتطبيق بعد الشات الصغير: المحادثة الأحدث
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&!S.busy&&restore())render()});
  window.addEventListener('storage',function(e){if(e.key===CK&&!S.busy&&restore())render()});
  window.addEventListener('focus',function(){if(!S.busy&&restore())render()});
  restore();if(MINI){S.open=!document.getElementById('lock');render();if(H)H.onLaunch(function(d){if(d.from)MINI.from=d.from;if(!S.busy)restore();render()})}
  // القفل برقم سري: الشات والزرار بيختفوا تمامًا لحد ما يتفتح
  function lockSync(){var L=!!document.getElementById('lock');if(L&&S.open&&!MINI)close();if(!L&&MINI&&!S.open){S.open=true;render()}fab.hidden=L||S.open;box.hidden=L;if(L){fab.setAttribute('inert','');box.setAttribute('inert','')}else{fab.removeAttribute('inert');box.removeAttribute('inert')}}
  if(window.MutationObserver)new MutationObserver(lockSync).observe(phone,{childList:true});lockSync();
})();
