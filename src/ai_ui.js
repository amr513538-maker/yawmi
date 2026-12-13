// شات المساعد فوق كل الشاشات: زرار «✦ اسأل»، ورقة الشات، الاقتراحات و«نفّذ»/«ارجع فيه»، المايك، والمرفقات.
// بيشتغل في index.html (برّه الإطار) عشان يفضل فاتح وإنت بتتنقل بين الشاشات.
(function(){
  var Y=window.Y,A=window.YAI,N=window.YawmiNative,phone=document.getElementById('phone'),frame=document.getElementById('frame');
  if(!Y||!A||!phone)return;
  var MAX=15*1024*1024,BIGMAX=200*1024*1024;
  var S={open:false,msgs:[],busy:false,att:[],menu:false,lis:false,rec:null,chat:null,err:''},seq=0;
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function fmtText(t){return esc(t).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>')}
  var PN={gemini:'Gemini',claude:'Claude',or:'OpenRouter'};
  var CH=[['فاضل إيه النهارده؟','فاضل إيه النهارده؟'],['علّم اللي خلصته','علّم اللي خلصته النهارده لحد دلوقتي'],['صوّر الأكل','cam'],['إزاي أسبوعي؟','إزاي أسبوعي؟ لخّصلي آخر 7 أيام']];

  var fab=document.createElement('button');fab.type='button';fab.className='ai-fab';fab.id='ai-fab';fab.textContent='✦ اسأل';fab.setAttribute('aria-haspopup','dialog');phone.appendChild(fab);
  var box=document.createElement('div');box.id='ai';phone.appendChild(box);
  var files=document.createElement('div');files.hidden=true;files.innerHTML='<input type="file" id="ai-cam" accept="image/*" capture="environment"><input type="file" id="ai-gal" accept="image/*,video/*" multiple><input type="file" id="ai-file" accept=".pdf,.docx,.xlsx,.pptx,.doc,.xls,.txt,.csv,audio/*,application/pdf" multiple>';phone.appendChild(files);
  function refresh(){try{frame.contentWindow.postMessage({yawmiRefresh:1},'*')}catch(e){}if(N)N.sync().catch(function(){})}
  function hasKey(){return !!A.getKey(A.conf().prov)}

  // ---- الرسم
  function card(m){var h='<div class="ai-act'+(m.st==='wait'?'':' '+m.st)+'" data-m="'+m.id+'">';
    h+='<b class="h">'+(m.st==='wait'?'محتاج موافقتك':m.st==='done'?'اتنفّذ ✓':m.st==='undone'?'اترجع فيه':m.st==='no'?'ما اتنفّذش':'')+'</b>';
    h+='<ul class="ai-pl">'+m.pend.map(function(p,i){var P=p.P;return '<li>'+(m.st==='wait'?'<label class="ai-ck"><input type="checkbox" data-pick="'+i+'"'+(p.pick!==false?' checked':'')+'> ':'<span>')+esc(P.h)+(P.l?'<small>'+esc(P.l)+'</small>':'')+(m.st==='wait'?'</label>':'</span>')
      +(P.items?'<ul class="ai-det">'+P.items.map(function(x,j){return '<li><span class="nm">'+esc(x.name)+'<small>'+x.p+' جم بروتين · '+x.kc+' سعرة للـ'+esc(x.unit)+'</small></span>'+(m.st==='wait'?'<span class="ai-stp"><button type="button" data-q="'+i+':'+j+':-0.5" aria-label="نقّص '+esc(x.name)+'">−</button><b>'+x.qty+'</b><button type="button" data-q="'+i+':'+j+':0.5" aria-label="زوّد '+esc(x.name)+'">+</button></span>':'<b>'+x.qty+'</b>')+'</li>'}).join('')+'</ul>':'')
      +(p.st==='done'&&p.log&&m.st!=='undone'&&!p.u?'<button type="button" class="ai-btn sm" data-undo="'+esc(p.log)+'">ارجع فيه</button>':'')+(p.u?'<small>اترجع فيه</small>':'')+'</li>'}).join('')+'</ul>';
    if(m.st==='wait')h+='<div class="ai-row"><button type="button" class="ai-btn p" data-do="'+m.id+'">نفّذ</button><button type="button" class="ai-btn" data-no="'+m.id+'">لأ</button></div>';
    return h+'</div>'}
  function chatHtml(){var h='';
    if(!S.msgs.length)h+='<div class="ai-b a">أهلًا! أقدر أقرا يومك وأكلك وكورساتك وتقدّمك، وأسجّل أو أعدّل حاجة بعد ما توافق بـ«نفّذ». اكتب، أو دوس 🎤 واتكلم، أو 📎 لصورة أو ملف.</div>';
    S.msgs.forEach(function(m){
      if(m.t==='u')h+='<div class="ai-b u">'+(m.att&&m.att.length?'<span class="ai-files">'+m.att.map(function(x){return esc(x)}).join('<br>')+'</span>':'')+fmtText(m.x)+'</div>';
      else if(m.t==='a')h+='<div class="ai-b a">'+fmtText(m.x)+'</div>';
      else if(m.t==='e')h+='<div class="ai-b e" role="alert">'+esc(m.x)+(m.key?'<br><button type="button" class="ai-btn sm" data-a="set">افتح إعدادات المساعد</button>':'')+'</div>';
      else if(m.t==='p')h+=card(m)});
    if(S.busy)h+='<div class="ai-typing" role="status">بيفكّر…</div>';
    return h}
  function render(keepInput){var q=document.getElementById('ai-q'),qv=q?q.value:'';fab.hidden=S.open;if(!S.open){box.innerHTML='';return}var c=A.conf();
    box.innerHTML='<div class="ai-sheet" data-a="bg"><section class="ai-sh" role="dialog" aria-modal="true" aria-labelledby="ai-t"><header class="ai-shh"><span><b id="ai-t">المساعد</b><small>'+PN[c.prov]+(hasKey()?'':' · لسه مفيش مفتاح')+' · أي تعديل بيستنى «نفّذ»</small></span><button type="button" class="ai-btn" data-a="close" aria-label="اقفل المساعد">اقفل ✕</button></header>'
      +'<div class="ai-chat" id="ai-chat" aria-live="polite">'+chatHtml()+'</div>'
      +'<div class="ai-chips">'+CH.map(function(x,i){return '<button type="button" data-chip="'+i+'">'+esc(x[0])+'</button>'}).join('')+'</div>'
      +(S.menu?'<div class="ai-menu" role="menu"><button type="button" data-att="cam"><span>📷</span>كاميرا</button><button type="button" data-att="gal"><span>🖼️</span>صور وفيديو</button><button type="button" data-att="file"><span>📄</span>ملف (PDF، أوفيس، صوت)</button><button type="button" data-att="voice"><span>🎙️</span>سجّل فويس</button></div>':'')
      +(S.att.length?'<div class="ai-att">'+S.att.map(function(x,i){return '<span>'+esc(x.label)+' <button type="button" data-attdel="'+i+'" aria-label="شيل '+esc(x.label)+'">×</button></span>'}).join('')+'</div>':'')
      +(S.err?'<p class="ai-note" role="alert">'+esc(S.err)+'</p>':'')
      +(S.lis?'<p class="ai-note lis" role="status">🎤 بيسمعك… اتكلم، والكلام بيتكتب في الخانة</p>':'')
      +(S.rec?'<div class="ai-recbar"><b id="ai-rect">● بيسجّل فويس '+tm(S.rec.t)+'</b><button type="button" class="ai-btn" data-a="recno">إلغاء</button><button type="button" class="ai-btn p" data-a="recok">ضيف الفويس</button></div>'
      :'<form class="ai-inp" id="ai-form"><button type="button" class="ai-ic" data-a="menu" aria-label="ضيف مرفق" aria-expanded="'+S.menu+'">📎</button><input id="ai-q" placeholder="اكتب أو دوس 🎤 واتكلم…" autocomplete="off" aria-label="رسالتك للمساعد"><button type="button" class="ai-ic'+(S.lis?' rec':'')+'" data-a="mic" aria-label="'+(S.lis?'وقّف الاستماع':'اتكلم بدل ما تكتب')+'">'+(S.lis?'⏹':'🎤')+'</button><button type="submit" class="ai-btn p"'+(S.busy?' disabled':'')+'>ابعت</button></form>')
      +'</section></div>';
    var ch=document.getElementById('ai-chat');ch.scrollTop=ch.scrollHeight;var q2=document.getElementById('ai-q');if(q2&&keepInput)q2.value=qv}
  function tm(s){return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}
  function open(){S.open=true;S.err='';render();setTimeout(function(){var q=document.getElementById('ai-q');if(q)q.focus()},50)}
  function close(){if(S.lis)micStop();if(S.rec)recStop(false);S.open=false;S.menu=false;render();fab.focus()}

  // ---- الإرسال
  function chat(){if(!S.chat||S.chat.prov!==A.conf().prov||S.chat.model!==A.modelOf(A.conf().prov))S.chat=new A.Chat();return S.chat}
  function fail(e){S.busy=false;var nokey=e&&e.message==='NOKEY';S.msgs.push({t:'e',x:nokey?'لسه ما حطّيتش مفتاح للمساعد. حطه من الإعدادات › المساعد.':(e&&e.message)||'حصل خطأ.',key:nokey});render(true)}
  function got(r){S.busy=false;if(r.text)S.msgs.push({t:'a',x:r.text});if(r.pending&&r.pending.length)S.msgs.push({t:'p',id:++seq,pend:r.pending,st:'wait'});render(true)}
  function send(text){text=String(text||'').trim();if(S.busy||(!text&&!S.att.length))return;S.err='';
    var att=S.att.slice(),parts=[];S.att=[];att.forEach(function(x){parts.push(x.part)});parts.push({text:text||'شوف المرفق.'});
    S.msgs.push({t:'u',x:text,att:att.map(function(x){return x.label})});S.busy=true;render();
    // اقتراحات قديمة ما اتردش عليها بتتلغي
    S.msgs.forEach(function(m){if(m.t==='p'&&m.st==='wait')m.st='no'});
    chat().send(parts).then(got,fail)}
  function decide(m,yes){if(S.busy)return;var ok={},edit={};m.pend.forEach(function(p){if(yes&&p.pick!==false)ok[p.id]=true;if(p.P.items)edit[p.id]=p.P});
    m.st=yes&&Object.keys(ok).length?'done':'no';S.busy=true;render(true);
    chat().decide(ok,edit).then(function(r){if((r.done||[]).length)refresh();m.pend.forEach(function(p){if(p.st==='done')p.done=true});got(r)},function(e){refresh();fail(e)})}
  function undo(id,force){var r=A.undo(id,force);
    if(r==='changed'){Y.confirm('ترجع فيه؟','البيانات دي اتغيرت تاني بعد ما المساعد عدّلها. لو رجعت فيه، التغيير اللي بعده هيضيع كمان.',function(){undo(id,true)},'ارجع فيه');return}
    S.msgs.forEach(function(m){if(m.t==='p')m.pend.forEach(function(p){if(p.log===id)p.u=true})});if(r==='ok')refresh();render(true)}

  // ---- المرفقات
  function b64(buf){var b=new Uint8Array(buf),s='',i;for(i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s)}
  function addFile(f){var n=f.name||'ملف',ext=(n.split('.').pop()||'').toLowerCase(),prov=A.conf().prov;
    if(ext==='doc'||ext==='xls'||ext==='ppt'){S.err='«'+n+'» نوعه قديم. احفظه docx أو xlsx أو PDF وابعته تاني.';render(true);return}
    if(f.size>(prov==='gemini'?BIGMAX:MAX)){S.err='«'+n+'» أكبر من '+(prov==='gemini'?'200':'15')+' ميجا.';render(true);return}
    var ic=/^image\//.test(f.type)?'🖼️':/^video\//.test(f.type)?'🎬':/^audio\//.test(f.type)?'🎙️':'📄',lab=ic+' '+n,it={label:lab+' (بيتجهز…)'};S.att.push(it);render(true);
    f.arrayBuffer().then(function(buf){
      if(ext==='docx'||ext==='xlsx'||ext==='pptx')return window.YOffice.text(buf,ext).then(function(t){if(!t.trim())throw new Error('empty');return{doc:{name:n,text:t.slice(0,60000)}}});
      if(ext==='txt'||ext==='csv')return{doc:{name:n,text:new TextDecoder().decode(buf).slice(0,60000)}};
      var mime=f.type||(ext==='pdf'?'application/pdf':'application/octet-stream');
      if(f.size>MAX)return upload(f,mime).then(function(u){return{uri:{mime:mime,uri:u}}});
      return{file:{mime:mime,data:b64(buf),name:n}}}).then(function(part){it.part=part;it.label=lab;render(true)},function(){S.att.splice(S.att.indexOf(it),1);S.err='ما قدرتش أقرا «'+n+'».';render(true)})}
  // ملف كبير لـGemini: بيترفع عندهم ويتمسح لوحده بعد يومين
  function upload(f,mime){var key=A.getKey('gemini');return fetch('https://generativelanguage.googleapis.com/upload/v1beta/files',{method:'POST',headers:{'x-goog-api-key':key,'X-Goog-Upload-Protocol':'resumable','X-Goog-Upload-Command':'start','X-Goog-Upload-Header-Content-Length':String(f.size),'X-Goog-Upload-Header-Content-Type':mime,'content-type':'application/json'},body:JSON.stringify({file:{display_name:f.name}})})
    .then(function(r){var u=r.headers.get('x-goog-upload-url');if(!r.ok||!u)throw new Error('up');return fetch(u,{method:'POST',headers:{'X-Goog-Upload-Offset':'0','X-Goog-Upload-Command':'upload, finalize'},body:f})}).then(function(r){return r.json()}).then(function(j){if(!j.file||!j.file.uri)throw new Error('up');return j.file.uri})}
  [['ai-cam'],['ai-gal'],['ai-file']].forEach(function(x){document.getElementById(x[0]).addEventListener('change',function(e){[].forEach.call(e.target.files||[],addFile);e.target.value=''})});

  // ---- الفويس: تسجيل WAV على التليفون (16 كيلوهرتز مونو) عشان يتبعت كصوت
  function recStart(){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){S.err='التسجيل مش متاح هنا.';render(true);return}
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){var Ctx=window.AudioContext||window.webkitAudioContext,ctx=new Ctx(),src=ctx.createMediaStreamSource(st),pr=ctx.createScriptProcessor(4096,1,1),chunks=[];
      pr.onaudioprocess=function(e){chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))};src.connect(pr);pr.connect(ctx.destination);
      S.rec={st:st,ctx:ctx,pr:pr,src:src,chunks:chunks,rate:ctx.sampleRate,t:0,iv:setInterval(function(){S.rec.t++;var b=document.getElementById('ai-rect');if(b)b.textContent='● بيسجّل فويس '+tm(S.rec.t);if(S.rec.t>=300)recStop(true)},1000)};S.menu=false;render(true)},function(){S.err='محتاج إذن المايك عشان تسجّل.';render(true)})}
  function recStop(keep){var R=S.rec;if(!R)return;S.rec=null;clearInterval(R.iv);try{R.src.disconnect();R.pr.disconnect();R.st.getTracks().forEach(function(t){t.stop()});R.ctx.close()}catch(e){}
    if(keep&&R.t>0){var wav=toWav(R.chunks,R.rate);S.att.push({label:'🎙️ فويس '+tm(R.t),part:{file:{mime:'audio/wav',data:b64(wav),name:'فويس.wav'}}})}render(true)}
  function toWav(chunks,rate){var out=16000,len=0;chunks.forEach(function(c){len+=c.length});var all=new Float32Array(len),o=0;chunks.forEach(function(c){all.set(c,o);o+=c.length});
    var n=Math.floor(len*out/rate),buf=new ArrayBuffer(44+n*2),v=new DataView(buf),w=function(p,s){for(var i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i))};
    w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,out,true);v.setUint32(28,out*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
    for(var i=0;i<n;i++){var x=Math.max(-1,Math.min(1,all[Math.floor(i*rate/out)]||0));v.setInt16(44+i*2,x<0?x*0x8000:x*0x7fff,true)}return buf}

  // ---- المايك: الكلام بيتكتب في الخانة، وتقدر تعدّله قبل «ابعت» (أو يتبعت لوحده لو الإعداد شغال)
  function micStop(){S.lis=false;if(N&&N.unlisten)N.unlisten();render(true)}
  function micStart(){if(!N||!N.isNative()||!N.listen){S.err='المايك بيشتغل على التليفون بس.';render(true);return}
    var q=document.getElementById('ai-q');if(q)q.value='';S.lis=true;S.err='';render(true);
    N.listen(function(t){var q3=document.getElementById('ai-q');if(q3)q3.value=t},function(){if(!S.lis)return;S.lis=false;var q4=document.getElementById('ai-q'),v=q4?q4.value.trim():'';render(true);if(v&&A.conf().auto){var q5=document.getElementById('ai-q');if(q5)q5.value='';send(v)}})
      .then(function(r){if(!r||!r.ok){S.lis=false;S.err=r&&r.why==='perm'?'محتاج إذن المايك. اسمح بيه من إعدادات التليفون.':'التعرف على الكلام مش متاح على التليفون ده.';render(true)}})}

  // ---- الأحداث
  fab.addEventListener('click',open);
  box.addEventListener('click',function(e){var t=e.target,b=t.closest('button,[data-a]');if(!b)return;var d=b.dataset;
    if(d.a==='bg'){if(t===b)close();return}
    if(d.a==='close')return close();
    if(d.a==='set'){close();try{location.hash='prefs'}catch(x){}frame.src='settings.html#ai';return}
    if(d.a==='menu'){S.menu=!S.menu;return render(true)}
    if(d.a==='mic'){return S.lis?micStop():micStart()}
    if(d.a==='recno')return recStop(false);if(d.a==='recok')return recStop(true);
    if(d.att){S.menu=false;if(d.att==='voice')return recStart();document.getElementById('ai-'+d.att).click();return render(true)}
    if(d.attdel!==undefined){S.att.splice(+d.attdel,1);return render(true)}
    if(d.chip!==undefined){var c=CH[+d.chip];if(c[1]==='cam'){var q=document.getElementById('ai-q');if(q&&!q.value)q.value='سجّل الأكل اللي في الصورة';document.getElementById('ai-cam').click();return}return send(c[1])}
    var m;if(d.do||d.no){m=S.msgs.filter(function(x){return x.id===+(d.do||d.no)&&x.t==='p'})[0];if(m&&m.st==='wait')decide(m,!!d.do);return}
    if(d.q){var a=d.q.split(':'),mm=S.msgs.filter(function(x){return x.t==='p'&&x.st==='wait'}).pop();if(!mm)return;var it=mm.pend[+a[0]].P.items[+a[1]];it.qty=Math.max(0,Math.round((it.qty+ +a[2])*2)/2);return render(true)}
    if(d.undo)return undo(d.undo)});
  box.addEventListener('change',function(e){var d=e.target.dataset;if(d.pick!==undefined){var mm=S.msgs.filter(function(x){return x.t==='p'&&x.st==='wait'}).pop();if(mm)mm.pend[+d.pick].pick=e.target.checked}});
  box.addEventListener('submit',function(e){e.preventDefault();var q=document.getElementById('ai-q'),v=q.value;if(S.lis)micStop();q.value='';send(v)});
  box.addEventListener('keydown',function(e){if(e.key==='Escape'&&S.open&&!document.querySelector('.ov'))close()});
  // زرار الرجوع: يقفل القايمة أو الشات الأول
  var back0=window.yawmiBack;window.yawmiBack=function(){if(S.open&&!document.getElementById('lock')){if(S.menu){S.menu=false;render(true);return 'ai-menu'}close();return 'ai'}return back0?back0():null};
  window.YAIUI={open:open,close:close,state:S,send:send};
  // شريط تحت الصفحة (مؤقت الراحة): الزرار يطلع فوقه عشان ما يغطّيش زراير الشريط
  window.addEventListener('message',function(ev){if(ev.data&&ev.data.yawmiBar!==undefined)fab.classList.toggle('up',!!ev.data.yawmiBar)});
  document.getElementById('frame').addEventListener('load',function(){fab.classList.remove('up')});
})();
