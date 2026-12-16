// شات المساعد فوق كل الشاشات: زرار «✦ اسأل»، ورقة الشات، الاقتراحات و«نفّذ»/«ارجع فيه»، الصوت، والمرفقات.
// بيشتغل في index.html (برّه الإطار) عشان يفضل فاتح وإنت بتتنقل بين الشاشات.
// الشكل: الهيكل (الرأس وخانة الكتابة) بيتبني مرة واحدة لما الشات يتفتح، والكلام بس هو اللي بيتحدّث،
// عشان الكيبورد ما يضيّعش حروف وإنت بتكتب.
(function(){
  var Y=window.Y,A=window.YAI,N=window.YawmiNative,phone=document.getElementById('phone'),frame=document.getElementById('frame');
  if(!Y||!A||!phone)return;
  // نافذة الشات الصغيرة (mini.html): من غير زرار، وبتقفل النافذة نفسها
  var MINI=window.YAI_MINI||null,H=N&&N.home,CK='yawmi-ai-chat',AK='yawmi-ai-chats';
  var MAX=15*1024*1024,BIGMAX=200*1024*1024,LONG=40;
  var STOPGAP=1500;
  var S={open:false,rev:0,msgs:[],busy:false,att:[],menu:false,lis:false,rec:null,chat:null,errs:[],draft:'',scr:null,grab:false,pop:null,live:null,tr:false,hq:'',cid:0,toast:'',stick:true},seq=0;
  // المرحلة 5: «اسأل عن الشاشة» و«حدّد جزء» في النافذة الصغيرة بس (ai_screen.js)
  function X(){return window.YSCR||null}
  function canScr(){var x=X();return !!(MINI&&x&&x.on()&&x.native())}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function fmtText(t){return esc(t).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>')}
  var PN={gemini:'Gemini',claude:'Claude',or:'OpenRouter',local:'على التليفون'};
  var CH=[['فاضل إيه النهارده؟','المهام والوجبات','فاضل إيه النهارده؟'],['علّم اللي خلصته','بيستنى «نفّذ»','علّم اللي خلصته النهارده لحد دلوقتي'],['صوّر الأكل','يقدّر البروتين','cam'],['إزاي أسبوعي؟','ملخص المتابعة','إزاي أسبوعي؟ لخّصلي آخر 7 أيام']];
  // الأنواع اللي بتتقبل: صور، فيديو، صوت، PDF، أوفيس الجديد، نص
  var OK_EXT=['pdf','docx','xlsx','pptx','txt','csv'];
  // كل خطأ: عنوان واضح + تعمل إيه (والسبب نفسه في الرسالة)
  var KIND={offline:['مفيش نت','شغّل الواي فاي أو البيانات، وبعدين دوس «جرّب تاني». رسالتك محفوظة.'],bg:['الطلب اتقطع','هبعتها تاني لوحدي أول ما ترجع للتطبيق. ولو ما اتبعتتش، دوس «جرّب تاني».'],
    net:['الرسالة ما وصلتش','اتأكد إن النت شغال، وبعدين دوس «جرّب تاني».'],timeout:['الرد اتأخر','دوس «جرّب تاني»، ولو فيه مرفق كبير ابعته لوحده.'],stopped:['وقّفت الرد','لو عاوزه يكمّل دوس «جرّب تاني».'],
    key:['مشكلة في المفتاح','افتح إعدادات المساعد وحط مفتاح جديد، ودوس «جرّب الاتصال».'],nokey:['مفيش مفتاح','دوس «افتح إعدادات المساعد» وحط المفتاح.'],limit:['وصلت لحد الطلبات','استنى شوية وبعدين دوس «جرّب تاني».'],
    model:['الموديل مش موجود','اختار موديل تاني من إعدادات المساعد.'],server:['الخدمة واقفة دلوقتي','دي مشكلة عند الخدمة مش عندك. جرّب كمان دقيقة.'],big:['الرسالة كبيرة','ابدأ محادثة جديدة أو صغّر المرفق.'],
    refused:['الخدمة رفضت الطلب','جرّب تصيغ الطلب بشكل تاني.'],empty:['مفيش رد','دوس «جرّب تاني».'],
    nomodel:['الموديل لسه ما اتحمّلش','افتح إعدادات المساعد ودوس «حمّل الموديل».'],local:['الموديل اللي على التليفون ما ردّش','دوس «جرّب تاني». لو اتكررت جرّب الموديل الأخف (E2B) من إعدادات المساعد.'],nolocal:['شغال على التليفون بس','افتح يومي على تليفونك الأندرويد، أو اختار خدمة تانية من إعدادات المساعد.'],
    notool:['الطلب ده محتاج Gemini','لما النت يرجع دوس «ابعتها لـ Gemini المرة دي».'],localatt:['المرفقات محتاجة Gemini','لما النت يرجع دوس «ابعتها لـ Gemini المرة دي»، أو ابعت سؤالك من غير مرفق.'],other:['حصلت مشكلة','دوس «جرّب تاني». لو اتكررت شوف «التفاصيل».']};
  var SETK={key:1,nokey:1,model:1,nomodel:1,nolocal:1};
  // الطلب محتاج حاجة الموديل اللي على التليفون ما بيعملهاش لسه: ممكن يتبعت لـ Gemini المرة دي
  var ALT={notool:1,localatt:1};
  // من غير مفتاح Gemini: الكارت بيقول تعمل إيه بالظبط، وفيه زرار للإعدادات
  var ALTNK='الموديل اللي على التليفون بيرد على الأسئلة بس. الواتساب والمكالمات والمنبه وتعديل يومك بيعملهم Gemini: حط مفتاحه (ببلاش) من إعدادات المساعد، والطلبات دي هتروح له لوحدها.';

  var fab=document.createElement('button');fab.type='button';fab.className='ai-fab';fab.id='ai-fab';fab.innerHTML='✦<span class="ai-fabt">&nbsp;اسأل</span>';fab.setAttribute('aria-label','اسأل المساعد');fab.setAttribute('aria-haspopup','dialog');phone.appendChild(fab);
  // وإنت بتنزل في الصفحة الزرار بيصغر لدايرة ✦ عشان ما يغطّيش، ولما تقف بيرجع كبير
  if(frame){var fabT=0,fabY=0,fabH=function(){try{var w=frame.contentWindow;if(!w||w.yawmiFab)return;w.yawmiFab=1;fabY=w.scrollY||0;fab.classList.remove('sm');
    w.addEventListener('scroll',function(){var y=w.scrollY||0;if(y>fabY+2)fab.classList.add('sm');fabY=y;clearTimeout(fabT);fabT=setTimeout(function(){fab.classList.remove('sm')},1200)},{passive:true})}catch(e){}};
    frame.addEventListener('load',fabH);try{if(frame.contentDocument&&frame.contentDocument.readyState==='complete')fabH()}catch(e){}}
  var box=document.createElement('div');box.id='ai';phone.appendChild(box);
  var files=document.createElement('div');files.hidden=true;files.innerHTML='<input type="file" id="ai-cam" accept="image/*" capture="environment"><input type="file" id="ai-gal" accept="image/*,video/*" multiple><input type="file" id="ai-file" accept=".pdf,.docx,.xlsx,.pptx,.doc,.xls,.txt,.csv,audio/*,application/pdf" multiple>';phone.appendChild(files);
  function refresh(){try{if(frame)frame.contentWindow.postMessage({yawmiRefresh:1},'*')}catch(e){}if(N)N.sync().catch(function(){});if(window.YHome)window.YHome.soon()}
  function hasKey(){var p=A.conf().prov;if(p==='local'){var c=A.lcache()[A.modelOf('local')];return !(c&&c.have===false)}return !!A.getKey(p)}
  function canAlt(i){return i===S.msgs.length-1&&!!A.getKey('gemini')&&!!S.lastParts}
  function err(t){if(S.errs.indexOf(t)<0)S.errs.push(t)}
  function $(id){return document.getElementById(id)}
  function toast(t){S.toast=t;render();clearTimeout(toast.t);toast.t=setTimeout(function(){S.toast='';render()},1800)}

  // ---- حفظ المحادثة: بتكمل بين الشات الصغير والتطبيق، وبعد ما التطبيق يتقفل. برّه النسخة الاحتياطية
  function persist(force){if(S.busy&&!force)return;try{var o=JSON.parse(localStorage.getItem(CK)||'null');if(o&&o.rev>S.rev)return;
    // اتمسحت من برّه (مسح كل البيانات): ما نرجّعهاش
    if(!o&&S.rev>0){S.rev=0;S.msgs=[];S.chat=null;return}
    var msgs=S.msgs.slice(-60).map(function(m){if(m.t!=='p')return{t:m.t,x:m.x,att:m.att,key:m.key,kind:m.kind,d:m.d,rt:m.rt};
      var cur=m.st==='wait'&&S.chat&&m.chat===S.chat&&S.chat.wait&&m.pend===S.chat.wait.pend;
      return cur?{t:'p',id:m.id,w:1}:{t:'p',id:m.id,st:m.st==='wait'||m.st==='run'?'end':m.st,pend:m.pend.map(function(p){return{id:p.id,P:{h:p.P.h,l:p.P.l,items:p.P.items,rows:p.P.rows,note:p.P.note,go:p.P.go,rt:p.P.rt},saved:p.saved,st:m.st==='wait'&&p.st==='wait'?'no':m.st==='run'&&p.st==='wait'?'run':p.st,log:p.log,u:p.u,ext:p.ext,note:p.note,err:p.err}})}});
    var d={rev:Date.now(),seq:seq,cid:S.cid,msgs:msgs,chat:S.chat?S.chat.dump():null},j=JSON.stringify(d);if(j.length>1500000){d.chat=null;j=JSON.stringify(d)}
    localStorage.setItem(CK,j);S.rev=d.rev;if(window.YHome)window.YHome.soon()}catch(e){}}
  function newer(){try{var o=JSON.parse(localStorage.getItem(CK)||'null');return !!o&&o.rev>S.rev}catch(e){return false}}
  function restore(){var o;try{o=JSON.parse(localStorage.getItem(CK)||'null')}catch(e){}if(!o||!Array.isArray(o.msgs)||!(o.rev>S.rev))return false;
    var ch=o.chat?A.Chat.load(o.chat):null;S.chat=ch;seq=Math.max(seq,+o.seq||0);S.rev=o.rev;S.cid=+o.cid||0;
    S.msgs=o.msgs.filter(function(m){return m&&typeof m==='object'}).map(function(m){if(m.t!=='p')return m;
      if(m.w)return ch&&ch.wait?{t:'p',id:m.id,st:'wait',pend:ch.wait.pend,chat:ch}:{t:'p',id:m.id,st:'end',pend:[],chat:ch};
      return{t:'p',id:m.id,st:m.st||'end',pend:Array.isArray(m.pend)?m.pend:[],chat:ch}}).filter(function(m){return m.t!=='p'||m.pend.length});
    return true}
  // ---- المحادثات القديمة (☰): بتتحفظ على التليفون بس، وبرّه النسخة الاحتياطية
  function arch(){try{var a=JSON.parse(localStorage.getItem(AK)||'[]');return Array.isArray(a)?a.filter(function(x){return x&&x.id&&Array.isArray(x.msgs)}):[]}catch(e){return[]}}
  function archSave(a){a.sort(function(x,y){return y.at-x.at});a=a.slice(0,30);
    for(var i=a.length-1;i>0;i--){if(JSON.stringify(a).length<2500000)break;a[i].chat=null}
    while(a.length&&JSON.stringify(a).length>3000000)a.pop();try{localStorage.setItem(AK,JSON.stringify(a))}catch(e){}}
  function titleOf(msgs){var u=msgs.filter(function(m){return m.t==='u'})[0];var t=u?String(u.x||'').replace(/\s+/g,' ').trim():'';return t?(t.length>40?t.slice(0,40)+'…':t):'محادثة فيها مرفق'}
  function archive(){if(!S.msgs.some(function(m){return m.t==='u'}))return;persist(true);var o;try{o=JSON.parse(localStorage.getItem(CK)||'null')}catch(e){}if(!o)return;
    var a=arch().filter(function(x){return x.id!==S.cid});a.push({id:S.cid||Date.now(),t:titleOf(S.msgs),at:Date.now(),msgs:o.msgs,chat:o.chat,seq:o.seq});archSave(a)}
  function openOld(id){var it=arch().filter(function(x){return x.id===id})[0];if(!it||S.busy)return;if(id===S.cid){S.pop=null;return render()}archive();
    S.chat=it.chat?A.Chat.load(it.chat):null;seq=Math.max(seq,+it.seq||0);S.cid=it.id;S.att=[];S.errs=[];S.scr=null;S.live=null;
    S.msgs=it.msgs.filter(function(m){return m&&typeof m==='object'}).map(function(m){if(m.t!=='p')return m;return{t:'p',id:m.id,st:m.st&&m.st!=='wait'?m.st:'end',pend:Array.isArray(m.pend)?m.pend:[],chat:S.chat}}).filter(function(m){return m.t!=='p'||m.pend.length});
    S.pop=null;S.stick=true;persist(true);render()}
  function delOld(id){var it=arch().filter(function(x){return x.id===id})[0];if(!it)return;
    Y.confirm('تمسح المحادثة؟','«'+it.t+'» هتتمسح من التليفون.',function(){archSave(arch().filter(function(x){return x.id!==id}));render()},'امسح','لأ')}

  // ---- الرسم: الكلام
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
  function errCard(m,i){var k=KIND[m.kind]||(m.kind?KIND.other:null),nk=ALT[m.kind]&&!A.getKey('gemini');if(nk)k=[k[0],ALTNK];
    if(!k&&!m.key)return '<div class="ai-b e" role="alert">'+esc(m.x)+'</div>';
    if(m.key&&!k)k=KIND.nokey;
    return '<div class="ai-b e ai-err" role="alert"><b class="h">⚠️ '+esc(k[0])+'</b><p>'+esc(m.x)+'</p><p class="do"><b>تعمل إيه:</b> '+esc(k[1])+'</p><div class="ai-row">'
      +(ALT[m.kind]&&canAlt(i)?'<button type="button" class="ai-btn p" data-a="viagem"'+(S.busy?' disabled':'')+'>ابعتها لـ Gemini المرة دي</button>':'')
      +(m.rt!==undefined&&m.kind!=='nokey'&&!SETK[m.kind]&&!ALT[m.kind]?'<button type="button" class="ai-btn p" data-retry="'+i+'"'+(S.busy?' disabled':'')+'>↻ جرّب تاني</button>':'')
      +(m.key||SETK[m.kind]||nk?'<button type="button" class="ai-btn p" data-a="set">افتح إعدادات المساعد</button>':'')
      +(m.d?'<button type="button" class="ai-btn" data-det="'+i+'" aria-expanded="'+!!m.open+'">التفاصيل</button>':'')
      +(m.kind!=='nokey'?'<button type="button" class="ai-btn" data-rep="'+i+'">ابعت تقرير المشكلة</button>':'')+'</div>'
      +(m.d&&m.open?'<pre class="ai-det2" dir="ltr">'+esc(m.d)+'</pre>':'')+'</div>'}
  // آخر رسالة من المستخدم تقدر «تجرّب تاني» أو «تعدّلها»، لو ما فيش تعديل اتنفّذ بعدها
  function lastU(){for(var i=S.msgs.length-1;i>=0;i--)if(S.msgs[i].t==='u')return i;return -1}
  function canRedo(){var i=lastU();if(i<0||S.busy||!S.chat||!S.chat.mark)return false;
    return !S.msgs.slice(i+1).some(function(m){return m.t==='p'&&m.pend.some(function(p){return p.st==='done'||p.st==='run'})})}
  function chatHtml(){var h='',lu=lastU(),la=-1;S.msgs.forEach(function(m,i){if(m.t==='a')la=i});
    if(!S.msgs.length)h+='<div class="ai-hi"><div class="ai-logo" aria-hidden="true">✦</div><b>أهلًا، أقدر أساعدك في إيه؟</b><span>اسأل، أو صوّر أكلك، أو قول اللي خلصته. أي تعديل بيستنى «نفّذ».</span>'
      +'<div class="ai-sug">'+CH.map(function(x,i){return '<button type="button" data-chip="'+i+'"'+(S.busy?' disabled':'')+'>'+esc(x[0])+'<small>'+esc(x[1])+'</small></button>'}).join('')+'</div></div>';
    S.msgs.forEach(function(m,i){
      if(m.t==='u')h+='<div class="ai-b u" dir="auto" data-um="'+i+'" role="button" tabindex="0" aria-label="رسالتك: دوس عشان تنسخها'+(i===lu?' أو تعدّلها':'')+'">'+(m.att&&m.att.length?'<span class="ai-files">'+m.att.map(function(x){return esc(x)}).join('<br>')+'</span>':'')+fmtText(m.x)+'</div>';
      else if(m.t==='a')h+='<div class="ai-b a" dir="auto">'+(m.via?'<small class="ai-via">رد من '+esc(m.via)+'</small>':'')+fmtText(m.x)+'</div><div class="ai-acts"><button type="button" data-copy="'+i+'">📋 انسخ</button>'+(i===la&&i>lu&&canRedo()?'<button type="button" data-a="again">↻ جرّب تاني</button>':'')+'</div>';
      else if(m.t==='e')h+=errCard(m,i);
      else if(m.t==='p')h+=card(m)});
    if(S.busy)h+=S.live?'<div class="ai-b a live" dir="auto" id="ai-live">'+fmtText(S.live)+'</div>':'<div class="ai-typing" role="status"><span class="ai-dots" aria-hidden="true"><i></i><i></i><i></i></span> '+(A.lstate()==='loading'?'بيجهّز الموديل في الذاكرة… (أول رسالة بس)':A.lstate()==='think'?'لسه بيفكّر، الرد جاي…':A.lstate()==='retry'?'الاتصال وقع، بيحاول تاني…':'بيفكّر…')+'</div>';
    if(!S.busy&&S.chat&&S.chat.size()>LONG)h+='<p class="ai-note">المحادثة طولت، وده بيبطّأ ويكلّف أكتر. ابدأ محادثة جديدة (✎ فوق) لو الموضوع اتغير.</p>';
    return h}
  function midHtml(){var h='';
    if(canScr()&&!S.scr)h+='<div class="ai-chips"><button type="button" data-a="scr"'+(S.busy||S.grab?' disabled':'')+'>🔎 اسأل عن الشاشة</button><button type="button" data-a="reg"'+(S.busy||S.grab?' disabled':'')+'>✂️ حدّد جزء</button></div>';
    if(S.scr)h+=scrHtml();
    if(S.att.length)h+='<div class="ai-att">'+S.att.map(function(x,i){return '<span class="'+(x.part?'':'ld')+'">'+esc(x.label)+' <button type="button" data-attdel="'+i+'" aria-label="شيل '+esc(x.label)+'">✕</button></span>'}).join('')+'</div>';
    if(S.errs.length)h+='<p class="ai-note" role="alert">'+S.errs.map(esc).join('<br>')+'</p>';
    if(S.lis)h+='<p class="ai-note lis" role="status">🎤 بيسمعك… '+(A.conf().auto?'اتكلم، والكلام بيتكتب في الخانة':'اتكلم براحتك، ولما تخلص دوس 🎤 أو «ابعت»')+'</p>';
    if(S.toast)h+='<p class="ai-note ai-toast" role="status">'+esc(S.toast)+'</p>';
    return h}
  function popHtml(){var p=S.pop;if(!p)return '';var h='<div class="ai-pop" data-a="popbg"><div class="ai-pan'+(p==='hist'?' side':'')+'" role="dialog" aria-modal="true" aria-label="'+(p==='hist'?'المحادثات':p==='plus'?'ضيف':'رسالتك')+'">';
    if(p==='plus')h+='<b class="ai-pt">ضيف</b><button type="button" class="ai-it" data-att="cam"><span aria-hidden="true">📷</span><span>صوّر<small>صورة أكل أو ورقة</small></span></button>'
      +'<button type="button" class="ai-it" data-att="gal"><span aria-hidden="true">🖼️</span><span>صور وفيديو<small>من الألبوم</small></span></button>'
      +'<button type="button" class="ai-it" data-att="file"><span aria-hidden="true">📄</span><span>ملف<small>PDF أو Word أو Excel أو صوت</small></span></button>'
      +'<button type="button" class="ai-it" data-att="voice"><span aria-hidden="true">🎙️</span><span>فويس يتبعت كصوت<small>مع Gemini بس</small></span></button>';
    else if(p.indexOf('um:')===0){var i=+p.slice(3),m=S.msgs[i];
      h+='<b class="ai-pt">رسالتك</b><button type="button" class="ai-it" data-copy="'+i+'"><span aria-hidden="true">📋</span><span>انسخ</span></button>'
        +(i===lastU()&&canRedo()?'<button type="button" class="ai-it" data-a="edit"><span aria-hidden="true">✏️</span><span>عدّل وابعت تاني<small>الرد اللي بعدها هيتشال</small></span></button>':'')+(m?'':'')}
    else if(p==='hist'){var q=S.hq.trim().toLowerCase(),all=arch(),L=all.filter(function(x){if(!q)return true;return (x.t+' '+x.msgs.map(function(m){return m.x||''}).join(' ')).toLowerCase().indexOf(q)>-1});
      h+='<b class="ai-pt">المحادثات</b>'+(all.length>3?'<input class="ai-hq" id="ai-hq" type="search" placeholder="دوّر في المحادثات" aria-label="دوّر في المحادثات" value="'+esc(S.hq)+'">':'')
        +'<ul class="ai-hl">'+(S.msgs.some(function(m){return m.t==='u'})?'<li class="cur"><span>'+esc(titleOf(S.msgs))+'<small>الحالية</small></span></li>':'')
        +L.filter(function(x){return x.id!==S.cid}).map(function(x){return '<li><button type="button" class="ai-ho" data-ho="'+x.id+'">'+esc(x.t)+'<small>'+Y.dmy(Y.key(new Date(x.at)))+'</small></button><button type="button" class="ai-hd" data-hd="'+x.id+'" aria-label="امسح «'+esc(x.t)+'»">🗑</button></li>'}).join('')
        +(!L.length?'<li class="none">'+(q?'مفيش محادثة فيها الكلام ده.':'مفيش محادثات قديمة لسه. لما تبدأ محادثة جديدة، اللي فاتت بتتحفظ هنا.')+'</li>':'')+'</ul><small class="ai-hn">بتتحفظ على التليفون بس، ومش بتدخل في النسخة الاحتياطية. آخر 30 محادثة.</small>'}
    return h+'</div></div>'}

  // ---- الهيكل: بيتبني مرة واحدة. خانة الكتابة ما بتتبنيش تاني أبدًا وهي مفتوحة
  function shell(){box.innerHTML='<div class="ai-sheet" data-a="bg"><section class="ai-sh" role="dialog" aria-modal="true" aria-labelledby="ai-t"><header class="ai-shh">'
      +'<button type="button" class="ai-hb" data-a="hist" aria-label="المحادثات القديمة">☰</button><span class="ai-ttl"><b id="ai-t"></b><small id="ai-sub"></small></span>'
      +'<button type="button" class="ai-hb" data-a="new" aria-label="محادثة جديدة">✎</button><button type="button" class="ai-hb" data-a="close" aria-label="اقفل المساعد">✕</button></header>'
      +'<div class="ai-chat" id="ai-chat" aria-live="polite"></div><button type="button" class="ai-down" data-a="down" id="ai-down" aria-label="انزل لآخر الكلام" hidden>↓</button>'
      +'<div id="ai-mid"></div>'
      +'<form class="ai-inp" id="ai-form"><div class="ai-box">'
      +'<textarea id="ai-q" rows="1" dir="auto" placeholder="اكتب رسالتك…" autocomplete="off" aria-label="رسالتك للمساعد"></textarea>'
      +'<div class="ai-tl" id="ai-tl"><button type="button" class="ai-ic" data-a="menu" aria-label="ضيف صورة أو ملف" aria-haspopup="dialog">＋</button><span class="ai-sp"></span>'
      +'<button type="button" class="ai-ic" data-a="mic" aria-label="اتكلم بدل ما تكتب">🎤</button><button type="submit" class="ai-ic go" aria-label="ابعت">↑</button><button type="button" class="ai-ic stop" data-a="stop" aria-label="وقّف الرد">■</button></div>'
      +'<div class="ai-recbar" id="ai-rec" hidden></div></div></form>'
      +(MINI?'<button type="button" class="ai-full" data-a="full">افتح المحادثة كاملة في يومي</button>':'')
      +'<div id="ai-pops"></div></section></div>';
    var q=$('ai-q');q.value=S.draft;grow(q);
    $('ai-chat').addEventListener('scroll',function(){var c=this,far=c.scrollHeight-c.scrollTop-c.clientHeight>120;S.stick=!far;$('ai-down').hidden=!far},{passive:true})}
  function grow(q){q.style.height='auto';q.style.height=Math.min(140,Math.max(44,q.scrollHeight))+'px'}
  var lastChat='',lastN=-1;
  function render(){persist();fab.hidden=S.open||!!MINI;
    if(!S.open){if(box.firstChild)box.innerHTML='';lastChat='';return}
    if(!$('ai-form'))shell();
    var c=A.conf(),fe=document.activeElement,fk=fe&&$('ai-chat').contains(fe)&&fe.dataset?(fe.dataset.q?'[data-q="'+fe.dataset.q+'"]':fe.dataset.um?'[data-um="'+fe.dataset.um+'"]':''):'';
    $('ai-t').textContent=MINI?'مساعد يومي':'المساعد';
    $('ai-sub').textContent=c.prov==='local'?(MINI?'مساعد يومي · ':'')+'على التليفون · '+A.LOCM[A.modelOf('local')]+(hasKey()?' · من غير نت':' · الموديل لسه ما اتحمّلش'):(MINI?(MINI.from==='home'?'من الشاشة الرئيسية':'فوق التطبيق اللي انت فيه'):PN[c.prov])+(hasKey()?'':' · لسه مفيش مفتاح')+' · أي تعديل بيستنى «نفّذ»';
    var ch=$('ai-chat'),html=chatHtml();
    if(html!==lastChat){var grew=S.msgs.length!==lastN;ch.innerHTML=html;lastChat=html;lastN=S.msgs.length;if(S.stick||grew){ch.scrollTop=ch.scrollHeight;S.stick=true}$('ai-down').hidden=S.stick}
    $('ai-mid').innerHTML=midHtml();
    var ph=popHtml(),pe=$('ai-pops');if(pe.getAttribute('data-h')!==ph){pe.innerHTML=ph;pe.setAttribute('data-h',ph)}
    tools();
    if(fk){var nf=ch.querySelector(fk);if(nf&&nf.disabled)nf=nf.parentNode.querySelector('button:not([disabled])');if(nf)nf.focus()}}
  // أزرار خانة الكتابة: ↑ لما فيه حاجة تتبعت، ■ وهو بيرد، وشريط التسجيل مكان الأزرار وإنت بتسجّل
  function tools(){var q=$('ai-q');if(!q)return;var tl=$('ai-tl'),rb=$('ai-rec'),go=tl.querySelector('.go'),st=tl.querySelector('.stop'),mic=tl.querySelector('[data-a=mic]'),rec=S.rec||S.tr;
    q.hidden=!!rec;tl.hidden=!!rec;rb.hidden=!rec;
    if(rec&&!rb.firstChild||rec&&rb.getAttribute('data-m')!==(S.tr?'tr':S.rec.mode))recBar();
    go.hidden=S.busy;st.hidden=!S.busy;
    // ■ بيظهر مكان ↑ بالظبط: أول ثانية ونص مقفول، عشان الدوسة التانية (دوسة مزدوجة أو رعشة) ما توقفش الطلب اللي لسه اتبعت
    var young=S.busy&&Date.now()-(S.t0||0)<STOPGAP;st.disabled=young;clearTimeout(S.stT);if(young)S.stT=setTimeout(tools,STOPGAP-(Date.now()-S.t0)+30);go.disabled=!S.busy&&!q.value.trim()&&!S.att.length;
    mic.classList.toggle('rec',S.lis);mic.textContent=S.lis?'⏹':'🎤';mic.setAttribute('aria-label',S.lis?'وقّف الاستماع':'اتكلم بدل ما تكتب');
    $('ai-form').querySelector('[data-a=menu]').setAttribute('aria-expanded',S.pop==='plus')}
  function recBar(){var rb=$('ai-rec');rb.setAttribute('data-m',S.tr?'tr':S.rec.mode);
    if(S.tr){rb.innerHTML='<span class="ai-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="ai-trt" role="status">بيحوّل صوتك لكلام…</span>';return}
    var b='';for(var i=0;i<32;i++)b+='<i></i>';
    rb.innerHTML='<button type="button" class="ai-ic" data-a="vrno" aria-label="الغي التسجيل">✕</button><div class="ai-wave" id="ai-wave" aria-hidden="true">'+b+'</div><b class="ai-vrt" id="ai-vrt" role="timer">'+tm(S.rec.t)+'</b>'
      +'<button type="button" class="ai-ic go" data-a="vrok" aria-label="'+(S.rec.mode==='dict'?'خلصت: حوّله لكلام':'خلصت: ضيف الفويس')+'">✓</button>'
      +'<small class="ai-vrh">'+(S.rec.mode==='dict'?'بيسجّل لحد ما تدوس ✓، ومش بيقف لو سكتّ.':'فويس هيتبعت كصوت.')+'</small>'}
  // معاينة نص الشاشة قبل ما يتبعت: بعد إخفاء الأسامي والأرقام
  function scrHtml(){var c=S.scr;return '<div class="ai-scr" role="group" aria-label="نص الشاشة"><b>ده اللي هيتبعت من شاشة '+esc(c.app)+':</b><div class="ai-scrt" dir="auto" tabindex="0">'+c.lines.map(esc).join('<br>')+'</div>'
    +'<small>نص بس، من غير صورة. '+(c.named?'الأسامي اللي في جهات الاتصال بقت «شخص 1، 2…»، ':'الأسامي ما اتخبتش (جهات الاتصال مقفولة للمساعد)، ')+'والأرقام والروابط والإيميلات اتخبت.'+(c.cut?' الشاشة أطول، والباقي مش هيتبعت.':'')+(c.password?' خانة كلمة السر ما اتقريتش.':'')+'</small><div class="ai-row"><button type="button" class="ai-btn p" data-a="scrok">ضيفه للرسالة</button><button type="button" class="ai-btn" data-a="scrno">لأ</button></div></div>'}
  function grab(region){var x=X();if(!x||S.grab)return;S.grab=true;S.errs=[];render();
    x.grab(region).then(function(r){S.grab=false;if(r.cancel)return render();if(r.error){err(r.error);return render()}S.scr=r;render()},function(){S.grab=false;err('ما قدرتش أقرا الشاشة.');render()})}
  function tm(s){return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}
  function open(){S.open=true;S.errs=[];S.stick=true;render();try{if(A.warm)A.warm(S.chat)}catch(e){}setTimeout(function(){var q=$('ai-q');if(q)q.focus()},50)}
  function close(){if(S.lis)micStop();if(S.rec)recStop(false);S.pop=null;render();if(MINI){if(H)H.closeMini();return}S.open=false;S.menu=false;render();fab.focus()}

  // ---- الإرسال
  function chat(){if(!S.chat||S.chat.prov!==A.conf().prov||S.chat.model!==A.modelOf(A.conf().prov))S.chat=new A.Chat();return S.chat}
  function fail(e,rt){S.busy=false;S.live=null;A.live(null);var nokey=e&&e.message==='NOKEY';
    S.msgs.push({t:'e',x:nokey?'لسه ما حطّيتش مفتاح للمساعد. حطه من الإعدادات › المساعد.':(e&&e.message)||'حصل خطأ.',key:nokey,kind:nokey?'nokey':e&&e.kind||'other',d:e&&e.detail?String(e.detail)+(e.prov?'\n'+e.prov:'')+'\n'+new Date().toISOString():'',rt:rt,at:Date.now(),prov:e&&e.prov||'',re:!!(e&&e.retried),auto:!!(e&&e.kind==='bg'&&rt!==undefined)});S.stick=true;render();
    if(!document.hidden)setTimeout(resume,300)}
  // «ابعت تقرير المشكلة»: النسخة والموديل ونوع الخطأ والوقت بس، من غير أي كلام من المحادثة أو مرفقات
  function report(m){var c=A.conf(),p=m.prov||c.prov,x=X(),k=x&&x.full?x.full():null,b=window.YAWMI_BUILD,el=Y.errlog(),cnt={},d=new Date(m.at||Date.now()),z=function(n){return('0'+n).slice(-2)};
    el.forEach(function(e){cnt[e.name]=(cnt[e.name]||0)+1});var av=/Android [\d.]+/.exec(navigator.userAgent||'');
    return ['تقرير مشكلة في «يومي» (من غير أي كلام من المحادثة)','النسخة: '+(b?'بناء '+b:'مش معروفة')+(k===true?' (الكاملة)':k===false?' (الأساسية)':''),
      'الخدمة: '+p+' · الموديل: '+A.modelOf(p,c),'الخطأ: '+(m.kind||'other')+(m.d?' · '+String(m.d).split('\n')[0].slice(0,80):'')+(m.re?' · بعد إعادة تلقائية':''),
      'الوقت: '+z(d.getDate())+'/'+z(d.getMonth()+1)+'/'+d.getFullYear()+' '+z(d.getHours())+':'+z(d.getMinutes()),'النت: '+(navigator.onLine===false?'مقفول':'شغال')+(av?' · '+av[0]:''),
      'أخطاء التطبيق: '+(el.length?el.length+' ('+Object.keys(cnt).map(function(n){return n+' '+cnt[n]}).join('، ')+')':'مفيش')].join('\n')}
  // الطلب اتقطع لما التطبيق راح في الخلفية: أول ما يرجع بيتبعت تاني لوحده (مرة واحدة، ولو لسه آخر حاجة في الشات وفي خلال 10 دقايق)
  function resume(){if(document.hidden||S.busy)return;var i=S.msgs.length-1,m=S.msgs[i];if(!m||m.t!=='e'||!m.auto)return;m.auto=false;if(Date.now()-(m.at||0)>600000)return render();retry(i)}
  function got(r,ch){S.busy=false;S.live=null;A.live(null);if(r.text)S.msgs.push({t:'a',x:X()?X().unmask(r.text):r.text,via:r.via});if(r.pending&&r.pending.length)S.msgs.push({t:'p',id:++seq,pend:r.pending,st:'wait',chat:ch});
    else if(!r.text&&!r.stale)S.msgs.push({t:'e',x:'مفيش رد من الخدمة. جرّب تاني.',kind:'empty'});S.stick=true;render()}
  function liveOn(){A.live(function(t){S.live=X()?X().unmask(t):t;var el=$('ai-live');if(el){el.innerHTML=fmtText(S.live);var c=$('ai-chat');if(S.stick)c.scrollTop=c.scrollHeight}else render()})}
  // الرسالة نفسها بتتحفظ مع الخطأ (rt) عشان «جرّب تاني» يبعتها تاني من غير ما تكتبها
  function go(parts,rt){S.busy=true;S.t0=Date.now();S.live=null;S.stick=true;render();var ch;try{ch=chat();S.lastParts=parts;
    if(navigator.onLine===false&&offOk(parts))return viaLocal(parts,rt);
    liveOn();ch.send(parts).then(function(r){got(r,ch)},function(e){if(e&&ALT[e.kind]&&ch.prov==='local'&&navigator.onLine!==false&&A.getKey('gemini'))toGem(parts);else if(e&&(e.kind==='offline'||e.kind==='net')&&offOk(parts))viaLocal(parts,rt);else fail(e,rt)});persist(true)}catch(e){fail(e,rt)}}
  // مفيش نت: الموديل اللي على التليفون بيرد بداله، والمحادثة الأساسية بتفضل فاكرة الكلام عشان لما النت يرجع تكمّل عادي
  function offOk(parts){var c=A.conf(),a=Y.settings().ai||{};return c.prov!=='local'&&a.offLocal!==false&&!!A.localReady&&A.localReady()&&parts.every(function(p){return p.text!==undefined})}
  function msgTurns(){var t=[];S.msgs.forEach(function(m){if(m.t==='u'&&m.x)t.push({u:true,t:m.x});else if(m.t==='a'&&m.x)t.push({u:false,t:m.x})});return t}
  function viaLocal(parts,rt){var main=chat(),u=S.msgs[lastU()];
    // نفس محادثة التليفون بتكمّل طول ما مفيش رسايل جات من برّه، عشان الموديل ما يعيدش قراية الكلام كله
    if(!S.off||S.offC!==main||S.offN!==S.msgs.length-1){S.off=new A.Chat('local');S.off.seed(msgTurns().slice(0,-1).slice(-10));S.offC=main}
    var lc=S.off;liveOn();
    lc.send(parts).then(function(r){r.via='الموديل اللي على التليفون، عشان مفيش نت';if(r.text&&u)main.seed([{u:true,t:u.x||''},{u:false,t:r.text}]);main.mark=null;got(r,lc);S.offN=S.msgs.length;persist(true)},function(e){fail(e,rt)})}
  function send(text){text=String(text||'').trim();if(S.busy||(!text&&!S.att.length))return;
    if(S.att.some(function(x){return !x.part})){S.errs=['استنى لحد ما المرفقات تجهز.'];return render()}
    S.errs=[];S.pop=null;var att=S.att.slice(),parts=[];S.att=[];att.forEach(function(x){parts.push(x.part)});parts.push({text:text||'شوف المرفق.'});
    // اقتراحات قديمة ما اتردش عليها بتتلغي
    S.msgs.forEach(function(m){if(m.t==='p'&&m.st==='wait'){m.st='no';m.pend.forEach(function(p){p.st='no'})}});
    if(!S.cid)S.cid=Date.now();S.lastAtt=att;
    S.msgs.push({t:'u',x:text,att:att.map(function(x){return x.label})});S.draft='';var qe=$('ai-q');if(qe){qe.value='';grow(qe)}
    go(parts,att.length?undefined:text)}
  function retry(i){var m=S.msgs[i];if(!m||S.busy)return;S.msgs.splice(i,1);
    var parts=S.lastParts&&lastU()===S.msgs.length-1?S.lastParts:m.rt!==undefined?[{text:m.rt||'شوف المرفق.'}]:null;if(!parts)return render();go(parts,m.rt)}
  // «جرّب تاني» على آخر رد، و«عدّل» على آخر رسالة: المحادثة بترجع لقبلها
  function again(){if(!canRedo())return;var i=lastU(),u=S.msgs[i],parts=S.lastParts||[{text:u.x||'شوف المرفق.'}];if(!S.chat.rewind())return;S.msgs.length=i+1;S.chat.mark=null;go(parts,u.att&&u.att.length?undefined:u.x)}
  // «ابعتها لـ Gemini المرة دي»: نفس الرسالة (بمرفقاتها) لـ Gemini، ومعاها آخر الكلام عشان يفهم، والرد يتسجّل في محادثة التليفون
  function viaGem(){var i=S.msgs.length-1,m=S.msgs[i];if(S.busy||!m||m.t!=='e'||!ALT[m.kind]||!canAlt(i))return;S.msgs.splice(i,1);toGem(S.lastParts)}
  // الموديل اللي على التليفون ما بيعملش الطلب ده (واتساب، مكالمة، تعديل…) والنت شغال ومفتاح Gemini موجود: بيروح لـ Gemini لوحده
  function toGem(parts){var u=S.msgs[lastU()];S.busy=true;S.t0=Date.now();S.live=null;S.stick=true;render();var ch=new A.Chat('gemini'),lc=S.chat;
    try{ch.seed(lc&&lc.turns?lc.turns().slice(-10):[]);liveOn();ch.send(parts).then(function(r){r.via='Gemini';if(lc&&r.text&&u)lc.note(u.x||'',r.text);got(r,ch)},function(e){fail(e)});persist(true)}catch(e){fail(e)}}
  function edit(){if(!canRedo())return;var i=lastU(),u=S.msgs[i];if(!S.chat.rewind())return;S.msgs.length=i;S.pop=null;
    if(u.att&&u.att.length&&S.lastAtt)S.att=S.lastAtt.slice();var q=$('ai-q');S.draft=u.x||'';if(q){q.value=S.draft;grow(q)}render();if(q)q.focus()}
  function copy(t,msg){var ok=function(){toast(msg||'اتنسخ')};try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,function(){old()});return}}catch(e){}old();
    function old(){var a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){toast('ما قدرتش أنسخ')}document.body.removeChild(a)}}
  function decide(m,yes){if(S.busy)return;if(newer()){restore();render();return}var ok={},edit={};m.pend.forEach(function(p){if(yes&&p.pick!==false)ok[p.id]=true;if(p.P.items)edit[p.id]=p.P});
    var ch=m.chat;m.st='run';S.busy=true;S.t0=Date.now();render();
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
  function fresh(){archive();S.chat=null;S.off=null;S.msgs=[];S.att=[];S.errs=[];S.rev=0;S.scr=null;S.cid=0;S.live=null;S.lastParts=null;S.lastAtt=null;S.pop=null;if(X())X().reset();try{localStorage.removeItem(CK)}catch(e){}render()}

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
  // ---- الصوت: تسجيل WAV (16 كيلوهرتز مونو). «dict» بيتحول لكلام في الخانة، و«voice» بيتبعت كصوت
  function canDict(){return !!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&A.getKey('gemini'))}
  function recStart(mode){if(mode==='voice'&&A.conf().prov!=='gemini'){err('الفويس بيشتغل مع Gemini بس. استخدم 🎤 بدل كده.');return render()}
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){if(mode==='dict')return micStart();err('التسجيل مش متاح هنا.');return render()}
    S.errs=[];navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){var Ctx=window.AudioContext||window.webkitAudioContext,ctx=new Ctx(),src=ctx.createMediaStreamSource(st),pr=ctx.createScriptProcessor(4096,1,1),an=ctx.createAnalyser(),chunks=[];
      an.fftSize=64;src.connect(an);pr.onaudioprocess=function(e){chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))};src.connect(pr);pr.connect(ctx.destination);
      var lv=new Uint8Array(an.frequencyBinCount);
      S.rec={mode:mode,st:st,ctx:ctx,pr:pr,src:src,an:an,chunks:chunks,rate:ctx.sampleRate,t:0,iv:setInterval(function(){if(!S.rec)return;S.rec.t++;var b=$('ai-vrt');if(b)b.textContent=tm(S.rec.t);if(S.rec.t>=300)recStop(true)},1000),
        wv:setInterval(function(){var w=$('ai-wave');if(!w||!S.rec)return;an.getByteFrequencyData(lv);[].forEach.call(w.children,function(x,i){x.style.height=Math.max(3,Math.round((lv[i%lv.length]||0)/255*30))+'px'})},120)};S.pop=null;render()},
      function(){if(mode==='dict'&&N&&N.isNative&&N.isNative())return micStart();err('محتاج إذن المايك عشان تسجّل.');render()})}
  function recStop(keep){var R=S.rec;if(!R)return;S.rec=null;clearInterval(R.iv);clearInterval(R.wv);try{R.src.disconnect();R.pr.disconnect();R.st.getTracks().forEach(function(t){t.stop()});R.ctx.close()}catch(e){}
    if(!keep){render();return}
    if(R.t<1&&R.chunks.length<4){err(R.mode==='dict'?'التسجيل أقصر من ثانية. دوس 🎤 واتكلم.':'الفويس أقصر من ثانية، ما اتضافش.');return render()}
    var wav=b64(toWav(R.chunks,R.rate)),len=tm(Math.max(1,R.t)),asVoice=function(){S.att.push({label:'🎙️ فويس '+len,part:{file:{mime:'audio/wav',data:wav,name:'فويس.wav'}}})};
    if(R.mode==='voice'){asVoice();return render()}
    S.tr=true;render();
    A.transcribe(wav).then(function(t){S.tr=false;t=String(t||'').trim();if(!t){err('ما سمعتش كلام واضح في التسجيل. دوس 🎤 وجرّب تاني.');return render()}
      var q=$('ai-q'),cur=q?q.value.trim():S.draft.trim(),v=(cur?cur+' ':'')+t;S.draft=v;if(q){q.value=v;grow(q)}render();
      if(A.conf().auto)return send(v);if(q){q.focus();try{q.setSelectionRange(v.length,v.length)}catch(e){}}},
      function(e){S.tr=false;if(A.conf().prov==='gemini'){asVoice();err('ما قدرتش أحوّل الصوت لكلام ('+String(e&&e.message||'').replace(/\.$/,'')+')، فاتضاف كفويس تقدر تبعته زي ما هو.')}else err('ما قدرتش أحوّل الصوت لكلام: '+(e&&e.message||'حصل خطأ.'));render()})}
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
    N.listen(function(t){if(id!==S.micId||!S.lis)return;if(t)got=true;var v=base+t;S.draft=v;var q3=document.getElementById('ai-q');if(q3){q3.value=v;grow(q3);tools()}},function(){if(id!==S.micId||!S.lis)return;
      var q4=document.getElementById('ai-q');if(q4)S.draft=q4.value;var v=S.draft.trim();
      if(A.conf().auto){S.lis=false;render();if(v&&v!==base.trim()){S.draft='';send(v)}return}
      S.micE=got?0:S.micE+1;S.micF=(!got&&Date.now()-t0<1500)?S.micF+1:0;
      // سكوت طويل (حوالي دقيقة) أو المايك بيقفل على طول: نقفله بدل ما يفضل يعيد
      if(S.micE>=12||S.micF>=3){S.lis=false;if(S.micF>=3)err('المايك وقف. دوس 🎤 تاني.');render();return}
      micRun(v?v+' ':'')})
      .then(function(r){if(id!==S.micId)return;if(!r||!r.ok){S.lis=false;err(r&&r.why==='perm'?'محتاج إذن المايك. اسمح بيه من إعدادات التليفون.':'التعرف على الكلام مش متاح على التليفون ده.');render()}})}
  // ---- الأحداث
  fab.addEventListener('click',open);
  box.addEventListener('click',function(e){var t=e.target,b=t.closest('button,[data-a],[data-um]');if(!b||b.disabled)return;var d=b.dataset;
    if(d.a==='bg'){if(t===b)close();return}
    if(d.a==='popbg'){if(t===b){S.pop=null;render()}return}
    if(d.a==='close')return close();
    if(d.a==='new'){if(!S.msgs.length){S.pop=null;toast('إنت في محادثة جديدة فعلًا');return}
      Y.confirm('تبدأ محادثة جديدة؟','المحادثة دي هتتحفظ في ☰ وتقدر ترجعلها (التعديلات اللي اتنفّذت بتفضل في السجل).',fresh,'ابدأ جديدة','لأ');return}
    if(d.a==='hist'){S.hq='';S.pop=S.pop==='hist'?null:'hist';render();var hq=$('ai-hq');if(hq)hq.focus();return}
    if(d.ho)return openOld(+d.ho);
    if(d.hd)return delOld(+d.hd);
    if(d.a==='stop'){if(Date.now()-(S.t0||0)>=STOPGAP)A.abort();return}
    if(d.a==='down'){var c=$('ai-chat');c.scrollTop=c.scrollHeight;S.stick=true;$('ai-down').hidden=true;return}
    if(d.a==='set'){if(MINI){if(H)H.openMain({to:'ai-set'});return}close();try{location.hash='prefs'}catch(x){}frame.src='settings.html#ai';return}
    if(d.a==='full'){persist();if(H)H.openMain({to:'chat'});return}
    if(d.a==='menu'){S.pop=S.pop==='plus'?null:'plus';S.menu=S.pop==='plus';return render()}
    if(d.a==='scr'||d.a==='reg')return grab(d.a==='reg');
    if(d.a==='scrno'){S.scr=null;return render()}
    if(d.a==='scrok'){var c2=S.scr;S.scr=null;if(c2&&S.att.length<10)S.att.push({label:c2.label,part:c2.part});render();var q4=$('ai-q');if(q4)q4.focus();return}
    if(d.rt){var ix=d.rt.split(':'),m2=S.msgs.filter(function(x){return x.t==='p'&&x.id===+ix[0]})[0],p2=m2&&m2.pend[+ix[1]];if(!p2||!p2.P.rt||p2.saved)return;
      if(X().addRoutine(p2.P.rt))p2.saved=true;else S.errs=['ما قدرتش أحفظ الروتين (الحد 50).'];return render()}
    if(d.a==='mic'){if(S.lis)return micStop();return canDict()?recStart('dict'):micStart()}
    if(d.a==='vrno')return recStop(false);if(d.a==='vrok')return recStop(true);
    if(d.att){S.pop=null;S.menu=false;if(d.att==='voice')return recStart('voice');$('ai-'+d.att).click();return render()}
    if(d.attdel!==undefined){S.att.splice(+d.attdel,1);return render()}
    if(d.chip!==undefined){var c3=CH[+d.chip];if(c3[2]==='cam'){var q=$('ai-q');if(q&&!q.value.trim()){q.value='سجّل الأكل اللي في الصورة';S.draft=q.value;tools()}$('ai-cam').click();return}return send(c3[2])}
    if(d.um!==undefined){S.pop='um:'+d.um;return render()}
    if(d.copy!==undefined){var mc=S.msgs[+d.copy];S.pop=null;if(mc)copy(mc.x||'');return render()}
    if(d.a==='edit')return edit();
    if(d.a==='again')return again();
    if(d.a==='viagem')return viaGem();
    if(d.retry!==undefined)return retry(+d.retry);
    if(d.rep!==undefined){var mr=S.msgs[+d.rep];if(mr)copy(report(mr),'اتنسخ التقرير. الزقه في أي رسالة وابعته.');return}
    if(d.det!==undefined){var me=S.msgs[+d.det];if(me){me.open=!me.open;render()}return}
    var m;if(d.do||d.no){m=S.msgs.filter(function(x){return x.id===+(d.do||d.no)&&x.t==='p'})[0];if(m&&m.st==='wait')decide(m,!!d.do);return}
    if(d.q){var a=d.q.split(':'),mm=S.msgs.filter(function(x){return x.t==='p'&&x.st==='wait'}).pop();if(!mm)return;var it=mm.pend[+a[0]].P.items[+a[1]];it.qty=Math.max(0.5,Math.round((it.qty+ +a[2])*2)/2);return render()}
    if(d.undo)return undo(d.undo)});
  box.addEventListener('change',function(e){var d=e.target.dataset;if(d.pick!==undefined){var mm=S.msgs.filter(function(x){return x.t==='p'&&x.st==='wait'}).pop();if(mm)mm.pend[+d.pick].pick=e.target.checked}});
  // الكتابة: ما فيش render هنا خالص (بس الأزرار وطول الخانة)
  box.addEventListener('input',function(e){if(e.target.id==='ai-q'){S.draft=e.target.value;grow(e.target);tools()}else if(e.target.id==='ai-hq'){S.hq=e.target.value;var pos=e.target.selectionStart;render();var h=$('ai-hq');if(h){h.focus();try{h.setSelectionRange(pos,pos)}catch(x){}}}});
  box.addEventListener('submit',function(e){e.preventDefault();var q=$('ai-q'),v=q.value;if(S.lis)micStop();send(v)});
  box.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&S.open&&!document.querySelector('.ov')){if(S.pop){S.pop=null;render();return}close()}
    if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&e.target.dataset.um!==undefined){e.preventDefault();S.pop='um:'+e.target.dataset.um;render();return}
    // Ctrl+Enter بيبعت (على الكمبيوتر)
    if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&e.target.id==='ai-q'){e.preventDefault();send(e.target.value);return}
    // التركيز يفضل جوه الشات
    if(e.key==='Tab'&&S.open){var f=[].filter.call(box.querySelectorAll('button,input,textarea,[tabindex]'),function(x){return !x.disabled&&x.offsetParent!==null});if(!f.length)return;var first=f[0],last=f[f.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
  // زرار الرجوع: يقفل رسالة التأكيد، أو القايمة، أو التسجيل، أو الشات الأول
  var back0=window.yawmiBack;window.yawmiBack=function(){if(S.open&&!document.getElementById('lock')){var ov=document.querySelector('.ov #dlg-no');if(ov){ov.click();return 'ai-dlg'}if(S.pop){S.pop=null;S.menu=false;render();return 'ai-menu'}if(S.rec){recStop(false);return 'ai-rec'}close();return 'ai'}return back0?back0():null};
  window.YAIUI={open:open,close:close,state:S,send:send};
  // شريط تحت الصفحة (مؤقت الراحة): الزرار يطلع فوقه عشان ما يغطّيش زراير الشريط
  window.addEventListener('message',function(ev){if(ev.data&&ev.data.yawmiBar!==undefined)fab.classList.toggle('up',!!ev.data.yawmiBar)});
  if(frame)frame.addEventListener('load',function(){fab.classList.remove('up')});
  // رجعت للتطبيق بعد الشات الصغير: المحادثة الأحدث
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&!S.busy&&restore())render();if(!document.hidden)setTimeout(resume,300)});
  window.addEventListener('storage',function(e){if(e.key===CK&&!S.busy&&restore())render()});
  // «بيجهّز الموديل في الذاكرة» وهو بيستنى أول رد من الموديل اللي على التليفون
  A.lstate(function(){if(S.open&&S.busy&&!S.live)render()});
  window.addEventListener('focus',function(){if(!S.busy&&restore())render()});
  restore();if(MINI){S.open=!document.getElementById('lock');render();try{if(A.warm)A.warm(S.chat)}catch(e){}if(H)H.onLaunch(function(d){if(d.from)MINI.from=d.from;if(!S.busy)restore();render()})}
  // القفل برقم سري: الشات والزرار بيختفوا تمامًا لحد ما يتفتح
  function lockSync(){var L=!!document.getElementById('lock');if(L&&S.open&&!MINI)close();if(!L&&MINI&&!S.open){S.open=true;render()}fab.hidden=L||S.open;box.hidden=L;if(L){fab.setAttribute('inert','');box.setAttribute('inert','')}else{fab.removeAttribute('inert');box.removeAttribute('inert')}}
  if(window.MutationObserver)new MutationObserver(lockSync).observe(phone,{childList:true});lockSync();
})();
