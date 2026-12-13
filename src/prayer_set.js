  // ---- الإعدادات › الصلاة: العرض في اليوم، المكان (موقع التليفون أو المحافظة)، مواقيت النهارده وتنبيه كل صلاة، والعدّ في الرقم اليومي
  function pPrayer(){head('الصلاة');var P=st.prayer,pl=Y.prayPlace(st),T=Y.clock(st).today,N=nat(),pm=st.marks.filter(function(m){return m.k==='pray'})[0]||{on:false,p:10};
    var GOV=window.YPray?window.YPray.GOV:[],tm=window.YPray?window.YPray.times(T,pl.lat,pl.lng):null,ts=Y.prayTimes(T,st);
    var h='<section class="card"><h2>الصلاة في اليوم</h2>'+gtg('اعرض الصلوات في شاشة اليوم<small>كل صلاة بتظهر جوه البلوك اللي وقتها فيه، وتتعلّم زي أي مهمة</small>','prayer.on',1)+'</section>';
    h+='<section class="card"><h2>المكان</h2>'+gsel('المواقيت حسب','prayer.src',[['gps','موقع التليفون'],['gov','المحافظة']],1);
    if(P.src==='gps')h+=pl.gps?'<p class="hint">قريب من <b>'+esc(pl.name)+'</b>'+(pl.fix?' · آخر تحديث '+Y.dmy(pl.fix):'')+'. الموقع بيتحدّث لوحده مرة في اليوم لما تفتح التطبيق.</p><button type="button" class="btn" data-act="pask">حدّث الموقع دلوقتي</button>'
      :'<div class="msg" role="status">لسه الموقع ما اتاخدش، فالمواقيت دلوقتي حسب '+esc(pl.name)+'.</div><button type="button" class="btn primary" data-act="pask">اسمح بالموقع</button>';
    h+=gsel(P.src==='gps'?'المحافظة لو الموقع مش متاح':'المحافظة','prayer.gov',GOV.map(function(g){return[g[0],g[1]]}),1)
      +'<p class="hint">الموقع تقريبي (حوالي كيلو)، وبيتحفظ على التليفون، وبيدخل في ملف النسخة الاحتياطية لو عملته. التطبيق ما بيبعتهوش لأي حد.</p>'+(ui.pnote?'<div class="msg" role="status">'+esc(ui.pnote)+'</div>':'')+'</section>';
    h+='<section class="card"><h2>مواقيت النهارده · '+Y.dmy(T)+'</h2>';
    if(tm){var seen={},list=ts.filter(function(x){if(seen[x.p])return false;seen[x.p]=1;return true});list.splice(1,0,{p:'sunrise',n:'الشروق',min:tm.sunrise.min,rise:true});list.sort(function(a,b){return a.min-b.min});
      h+=list.map(function(x){var lab=esc(x.n)+'<small>'+fmt(x.min)+(x.rise?' · للعلم بس، مالوش تنبيه':'')+'</small>';
        return x.rise?'<div class="tgl"><span>'+lab+'</span></div>':gtg(lab,'prayer.nt.'+x.p)}).join('')}
    h+='<p class="hint">السويتش = تنبيه في وقت الصلاة، وبيرنّ حتى في ساعات الهدوء.'+(st.notif&&st.notif.all?'':' <b>التنبيهات كلها مقفولة دلوقتي من صفحة التنبيهات.</b>')+' الحساب بطريقة الهيئة المصرية العامة للمساحة، والعصر على المذهب الشافعي. يوم الجمعة الظهر بيبقى «الجمعة».</p></section>';
    h+='<section class="card"><h2>الرقم اليومي</h2>'+tg('pr-score','الصلاة تتحسب في الرقم اليومي<small>علامة «'+esc(pm.n||'الصلاة')+'» بـ'+(+pm.p||10)+' نقط، وكل صلاة جزء منها. العلامات التانية بتتظبط بنفس النسبة عشان المجموع يفضل 100.</small>',pm.on)
      +(ui.snote?'<div class="msg" role="status">'+esc(ui.snote)+'</div>':'')+'</section>';
    return h}
  $('view').addEventListener('change',function(ev){if(ev.target.id!=='pr-score')return;var on=ev.target.checked;Y.prayScore(st,on);save();
    var pm=st.marks.filter(function(m){return m.k==='pray'})[0];
    var others=st.marks.some(function(m){return m.on&&m.k!=='pray'});
    keep(function(){ui.pnote='';ui.snote=on?(others?'اتظبطت النقط: الصلاة '+pm.p+'، والباقي اتوزع بنفس النسبة. بتتحسب من النهارده، والأيام اللي فاتت زي ما هي. تقدر تغيّر النقط من «العلامات اليومية».':'الصلاة بقت العلامة الوحيدة الشغالة، فالرقم اليومي هيبقى منها بس.'):'الصلاة مش هتتحسب، والنقط رجعت للعلامات التانية.'})});
  $('view').addEventListener('click',function(ev){var b=ev.target.closest('[data-act="pask"]');if(!b)return;var N=nat();
    if(!N||!N.locate){keep(function(){ui.pnote='إذن الموقع بيشتغل على التليفون بس. لحد ما يتاخد، اختار محافظتك.'});return}
    b.disabled=true;b.textContent='بيدوّر على موقعك…';
    N.locate(true).then(function(r){keep(function(){if(r&&r.ok){st.prayer.lat=r.lat;st.prayer.lng=r.lng;st.prayer.fix=Y.clock(st).today;save();ui.pnote='تمام، المواقيت دلوقتي حسب موقعك.'}
      else ui.pnote=r&&r.off?'خدمة الموقع (GPS) مقفولة في التليفون. شغّلها من الإعدادات السريعة وجرّب تاني، أو اختار محافظتك.':r&&r.granted===false?'إذن الموقع اترفض. تقدر تسمح بيه من إعدادات التليفون، أو اختار محافظتك.':'ما قدرناش نجيب الموقع دلوقتي. هنحاول تاني لوحدنا لما تفتح التطبيق.'})}).catch(function(){keep(function(){ui.pnote='ما قدرناش نجيب الموقع دلوقتي.'})})});
  // لما الموقع يتحدّث في الخلفية: ناخد الجديد من غير ما نلمس أي تعديل تاني مفتوح
  window.addEventListener('message',function(ev){if(!ev.data||!ev.data.yawmiRefresh)return;var f=Y.settings().prayer;if(!f)return;var ch=st.prayer.lat!==f.lat||st.prayer.lng!==f.lng||st.prayer.fix!==f.fix;st.prayer.lat=f.lat;st.prayer.lng=f.lng;st.prayer.fix=f.fix;if(ch&&ui.page==='prayer')keep(function(){})});
