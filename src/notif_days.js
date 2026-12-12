  // ---- الإعدادات › التنبيهات: «الأيام الجاية» (التنبيهات بالتاريخ لـ14 يوم) و«إيقاف مؤقت». الحساب من Y.notifPlan بس.
  var nu={open:null};
  function npl(n){return n===0?'مفيش تنبيهات':n===1?'تنبيه واحد':n===2?'تنبيهين':n<=10?n+' تنبيهات':n+' تنبيه'}
  function nDays(){var P=Y.notifPlan(),T0=Y.clock(st).today,tot=P.list.length;
    var h='<section class="card nd"><h2>الأيام الجاية</h2><p class="hint">التنبيهات بتتظبط بالتاريخ لـ14 يوم قدام. اليوم اللي بقى أجازة بياخد تنبيهات الأجازة، واللي اتعلّم عليه قبل ميعاده تنبيهه بيتلغى.</p>';
    if(!st.notif.all)return h+'<div class="msg">التنبيهات مقفولة من «كل التنبيهات» تحت.</div></section>';
    h+='<div class="msg" id="nd-sum">متجدول '+npl(tot)+' من النهارده لحد '+Y.dmy(P.until)+'. بيتحدّث لوحده كل ما تفتح التطبيق أو تغيّر حاجة.</div><ul class="ndays">';
    P.days.forEach(function(D,i){var op=nu.open===D.d,on=D.items.filter(function(x){return x.st==='on'}).length,all=D.items.filter(function(x){return x.st==='on'||x.st==='skip'}).length,off=D.type==='off';
      var chip=D.paused?'<span class="ndc pz">متوقف</span>':'<span class="ndc'+(off?' off':'')+(D.exc?' exc':'')+'">'+(off?'أجازة':'شغل')+(D.exc?' · استثنائي':'')+'</span>';
      h+='<li><button type="button" class="ndb" data-na="day" data-k="'+D.d+'" aria-expanded="'+op+'"><span class="nm"><b>'+(i===0?'النهارده · ':i===1?'بكرة · ':'')+DN[Y.toDate(D.d).getDay()]+'</b><small>'+Y.dmy(D.d)+(D.note?' · '+esc(D.note):'')+'</small></span>'+chip+'<span class="cnt">'+(D.paused?'متوقف':on<all?on+' من '+all:npl(on))+'</span></button>';
      if(op){h+='<div class="ndd">';
        if(D.d!==T0)h+='<div class="seg" role="group" aria-label="نوع اليوم"><button type="button" class="btn" data-na="type" data-k="'+D.d+'" data-v="work" aria-pressed="'+!off+'">يوم شغل</button><button type="button" class="btn" data-na="type" data-k="'+D.d+'" data-v="off" aria-pressed="'+off+'">أجازة</button></div>'
          +'<p class="hint">'+(D.exc?'ده يوم استثنائي، نوعه الطبيعي '+(D.nat==='off'?'أجازة':'شغل')+'. ':'')+'التغيير هنا هو نفس «خلّيه أجازة» في شاشة اليوم.</p>';
        if(D.paused)h+='<div class="msg">التنبيهات متوقفة اليوم ده (إيقاف مؤقت من '+Y.dmy(st.notif.pause.s)+' لحد '+Y.dmy(st.notif.pause.e)+').</div>';
        h+=D.items.length?'<ul class="nl">'+D.items.map(function(x){var c=x.st==='skip'||x.st==='done'?'x':x.st==='past'?'past':'',r='<li class="'+c+'"><span class="tm">'+Y.fmt(new Date(x.at).getHours()*60+new Date(x.at).getMinutes())+'</span><span class="tt"><span>'+esc(x.title)+'</span>';
          if(x.st==='past')return r+'<small>عدّى</small></span></li>';
          if(x.st==='done')return r+'<small>اتلغى: اتعلّم عليه قبل الميعاد</small></span></li>';
          if(x.st==='pz')return r+'</span></li>';
          if(x.st==='skip')return r+'<small>مقفول اليوم ده بس</small></span><button type="button" class="btn sm" data-na="skip" data-k="'+D.d+'" data-id="'+esc(x.id)+'">رجّعه</button></li>';
          return r+'</span><button type="button" class="btn sm" data-na="skip" data-k="'+D.d+'" data-id="'+esc(x.id)+'">اقفله اليوم ده</button></li>'}).join('')+'</ul>':'<p class="hint">مفيش تنبيهات في اليوم ده.</p>';
        if(i===P.days.length-1)h+='<p class="hint">آخر يوم في الجدول. لو ما فتحتش التطبيق لحد كده، هيجيلك الساعة 9:00 م تنبيه «افتح يومي عشان التنبيهات تكمل».</p>';
        h+='</div>'}
      h+='</li>'});
    return h+'</ul></section>'}
  function nPause(){var p=st.notif.pause||{},T0=Y.clock(st).today,on=!!p.on;
    var h='<section class="card"><h2>إيقاف مؤقت</h2>'+tg('n-pz','وقّف كل التنبيهات فترة<small>للسفر أو المرض. بترجع لوحدها بعد آخر يوم</small>',on);
    if(on)h+='<div class="two2"><label class="f" for="n-pzs">من<input class="field" type="date" id="n-pzs" value="'+p.s+'" min="'+T0+'"></label><label class="f" for="n-pze">لحد<input class="field" type="date" id="n-pze" value="'+p.e+'" min="'+p.s+'"></label></div>'
      +'<div class="msg" role="status" id="pz-msg">متوقفة من '+Y.dmy(p.s)+' لحد '+Y.dmy(p.e)+'، وبترجع '+Y.dmy(Y.addDays(p.e,1))+'.</div>';
    return h+'</section>'}
  // «اقفله اليوم ده»: notif.skip [{d,id}]، والأيام اللي عدّت بتتشال منها
  function nSkip(k,id){var T0=Y.clock(st).today,l=(Array.isArray(st.notif.skip)?st.notif.skip:[]).filter(function(x){return x&&x.d>=T0}),i=-1;
    l.forEach(function(x,j){if(x.d===k&&x.id===id)i=j});if(i>-1)l.splice(i,1);else l.push({d:k,id:id});st.notif.skip=l;save()}
  function nType(k,v){var old=(st.exc||[]).filter(function(e){return e.d===k})[0];st.exc=(st.exc||[]).filter(function(e){return e.d!==k});
    if(v!==Y.natural(k,st))st.exc.push({d:k,v:v,n:old?old.n:''});save()}
  document.addEventListener('click',function(ev){var t=ev.target.closest('[data-na]');if(!t||ui.page!=='notif')return;ev.stopPropagation();var d=t.dataset;
    if(d.na==='day')keep(function(){nu.open=nu.open===d.k?null:d.k});
    else if(d.na==='type')keep(function(){nType(d.k,d.v)});
    else if(d.na==='skip')keep(function(){nSkip(d.k,d.id)})},true);
  document.addEventListener('change',function(ev){var t=ev.target,id=t.id;if(ui.page!=='notif'||!/^n-pz/.test(id))return;ev.stopPropagation();
    var T0=Y.clock(st).today,p=st.notif.pause||(st.notif.pause={on:false,s:'',e:''});
    if(id==='n-pz'){p.on=t.checked;if(p.on&&(!p.s||p.s<T0)){p.s=T0;p.e=Y.addDays(T0,2)}}
    else if(id==='n-pzs'){if(!t.value)return;p.s=t.value<T0?T0:t.value;if(!p.e||p.e<p.s)p.e=p.s}
    else if(id==='n-pze'){if(!t.value)return;p.e=t.value<p.s?p.s:t.value}
    keep(save)},true);
