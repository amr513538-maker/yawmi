  // ---- أنظمة التمرين (جوه الإعدادات: بيشتغل على نفس st وبيحفظ بـ save())
  var EXD=Y.EXDB,MUS=Y.MUS,MUO=Y.MUO,tu={sub:'home',sid:null,ex:null,edit:false,q:'',dn:0,dq:'',mf:'',pick:null,open:{},back:'home'};
  function tsys(id){return Y.TRPRE.filter(function(s){return s.id===id})[0]||st.train.mine.filter(function(s){return s.id===id})[0]||null}
  function tmine(id){return st.train.mine.some(function(s){return s.id===id})}
  function tdd(n){return n+(n===1?' يوم':(n<=10?' أيام':' يوم'))}
  function trest(s){return s>=60?(s%60?Math.floor(s/60)+':'+(s%60<10?'0':'')+s%60+' د':s/60+' د'):s+' ث'}
  function tweek(s){return s.week.map(function(i){return s.days[i]?s.days[i].n:'؟'}).join(' ← ')}
  function tsci(s){var o=Y.trainVol(s);return MUO.filter(function(m){return m!=='abs'&&m!=='calves'}).every(function(m){return o.f[m]>=2})}
  function tthumb(id){return '<img class="th" src="'+Y.exImg(id,0)+'" alt="'+esc(EXD[id].n)+': كبّر الصورة" data-zoom="'+id+'" data-zi="0" loading="lazy">'}
  function thead(t,sub,back){$('head').innerHTML='<div><p>'+(sub||'الإعدادات')+'</p><h1>'+t+'</h1></div><button type="button" class="back" '+(back?'data-ta="back" data-to="'+back+'"':'data-act="go" data-p="home"')+'>رجوع ›</button>'}
  function tvol(s){var o=Y.trainVol(s);return '<div class="vol">'+MUO.map(function(m){var v=o.v[m];return '<div class="'+(v<10?'lo':'')+'"><span>'+MUS[m]+'</span><span class="bar"><i style="width:'+Math.min(100,v/24*100)+'%"></i><em style="inset-inline-start:'+(10/24*100)+'%"></em></span><b>'+v+'</b><small>'+o.f[m]+' مرة</small></div>'}).join('')+'</div>'}
  function pTrain(){return tu.sub==='sys'?tSys():(tu.sub==='ex'?tEx():(tu.sub==='pick'?tPick():tHome()))}
  function tHome(){var T=st.train,a=tsys(T.active),o=Y.trainVol(a),h='';thead('أنظمة التمرين');
    h+='<section class="card"><div class="row"><h2>النظام الحالي</h2><span class="tg">'+tdd(a.week.length)+'</span></div><b style="font-size:18px">'+esc(a.n)+'</b><p class="hint">'+esc(tweek(a))+'</p>'
      +'<p class="hint">الدورة بتمشي بالترتيب على أيام الجيم: لو فوّت يوم، اللي بعده بيكمّل من مكان ما وقفت.</p><button type="button" class="btn primary" data-ta="sys" data-id="'+a.id+'">افتح النظام</button></section>';
    h+='<section class="card"><h2>الحجم في الأسبوع</h2><p class="hint">مجموعات كل عضلة في الأسبوع من النظام الحالي. المستهدف 10 مجموعات أو أكتر (Schoenfeld وزملاؤه 2017)، ومرتين في الأسبوع على الأقل (Schoenfeld وزملاؤه 2016).</p>'+tvol(a)
      +(MUO.some(function(m){return o.v[m]<10})?'<p class="hint warn">البرتقالي أقل من 10 مجموعات في الأسبوع. تقدر تزوّد مجموعات في نسخة من النظام.</p>':'')+'</section>';
    h+='<section class="card"><h2>تمارين القياس الأسبوعي</h2><p class="hint">مرة في الأسبوع بتسجل أتقل مجموعة (الوزن × العدات) في التمرين ده بس. أقصى حاجة تمرينين.</p>'
      +(T.test.length?'<div class="chips">'+T.test.map(function(id){return '<button type="button" class="chip" data-ta="ex" data-id="'+id+'">'+tthumb(id)+esc(EXD[id].n)+'</button>'}).join('')+'</div>':'<p class="hint">مفيش تمارين قياس. اختار من صفحة أي تمرين.</p>')+'<p class="hint">تغيّرهم من صفحة أي تمرين.</p></section>';
    h+='<section class="card"><h2>أسبوع التخفيف</h2><div class="line"><span>كل كام أسبوع<small>أسبوع بأوزان أخف (حوالي 60%) عشان الجسم يرتاح</small></span><select class="field tsel" id="tr-deload">'
      +[[0,'من غيره'],[6,'كل 6 أسابيع'],[8,'كل 8 أسابيع']].map(function(x){return '<option value="'+x[0]+'"'+(T.deload===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></div><p class="hint">ده تطبيق منتشر بين المدربين، بس أدلته العلمية أضعف من الحجم والتكرار.</p></section>';
    h+='<section class="card"><div class="row"><h2>أنظمتي</h2><span class="tg">'+T.mine.length+'</span></div>'+(T.mine.length?'<ul class="rows">'+T.mine.map(function(s){return '<li><button type="button" class="brow" data-ta="sys" data-id="'+s.id+'"><span><b>'+esc(s.n)+(s.id===T.active?' <span class="fixed">الحالي</span>':'')+'</b><small>'+tdd(s.week.length)+' · '+esc(tweek(s))+'</small></span><span class="chev">‹</span></button></li>'}).join('')+'</ul>':'<p class="hint">لسه ما عملتش نظام. اعمل واحد من الصفر، أو افتح نظام من المكتبة ودوس «انسخه وعدّل».</p>')
      +'<button type="button" class="btn" data-ta="new">+ نظام جديد من الصفر</button></section>';
    var ps=Y.TRPRE.filter(function(s){return (!tu.q||(s.n+' '+s.d+' '+s.days.map(function(d){return d.n}).join(' ')).toLowerCase().indexOf(tu.q.toLowerCase())>-1)&&(!tu.dn||s.week.length===tu.dn)});
    h+='<section class="card"><h2>مكتبة الأنظمة</h2><input class="field" id="tr-q" type="search" value="'+esc(tu.q)+'" placeholder="ابحث باسم النظام أو اليوم" aria-label="ابحث في الأنظمة"><div class="filt">'+[[0,'الكل'],[3,'3 أيام'],[4,'4 أيام'],[5,'5 أيام'],[6,'6 أيام']].map(function(x){return '<button type="button" data-ta="dn" data-v="'+x[0]+'" aria-pressed="'+(tu.dn===x[0])+'">'+x[1]+'</button>'}).join('')+'</div><div id="tr-plist">'+tPreList(ps)+'</div></section>';
    h+='<button type="button" class="card tile2" data-ta="lib"><span><b>مكتبة التمارين</b><small>'+Object.keys(EXD).length+' تمرين، كل تمرين بصورتين وطريقة الأداء</small></span><span class="chev">‹</span></button>';
    return h}
  function tPreList(ps){return ps.length?'<ul class="rows">'+ps.map(function(s){return '<li><button type="button" class="brow" data-ta="sys" data-id="'+s.id+'"><span><b>'+esc(s.n)+(s.id===st.train.active?' <span class="fixed">الحالي</span>':'')+'</b><small>'+tdd(s.week.length)+' · '+esc(s.d)+'</small>'+(tsci(s)?'<small class="sci">كل عضلة مرتين في الأسبوع</small>':'')+'</span><span class="chev">‹</span></button></li>'}).join('')+'</ul>':'<p class="empty">مفيش نظام بالاسم ده.</p>'}
  function tSys(){var s=tsys(tu.sid);if(!s){tu.sub='home';return tHome()}var my=tmine(s.id),ed=my&&tu.edit,h='';thead(esc(s.n),'أنظمة التمرين','home');
    h+='<section class="card"><p class="hint">'+esc(s.d||'نظام عملته بنفسك.')+'</p><div class="row"><span class="hint">'+tdd(s.week.length)+' في الأسبوع</span>'+(!s.days.some(function(d){return d.ex.length})?'<span class="hint">ضيف تمارين</span>':(tsci(s)?'<span class="sci">كل عضلة مرتين في الأسبوع</span>':'<span class="hint warn">في عضلات بتتمرن مرة واحدة</span>'))+'</div>'
      +(ed?'<label class="f" for="tr-sname">اسم النظام<input class="field" id="tr-sname" maxlength="30" value="'+esc(s.n)+'"></label>':'')
      +'<div class="acts">'+(s.id!==st.train.active?'<button type="button" class="btn primary grow" data-ta="use">خليه النظام الحالي</button>':'<span class="fixed">ده النظام الحالي</span>')
      +(my?'<button type="button" class="btn grow" data-ta="edit">'+(ed?'خلّصت التعديل':'عدّل')+'</button>':'<button type="button" class="btn grow" data-ta="copy">انسخه وعدّل</button>')+'</div>'
      +(my?'<button type="button" class="btn danger" data-ta="del">امسح النظام</button>':'<p class="hint">الأنظمة الجاهزة ما بتتعدلش. انسخ النظام والنسخة تتحفظ في «أنظمتي» وتعدّل فيها براحتك.</p>')+'</section>';
    h+='<section class="card"><h2>ترتيب الأسبوع</h2>'+(ed?'<ul class="rows">'+s.week.map(function(di,i){return '<li class="wrow"><span class="n">'+(i+1)+'</span><select class="field" data-twk="'+i+'" aria-label="يوم '+(i+1)+' في الأسبوع">'+s.days.map(function(d,j){return '<option value="'+j+'"'+(j===di?' selected':'')+'>'+esc(d.n)+'</option>'}).join('')+'</select><button type="button" class="x" data-ta="wdel" data-i="'+i+'" aria-label="شيل اليوم '+(i+1)+' من الأسبوع"'+(s.week.length<2?' disabled':'')+'>×</button></li>'}).join('')+'</ul>'+(s.week.length<7?'<button type="button" class="btn" data-ta="wadd">+ يوم جيم في الأسبوع</button>':'')
      :'<ol class="wk">'+s.week.map(function(di){return '<li>'+esc(s.days[di].n)+'</li>'}).join('')+'</ol>')+'</section>';
    s.days.forEach(function(d,di){var op=tu.open[di]!==undefined?tu.open[di]:di===0,ns=d.ex.reduce(function(a,e){return a+(+e.s||0)},0);
      h+='<section class="card acc"><button type="button" class="acc-h" data-ta="dopen" data-i="'+di+'" aria-expanded="'+op+'"><b>'+esc(d.n)+'</b><span class="mt">'+d.ex.length+' تمارين · '+ns+' مجموعة</span><span class="chev">'+(op?'⌃':'‹')+'</span></button>';
      if(op){h+='<div class="acc-b">'+(ed?'<label class="f">اسم اليوم<input class="field" data-tdname="'+di+'" maxlength="24" value="'+esc(d.n)+'"></label>':'')+(d.ex.length?'<ul class="rows exl">':'<p class="hint">مفيش تمارين في اليوم ده.</p><ul class="rows exl">');
        d.ex.forEach(function(e,ei){var x=EXD[e.id];h+='<li>'+(ed?'<div class="exe"><div class="exn">'+tthumb(e.id)+'<b>'+esc(x.n)+'</b></div><div class="exf"><label>مجموعات<input class="field" type="number" inputmode="numeric" min="1" max="10" data-tf="s" data-d="'+di+'" data-e="'+ei+'" value="'+e.s+'"></label><label>عدات<input class="field" data-tf="r" data-d="'+di+'" data-e="'+ei+'" maxlength="5" value="'+esc(e.r)+'"></label><label>راحة (ث)<input class="field" type="number" inputmode="numeric" min="15" max="600" step="15" data-tf="rest" data-d="'+di+'" data-e="'+ei+'" value="'+e.rest+'"></label></div><div class="acts"><button type="button" class="btn sq" data-ta="up" data-d="'+di+'" data-e="'+ei+'" aria-label="طلّع '+esc(x.n)+' لفوق"'+(ei?'':' disabled')+'>↑</button><button type="button" class="btn sq" data-ta="down" data-d="'+di+'" data-e="'+ei+'" aria-label="نزّل '+esc(x.n)+' لتحت"'+(ei<d.ex.length-1?'':' disabled')+'>↓</button><button type="button" class="btn danger" data-ta="exdel" data-d="'+di+'" data-e="'+ei+'">شيل</button></div></div>'
          :'<button type="button" class="brow" data-ta="ex" data-id="'+e.id+'">'+tthumb(e.id)+'<span><b>'+esc(x.n)+(st.train.test.indexOf(e.id)>-1?' <span class="fixed">قياس</span>':'')+'</b><small>'+e.s+' × '+esc(e.r)+' عدة · راحة '+trest(e.rest)+' · '+MUS[x.m]+'</small></span><span class="chev">‹</span></button>')+'</li>'});
        h+='</ul>'+(ed?'<div class="acts"><button type="button" class="btn grow" data-ta="pick" data-d="'+di+'">+ ضيف تمرين</button><button type="button" class="btn danger" data-ta="ddel" data-d="'+di+'"'+(s.days.length<2?' disabled':'')+'>امسح اليوم</button></div>':'')+'</div>'}
      h+='</section>'});
    if(ed)h+='<button type="button" class="btn wide" data-ta="dadd">+ يوم تمرين جديد</button>';
    h+='<section class="card"><h2>الحجم في الأسبوع</h2>'+tvol(s)+'</section>';
    return h}
  function tEx(){var x=EXD[tu.ex],T=st.train,t=T.test.indexOf(tu.ex)>-1,h='';thead(esc(x.n),esc(x.en),tu.back);
    h+='<section class="card"><div class="pics">'+[0,1].map(function(i){return '<figure><img data-zoom="'+tu.ex+'" data-zi="'+i+'" src="'+Y.exImg(tu.ex,i)+'" alt="'+esc(x.n)+': '+(i?'النهاية':'البداية')+'"><figcaption>'+(i?'2. النهاية':'1. البداية')+' · دوس للتكبير</figcaption></figure>'}).join('')+'</div>'
      +'<dl class="kv"><dt>العضلة الأساسية</dt><dd>'+MUS[x.m]+'</dd>'+(x.m2&&x.m2.length?'<dt>بتشتغل معاها</dt><dd>'+x.m2.map(function(m){return MUS[m]}).join('، ')+'</dd>':'')+'<dt>الأداة</dt><dd>'+esc(x.eq)+'</dd><dt>النوع</dt><dd>'+(x.c?'مركّب (أكتر من مفصل)':'عزل (مفصل واحد)')+'</dd></dl></section>';
    h+='<section class="card"><h2>طريقة الأداء</h2><ol class="how">'+x.how.map(function(q){return '<li>'+esc(q)+'</li>'}).join('')+'</ol>'+(x.tip?'<div class="msg">'+esc(x.tip)+'</div>':'')+'</section>';
    h+='<section class="card"><label class="line" for="tr-test"><span>تمرين قياس أسبوعي<small>'+(t?'بتسجّل فيه مرة في الأسبوع':(T.test.length>=2?'عندك تمرينين قياس. شيل واحد الأول':'ضيفه عشان تسجل فيه مرة في الأسبوع'))+'</small></span><input type="checkbox" class="switch" id="tr-test"'+(t?' checked':'')+(!t&&T.test.length>=2?' disabled':'')+'></label></section>';
    h+='<p class="hint">الصور وطريقة الأداء من قاعدة بيانات تمارين مفتوحة (Free Exercise DB، ملكية عامة).</p>';
    return h}
  function tPick(){var add=tu.pick!==null,h='';thead(add?'ضيف تمرين':'مكتبة التمارين','أنظمة التمرين',add?'sys':'home');
    h+='<input class="field" id="tr-dq" type="search" value="'+esc(tu.dq)+'" placeholder="ابحث بالعربي أو بالإنجليزي" aria-label="ابحث في التمارين"><div class="filt">'+[['','الكل']].concat(MUO.map(function(m){return[m,MUS[m]]})).map(function(x){return '<button type="button" data-ta="mf" data-v="'+x[0]+'" aria-pressed="'+(tu.mf===x[0])+'">'+x[1]+'</button>'}).join('')+'</div><section class="card" id="tr-elist">'+tExList()+'</section>';
    return h}
  function tExList(){var add=tu.pick!==null,ks=Object.keys(EXD).filter(function(k){var x=EXD[k];return (!tu.mf||x.m===tu.mf)&&(!tu.dq||(x.n+' '+x.en).toLowerCase().indexOf(tu.dq.toLowerCase())>-1)});
    return '<p class="hint">'+ks.length+' تمرين</p>'+(ks.length?'<ul class="rows">'+ks.map(function(k){var x=EXD[k];return '<li><button type="button" class="brow" data-ta="'+(add?'padd':'ex')+'" data-id="'+k+'">'+tthumb(k)+'<span><b>'+esc(x.n)+'</b><small>'+MUS[x.m]+' · '+esc(x.eq)+'</small></span>'+(add?'<span class="plus" aria-hidden="true">+</span>':'<span class="chev">‹</span>')+'</button></li>'}).join('')+'</ul>':'<p class="empty">مفيش تمرين بالاسم ده.</p>')}
  function tgo(p){tu.sub=p;render();try{$('phone').scrollIntoView({block:'start'})}catch(e){}}
  function tcur(){return tsys(tu.sid)}
  $('phone').addEventListener('click',function(ev){if(ui.page!=='train')return;var t=ev.target.closest('[data-ta]');if(!t||ev.target.closest('[data-zoom]'))return;var a=t.dataset.ta,d=t.dataset,s;
    if(a==='back'){if(d.to==='sys')tu.pick=null;else tu.edit=false;tgo(d.to)}
    else if(a==='sys'){tu.sid=d.id;tu.edit=false;tu.open={};tgo('sys')}
    else if(a==='ex'){tu.back=tu.sub==='home'?'home':(tu.sub==='pick'?'pick':'sys');tu.ex=d.id;tgo('ex')}
    else if(a==='lib'){tu.pick=null;tu.dq='';tu.mf='';tgo('pick')}
    else if(a==='dn'){tu.dn=+d.v;keep(function(){})}
    else if(a==='mf'){tu.mf=d.v;keep(function(){})}
    else if(a==='use')keep(function(){st.train.active=tu.sid;st.train.since=Y.clock(st).today;save()});
    else if(a==='copy'){s=Y.clone(tcur());s.id=Y.uid();s.n=s.n+' (نسختي)';s.d='';st.train.mine.push(s);save();tu.sid=s.id;tu.edit=true;keep(function(){})}
    else if(a==='new'){s={id:Y.uid(),n:'نظامي',d:'',days:[{n:'يوم 1',ex:[]}],week:[0]};st.train.mine.push(s);save();tu.sid=s.id;tu.edit=true;tu.open={};tgo('sys')}
    else if(a==='edit')keep(function(){tu.edit=!tu.edit});
    else if(a==='del'){s=tcur();confirmDel('تمسح «'+esc(s.n)+'»؟','النظام هيتمسح ومش هيرجع.'+(s.id===st.train.active?' وهترجع لـ Arnold Split كنظام حالي.':''),function(){st.train.mine=st.train.mine.filter(function(q){return q.id!==s.id});if(st.train.active===s.id){st.train.active='arnold';st.train.since=Y.clock(st).today}save();tu.sub='home'},'امسح')}
    else if(a==='dopen'){var i=+d.i,op=tu.open[i]!==undefined?tu.open[i]:i===0;tu.open[i]=!op;keep(function(){})}
    else if(a==='wadd')keep(function(){tcur().week.push(0);save()});
    else if(a==='wdel'){s=tcur();if(s.week.length>1)keep(function(){s.week.splice(+d.i,1);save()})}
    else if(a==='dadd')keep(function(){s=tcur();s.days.push({n:'يوم '+(s.days.length+1),ex:[]});if(s.week.length<7)s.week.push(s.days.length-1);tu.open[s.days.length-1]=true;save()});
    else if(a==='ddel'){s=tcur();var di=+d.d;if(s.days.length<2)return;confirmDel('تمسح يوم «'+esc(s.days[di].n)+'»؟','اليوم وتمارينه هيتمسحوا من النظام ومن ترتيب الأسبوع.',function(){s.days.splice(di,1);s.week=s.week.filter(function(x){return x!==di}).map(function(x){return x>di?x-1:x});if(!s.week.length)s.week=[0];tu.open={};save()},'امسح')}
    else if(a==='exdel'){s=tcur();var dd=s.days[+d.d],ei=+d.e;confirmDel('تشيل «'+esc(EXD[dd.ex[ei].id].n)+'»؟','هيتشال من يوم «'+esc(dd.n)+'».',function(){dd.ex.splice(ei,1);save()},'شيل')}
    else if(a==='up'||a==='down'){s=tcur();var de=s.days[+d.d],k=+d.e,j=a==='up'?k-1:k+1;if(j<0||j>=de.ex.length)return;keep(function(){var tmp=de.ex[k];de.ex[k]=de.ex[j];de.ex[j]=tmp;save()})}
    else if(a==='pick'){tu.pick=+d.d;tu.dq='';tu.mf='';tgo('pick')}
    else if(a==='padd'){s=tcur();s.days[tu.pick].ex.push({id:d.id,s:3,r:'8-12',rest:EXD[d.id].c?120:60});tu.open[tu.pick]=true;tu.pick=null;save();tgo('sys')}});
  $('phone').addEventListener('change',function(ev){if(ui.page!=='train')return;var t=ev.target,d=t.dataset,s=tcur();
    if(t.id==='tr-deload'){st.train.deload=+t.value;save();return}
    if(t.id==='tr-test'){var T=st.train,i=T.test.indexOf(tu.ex);keep(function(){if(t.checked&&i<0&&T.test.length<2)T.test.push(tu.ex);if(!t.checked&&i>-1)T.test.splice(i,1);save()});return}
    if(!s||!tmine(s.id))return;
    if(t.id==='tr-sname'){var v=t.value.trim();if(v){s.n=v;save();thead(esc(s.n),'أنظمة التمرين','home')}else t.value=s.n;return}
    if(d.tdname!==undefined){var v2=t.value.trim();if(v2)keep(function(){s.days[+d.tdname].n=v2;save()});else t.value=s.days[+d.tdname].n;return}
    if(d.twk!==undefined){keep(function(){s.week[+d.twk]=+t.value;save()});return}
    if(d.tf){var e=s.days[+d.d].ex[+d.e];if(d.tf==='r'){var r=t.value.trim();if(/^\d{1,2}(-\d{1,2})?$/.test(r))e.r=r;else t.value=e.r}else{var n=Math.round(+t.value),lo=d.tf==='s'?1:15,hi=d.tf==='s'?10:600;if(n>=lo&&n<=hi)e[d.tf]=n;else t.value=e[d.tf]}save();keep(function(){})}});
  $('phone').addEventListener('input',function(ev){if(ui.page!=='train')return;var t=ev.target;
    if(t.id==='tr-q'){tu.q=t.value;$('tr-plist').innerHTML=tPreList(Y.TRPRE.filter(function(s){return (!tu.q||(s.n+' '+s.d+' '+s.days.map(function(d){return d.n}).join(' ')).toLowerCase().indexOf(tu.q.toLowerCase())>-1)&&(!tu.dn||s.week.length===tu.dn)}))}
    if(t.id==='tr-dq'){tu.dq=t.value;$('tr-elist').innerHTML=tExList()}});
