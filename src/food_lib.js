  // ---- مكتبة الأكل: المكتبة الجاهزة (foodlib.js) + أكلاتي في بحث واحد
  var LB=window.YLIB||{cats:[],items:[]},
      lu={q:'',cat:'all',fl:{},sort:'name',open:null,u:0,qty:1,g:100,meal:'',note:''},
      LSRC={r:'تقريبي: محسوب من مكونات الوصفة المعتادة. الكمية والزيت بيفرقوا من بيت لبيت.'};
  function nrm(s){return String(s||'').replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').toLowerCase()}
  function nA(n){return n===1?'أكلة واحدة':n===2?'أكلتين':n>=3&&n<=10?n+' أكلات':n+' أكلة'}
  function r1(v){return Math.round(v*10)/10}
  // كل أكلة بشكل واحد: id، اسم، قسم، بروتين وسعرات للمقدار الأساسي
  function lAll(){var L=LB.items.map(function(r){return{id:'L.'+r[0],key:r[0],n:r[1],cat:r[2],h:nrm(r[1]+' '+r[3]),u:r[8],t:r[9],src:r[10],p:r[4]*r[8][0][1]/100,k:r[5]*r[8][0][1]/100,k100:r[5],r:r}});
    return st.foods.map(function(f){return{id:f.id,n:f.n,cat:'mine',h:nrm(f.n),u:[[f.u,0]],t:f.c,src:'mine',p:f.p,k:f.k,f:f}}).concat(L)}
  function lRecent(){var out=[];for(var d=0;d<14;d++){var x=d?Y.day(Y.addDays(TODAY,-d)).extra:st.day.extra;Object.keys(x).forEach(function(m){(x[m]||[]).forEach(function(q){var id=String(q[0]),b=id.indexOf('L.')===0?id.split('.').slice(0,2).join('.'):id;if(out.indexOf(b)<0)out.push(b)})})}return out}
  function lList(){var q=nrm(lu.q).split(/\s+/).filter(Boolean),fav=st.fav,rec=lu.fl.rec?lRecent():null;
    var l=lAll().filter(function(x){return q.every(function(w){return x.h.indexOf(w)>=0})&&(lu.cat==='all'||x.cat===lu.cat)
      &&(!lu.fl.prot||x.p>=15)&&(!lu.fl.light||(x.k100!==undefined?x.k100<=100:x.k<=100))&&(!lu.fl.cheap||x.t===1)&&(!lu.fl.fav||fav.indexOf(x.id)>=0)&&(!rec||rec.indexOf(x.id)>=0)});
    var nm=function(a,b){return a.n.localeCompare(b.n,'ar')},q0=nrm(lu.q.trim()),pre=function(x){return q0&&nrm(x.n).indexOf(q0)===0?0:1};
    var by={name:function(a,b){return pre(a)-pre(b)||nm(a,b)},prot:function(a,b){return b.p-a.p||nm(a,b)},light:function(a,b){return a.k-b.k||nm(a,b)},cheap:function(a,b){return a.t-b.t||nm(a,b)}}[lu.sort]||nm;
    if(rec&&lu.sort==='name'&&!q0)return l.sort(function(a,b){return rec.indexOf(a.id)-rec.indexOf(b.id)});
    return l.sort(by)}
  function lFind(id){return lAll().filter(function(x){return x.id===id})[0]||null}
  function nearMeal(){var d=new Date(),n=d.getHours()*60+d.getMinutes(),ms=meals(),b=ms[0];ms.forEach(function(m){if(mt(m)<=n+30)b=m});return b?b.id:''}
  function qS(q){return '<bdi dir="ltr">'+Y.frac(q)+'</bdi>'}
  // الكمية اللي هتتسجل: [id في الإضافات، الكمية، الجرامات (لو معروفة)، بروتين، سعرات]
  function lPick(x){if(x.src==='mine')return[x.id,lu.qty,0,x.p*lu.qty,x.k*lu.qty];
    var un=x.u[lu.u];if(!un){var g=lu.g;return['L.'+x.key+'.g',g/100,g,x.r[4]*g/100,x.r[5]*g/100]}
    return['L.'+x.key+'.'+lu.u,lu.qty,un[1]*lu.qty,x.r[4]*un[1]*lu.qty/100,x.r[5]*un[1]*lu.qty/100]}
  function lSum(x){var k=lPick(x);return (k[2]?Math.round(k[2])+' جم · ':'')+'<b>'+Math.round(k[3])+' جم بروتين</b> · <b>'+Math.round(k[4])+' سعرة</b>'}
  function lDetail(x){var ms=meals(),mine=x.src==='mine',gm=!mine&&lu.u>=x.u.length,h='<li class="ed lbd">';
    if(!lu.meal||!meal(lu.meal)||!ms.some(function(m){return m.id===lu.meal}))lu.meal=nearMeal();
    if(mine)h+='<p class="hint">أكلة ضفتها بنفسك. لكل '+esc(x.f.u)+': '+x.f.p+' جم بروتين · '+x.f.k+' سعرة.</p>';
    else{var d=x.u[0],r=x.r;h+='<table class="nt"><thead><tr><th scope="col"><span class="vh">القيمة</span></th><th scope="col">لكل 100 جم</th><th scope="col">'+esc(d[0])+' ('+d[1]+' جم)</th></tr></thead><tbody>'
      +[['بروتين',4,' جم'],['سعرات',5,''],['كربوهيدرات',6,' جم'],['دهون',7,' جم']].map(function(c){return '<tr><th scope="row">'+c[0]+'</th><td>'+r1(r[c[1]])+c[2]+'</td><td>'+Math.round(r[c[1]]*d[1]/100)+c[2]+'</td></tr>'}).join('')+'</tbody></table>'
      +'<label class="f" for="lb-u">المقدار<select class="field" id="lb-u">'+x.u.map(function(u,i){return '<option value="'+i+'"'+(i===lu.u?' selected':'')+'>'+esc(u[0])+' ('+u[1]+' جم)</option>'}).join('')+'<option value="'+x.u.length+'"'+(gm?' selected':'')+'>بالجرام</option></select></label>'}
    h+=gm?'<label class="f" for="lb-g">كام جرام؟<input class="field" id="lb-g" inputmode="numeric" value="'+lu.g+'"></label>'
      :'<div class="stp" role="group" aria-label="الكمية"><button type="button" class="btn" data-lb="qm" aria-label="أقل"'+(lu.qty<=.5?' disabled':'')+'>−</button><b aria-live="polite">'+qS(lu.qty)+'</b><button type="button" class="btn" data-lb="qp" aria-label="أكتر"'+(lu.qty>=10?' disabled':'')+'>+</button></div>';
    h+=ms.length?'<label class="f" for="lb-m">على أنهي وجبة؟<select class="field" id="lb-m">'+ms.map(function(m){return '<option value="'+m.id+'"'+(m.id===lu.meal?' selected':'')+'>'+esc(m.n)+' · '+fmt(mt(m))+'</option>'}).join('')+'</select></label>'
      +'<p class="sum" id="lb-sum">'+lSum(x)+'</p><button type="button" class="btn primary" data-lb="log" data-id="'+esc(x.id)+'"'+(lPick(x)[1]>0?'':' disabled')+'>سجّل على '+esc(meal(lu.meal).n)+'</button>'
      :'<p class="hint">مفيش وجبات في اليوم ده. ضيف وجبة من تبويب «اليوم».</p>';
    h+=mine?'<button type="button" class="btn" data-act="fed" data-id="'+esc(x.id)+'">تعديل الأكلة</button>':'<p class="hint">'+(x.src==='r'?LSRC.r:'المصدر: قاعدة بيانات وزارة الزراعة الأمريكية (USDA)، رقم '+x.src+'.')+'</p>';
    return h+'</li>'}
  function lRows(){var l=lList(),fav=st.fav;
    if(!l.length)return '<p class="hint">مفيش أكلة بالبحث ده. جرّب كلمة أقصر، أو شيل فلتر.</p>';
    return '<ul class="rows lib">'+l.map(function(x){var op=lu.open===x.id,fv=fav.indexOf(x.id)>=0;
      if(x.f&&ui.fed===x.id)return fedForm(x.f);
      return '<li><button type="button" class="rowbtn" data-lb="open" data-id="'+esc(x.id)+'" aria-expanded="'+op+'">'+esc(x.n)+(x.src==='mine'?' <span class="tg3 own">أكلتك</span>':x.src==='r'?' <span class="tg3">تقريبي</span>':'')+' <span class="tier c'+x.t+'">'+TIER[x.t]+'</span><small>'+(x.src==='mine'?'لكل ':'')+esc(x.u[0][0])+' · '+Math.round(x.p)+' جم بروتين · '+Math.round(x.k)+' سعرة</small></button><button type="button" class="fav" data-lb="fav" data-id="'+esc(x.id)+'" aria-pressed="'+fv+'" aria-label="مفضلة: '+esc(x.n)+'">'+(fv?'★':'☆')+'</button></li>'+(op?lDetail(x):'')}).join('')+'</ul>'}
  function exCard(){var all=[];meals().forEach(function(m){extras(m).forEach(function(q){all.push({m:m,q:q,f:food(q[0])})})});if(!all.length)return '';var tp=0,tk=0;
    return '<section class="card"><h2>إضافات النهارده</h2><ul class="rows">'+all.map(function(e){var p=Math.round(e.f.p*e.q[1]),k=Math.round(e.f.k*e.q[1]);tp+=p;tk+=k;
      return '<li><span>'+esc(Y.foodLabel(e.f,e.q[1]))+'<small>على '+esc(e.m.n)+' · '+p+' جم بروتين · '+k+' سعرة</small></span><button type="button" class="x" data-act="delx" data-id="'+e.m.id+'" data-f="'+esc(e.f.id)+'" aria-label="شيل '+esc(e.f.n)+'">×</button></li>'}).join('')+'</ul>'
      +'<div class="kv"><span>المجموع</span><b>'+tp+' جم بروتين · '+tk+' سعرة</b></div><p class="hint">بتتحسب في خطة اليوم، وفي «أكلت» لما تعلّم على وجبتها في تبويب «اليوم».</p></section>'}
  function tabLib(){var cats=[['all','الكل'],['mine','أكلاتي']].concat(LB.cats);
    return (lu.note?'<div class="msg" role="status">'+lu.note+'</div>':'')+exCard()
      +'<section class="card"><h2>مكتبة الأكل</h2><input class="field" id="lq" type="search" placeholder="دوّر: كشري، فراخ، طعمية..." aria-label="بحث في المكتبة" value="'+esc(lu.q)+'">'
      +'<div class="hs" role="group" aria-label="القسم">'+cats.map(function(c){return '<button type="button" data-lb="cat" data-v="'+c[0]+'" aria-pressed="'+(lu.cat===c[0])+'">'+c[1]+'</button>'}).join('')+'</div>'
      +'<div class="chipsel" role="group" aria-label="فلاتر">'+[['prot','بروتين عالي'],['light','سعرات قليلة'],['cheap','اقتصادي'],['fav','★ المفضلة'],['rec','أكلت قريب']].map(function(f){return '<button type="button" data-lb="fl" data-v="'+f[0]+'" aria-pressed="'+!!lu.fl[f[0]]+'">'+f[1]+'</button>'}).join('')+'</div>'
      +'<div class="lhd"><span class="hint" id="lcnt">'+nA(lList().length)+'</span><label class="srt" for="lb-s">رتّب<select class="field" id="lb-s">'+[['name','الاسم'],['prot','بروتين أعلى'],['light','سعرات أقل'],['cheap','أرخص']].map(function(o){return '<option value="'+o[0]+'"'+(lu.sort===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label></div>'
      +'<div id="llist">'+lRows()+'</div><p class="hint">بروتين عالي: 15 جم أو أكتر في المقدار. سعرات قليلة: 100 سعرة أو أقل لكل 100 جم.</p></section>'}
  function lbRe(){var y=window.scrollY;render();window.scrollTo(0,y)}
  function lbList(){$('llist').innerHTML=lRows();$('lcnt').textContent=nA(lList().length)}
  document.addEventListener('click',function(ev){var t=ev.target.closest('[data-lb]');if(!t||ui.tab!=='foods')return;var a=t.dataset.lb,id=t.dataset.id;lu.note='';
    if(a==='open'){lu.open=lu.open===id?null:id;lu.u=0;lu.qty=1;lu.g=100;ui.fed=null}
    else if(a==='cat'){lu.cat=t.dataset.v;lu.open=null}
    else if(a==='fl'){lu.fl[t.dataset.v]=!lu.fl[t.dataset.v];lu.open=null}
    else if(a==='fav'){var i=st.fav.indexOf(id);if(i>=0)st.fav.splice(i,1);else st.fav.push(id);save()}
    else if(a==='qm')lu.qty=Math.max(.5,lu.qty-.5);
    else if(a==='qp')lu.qty=Math.min(10,lu.qty+.5);
    else if(a==='log'){var x=lFind(id),m=meal(lu.meal);if(!x||!m)return;var k=lPick(x);if(!(k[1]>0))return;
      var l=st.day.extra[m.id]||(st.day.extra[m.id]=[]),q=l.filter(function(z){return z[0]===k[0]})[0];if(q)q[1]=Math.round((q[1]+k[1])*100)/100;else l.push([k[0],k[1]]);var was=!!st.day.ate[m.id];st.day.ate[m.id]=true;save();
      lu.note='اتسجّل '+esc(Y.foodLabel(food(k[0]),k[1]))+' على '+esc(m.n)+': '+Math.round(k[3])+' جم بروتين و'+Math.round(k[4])+' سعرة.'+(was?'':' و'+esc(m.n)+' اتعلّم عليه «أكلتها».');lu.open=null}
    else return;
    lbRe();if(a==='open'&&lu.open){var o=document.querySelector('.lbd');if(o&&o.scrollIntoView)o.scrollIntoView({block:'nearest'})}},true);
  document.addEventListener('input',function(ev){var t=ev.target;if(ui.tab!=='foods')return;
    if(t.id==='lq'){lu.q=t.value;lu.open=null;lbList()}
    else if(t.id==='lb-g'){lu.g=Math.max(0,Math.min(3000,Math.round(Y.num(t.value))||0));var x=lFind(lu.open);if(!x)return;$('lb-sum').innerHTML=lSum(x);document.querySelector('[data-lb=log]').disabled=!(lu.g>0)}},true);
  document.addEventListener('change',function(ev){var t=ev.target;if(ui.tab!=='foods')return;
    if(t.id==='lb-u'){lu.u=+t.value;lu.qty=1;lbRe()}else if(t.id==='lb-m'){lu.meal=t.value;lbRe()}else if(t.id==='lb-s'){lu.sort=t.value;lbRe()}},true);
