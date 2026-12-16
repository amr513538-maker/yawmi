#!/usr/bin/env python3
"""يبني شاشات التطبيق (www/*.html) من نماذج src/mock مع ربطها بالمخزن الموحد src/core.js."""
import re, os, shutil
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(p): return open(os.path.join(R,p),encoding='utf-8').read()
def wr(p,s): open(os.path.join(R,p),'w',encoding='utf-8').write(s)
class P:
    def __init__(s,name,js): s.name=name; s.js=js
    def rep(s,a,b,cnt=1):
        n=s.js.count(a); assert n==cnt,(s.name,n,a[:90]); s.js=s.js.replace(a,b)
    def sub(s,pat,b,cnt=1,flags=re.S):
        s.js,n=re.subn(pat,lambda m:b,s.js,flags=flags); assert n==cnt,(s.name,n,pat[:90])
    def cut(s,a,b,new,incl=True):
        i=s.js.index(a); j=s.js.index(b,i)+(len(b) if incl else 0); assert s.js.count(a)==1,(s.name,a[:60]); s.js=s.js[:i]+new+s.js[j:]
def shell(name,js,title,css=()):
    src=rd('src/mock/%s.html'%name)
    i=src.rindex('<script>'); html=src[:i]
    html,n=re.subn(r'<link href="https://fonts\.googleapis\.com[^>]*>','<link rel="stylesheet" href="fonts.css">',html); assert n==1,name
    html=re.sub(r'<meta name="claude:search"[^>]*>\n?','',html)
    html=re.sub(r'<title>[^<]*</title>','<title>%s</title>'%title,html)
    html=re.sub(r'<div class="pick2?">.*?</div>\s*</div>\n?','',html,flags=re.S)
    html=html.replace('</head>',''.join('<link rel="stylesheet" href="%s">\n'%c for c in ('app.css',)+tuple(css))+'</head>')
    assert 'class="pick' not in html.split('</style>')[-1],name
    wr('www/%s.html'%name,html+'<script src="foodlib.js"></script>\n<script src="prayer.js"></script>\n<script src="core.js"></script>\n<script src="ai.js"></script>\n<script>\n'+js+rd('src/back.js')+'</script>\n</body>\n</html>\n')
END='\n  render();\n})();'
def backstep(p,code):
    """خطوة زرار الرجوع الخاصة بالشاشة (تقرأها src/back.js)، جوه الـIIFE قبل آخر render()."""
    i=p.js.rindex(END); p.js=p.js[:i]+'\n  window.backStep=function(){'+code+'return null};'+p.js[i:]
def mockjs(name):
    src=rd('src/mock/%s.html'%name); i=src.rindex('<script>')+len('<script>\n'); return src[i:src.rindex('</script>')]

# ---------- اليوم
shell('today',rd('src/today.js')+rd('src/zoom.js'),'اليوم')

# ---------- الأكل
p=P('food',mockjs('food'))
p.rep("var KEY='yawmi-food2',W=72,","var KEY=Y.K.food,S=Y.applyLook(),TODAY=Y.clock(S).today,FRIDGE=null,W=Y.weight(),")
p.cut("  var BL={work:","GYM={s:1100,e:1230};","  function mb(t){return Y.mealBlocks(t,S).map(function(b){return[b.n,b.s,b.e]})}\n  var BL={work:mb('work'),off:mb('off')},G0=Y.gymBlock(S),GYM=G0?{s:G0.s,e:G0.e}:{s:-99999,e:-99999};")
p.cut("  var DEF={kcal:2900,","day:{sel:{},ate:{},extra:{},sup:{}},bought:{}};","  var DEF=Y.foodDefaults();")
p.cut("  var st;try{st=JSON.parse(localStorage.getItem(KEY))}catch(e){}","function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}",
 "  var st=Y.food();st.dtype=Y.typeOf(TODAY,S);st.look=S.look;st.day=Y.day(TODAY);\n  function save(){var o=Y.clone(st);delete o.day;delete o.dtype;delete o.look;Y.store(KEY,o);Y.saveDay(TODAY,st.day)}")
p.cut("  function sups(){var ms=meals(),","return{s:s,t:t,w:w}})}","  function sups(){return Y.supsOf(st.dtype,st,S)}")
p.rep("if(st.dtype==='work'&&ms.length){","if(st.dtype==='work'&&ms.length&&G0){")
p.rep("  function timing(){var ms=meals(),out=[],i;","  function timing(){var ms=meals(),out=[],i;\n    ms.forEach(function(m){if(!validT(mt(m))){var s0=near(mt(m));out.push({t:'ميعاد '+esc(m.n)+' ('+fmt(mt(m))+') بقى خارج بلوكات اليوم بعد تعديل المواعيد.',fix:s0!==null?{a:'move',id:m.id,t:s0,l:'انقل '+esc(m.n)+' لـ'+fmt(s0)}:null})}});")
p.rep("if(p[0]==='كرياتين')s.days='all';","if(p[0]==='كرياتين'){s.days='all';s.mark=true}")
# المراجعة الأسبوعية الحقيقية
p.rep("  function tabWeek(){var n=Object.keys(st.day.ate).filter(function(k){return st.day.ate[k]}).length?1:0,h='';",
"""  function eatenOf(k){var r=k===TODAY?st.day:Y.day(k),t=Y.typeOf(k,S),p=0,c=0;Y.mealsOf(t,st).forEach(function(x){if(!r.ate[x.m.id])return;var i=r.sel[x.m.id]||0,v=tot((x.m.opts[i]||x.m.opts[0]||[]).concat(r.extra[x.m.id]||[]).filter(function(q){return food(q[0])}));p+=v.p;c+=v.k});
    Y.supsOf(t,st,S).forEach(function(x){if(r.sup[x.s.id]){p+=x.s.p;c+=x.s.k}});return{p:p,k:c}}
  function logged(){return Y.dayKeys().filter(function(k){if(k>=TODAY)return false;var a=Y.day(k).ate;return Object.keys(a).some(function(i){return a[i]})})}
  function review(){var ks=logged().slice(-14);if(ks.length<14)return null;var w=Y.weights().filter(function(x){return x.d>=Y.addDays(TODAY,-28)});if(w.length<2)return{need:'w'};
    var d0=Y.toDate(w[0].d).getTime(),xs=w.map(function(x){return (Y.toDate(x.d).getTime()-d0)/6048e5}),mx=xs.reduce(function(a,b){return a+b},0)/xs.length,my=w.reduce(function(a,b){return a+b.v},0)/w.length,a=0,b=0;
    xs.forEach(function(x,i){a+=(x-mx)*(w[i].v-my);b+=(x-mx)*(x-mx)});if(!b)return{need:'w'};
    var r=a/b,band=Y.gainBand(w[w.length-1].v).kg.map(function(v){return Math.round(v*100)/100}),k=Math.round(ks.reduce(function(s,q){return s+eatenOf(q).k},0)/ks.length);
    return{r:r,k:k,d:r<band[0]?250:(r>band[1]?-200:0),band:band}}
  function tabWeek(){var n=logged().length,h='',rv=review();""")
p.rep("<div class=\"kv\"><span>أيام مسجّلة</span><b>'+n+' من 14</b></div><div class=\"bar\"><i style=\"width:'+Math.round(n/14*100)+'%\"></i></div><p class=\"hint\">لسه بجمع بيانات. مش هحكم قبل ما تكمل.</p></section>';",
"""<div class="kv"><span>أيام مسجّلة</span><b>'+Math.min(n,14)+' من 14</b></div><div class="bar"><i style="width:'+Math.min(100,Math.round(n/14*100))+'%"></i></div>'
      +(!rv?'<p class="hint">لسه بجمع بيانات. مش هحكم قبل ما تكمل 14 يوم.</p>':(rv.need?'<p class="hint">محتاج قراءتين وزن على الأقل في آخر 4 أسابيع. سجّل وزنك من المتابعة.</p>'
        :'<div class="kv"><span>اتجاه الوزن</span><b><bdi dir="ltr">'+(rv.r>0?'+':'')+(Math.round(rv.r*10)/10)+'</bdi> كجم في الأسبوع</b></div><div class="kv"><span>الهدف</span><b>'+rv.band[0]+' إلى '+rv.band[1]+' كجم</b></div><div class="kv"><span>متوسط أكلك</span><b>'+rv.k+' سعرة</b></div><p class="verdict'+(rv.d?' bad':'')+'" style="font-size:16px">'+(rv.d>0?'وزنك بيزيد أبطأ من الهدف.':(rv.d<0?'بتزيد أسرع من الهدف، والزيادة السريعة أغلبها دهون.':'ماشي على المعدل المستهدف. كمّل زي ما انت.'))+'</p>'
          +(rv.d&&st.kcalAt&&Y.addDays(st.kcalAt,7)>TODAY?'<p class="hint">اتعدّل هدف السعرات يوم '+Y.dmy(st.kcalAt)+'. المراجعة الجاية بعد أسبوع من التعديل، عشان الوزن ياخد وقته.</p>':(rv.d?'<button type="button" class="btn primary" data-act="applysc" data-d="'+rv.d+'">'+(rv.d>0?'زوّد':'قلّل')+' هدف السعرات '+Math.abs(rv.d)+'</button>':''))))+'</section>';""")
p.rep("<p class=\"hint\">الحاجات اليدوية (زي الملح والزيت) بتضيفها من الإعدادات.</p></section>';",
"'+(S.shop||[]).map(function(x){var id='man:'+x,on=!!st.bought[id];return '<label class=\"chk'+(on?' on':'')+'\"><input type=\"checkbox\" data-bought=\"'+esc(id)+'\"'+(on?' checked':'')+'><span>'+esc(x)+'</span></label>'}).join('')+'<p class=\"hint\">الحاجات اليدوية (زي الملح والزيت) بتضيفها من الإعدادات، ثم الوجبات.</p></section>';")
# كرر أكل امبارح
p.rep("+'<button type=\"button\" class=\"btn primary\" data-act=\"auto\">اقترح لي يوم كامل</button></section>';",
"+'<button type=\"button\" class=\"btn primary\" data-act=\"auto\">اقترح لي يوم كامل</button>'+(function(){var y=Y.day(Y.addDays(TODAY,-1));return Object.keys(y.ate).some(function(i){return y.ate[i]})?'<button type=\"button\" class=\"btn\" data-act=\"repeat\">كرر أكل امبارح</button>':''})()+'</section>';")
p.rep("    else if(a==='auto')keep(auto);","    else if(a==='auto')keep(auto);\n    else if(a==='repeat'){var rp=function(){var y=Y.day(Y.addDays(TODAY,-1));st.day.sel=Y.clone(y.sel);st.day.extra=Y.clone(y.extra);save();ui.note='اتنسخت اختيارات امبارح. علّم على اللي أكلته.'};\n      if(Object.keys(st.day.sel).length||Object.keys(st.day.extra).some(function(k){return st.day.extra[k].length}))confirmDel('تستبدل اختيارات النهارده؟','اختيارات وإضافات وجبات النهارده هتتبدل باللي أكلته امبارح.',rp,'استبدل');else keep(rp)}")
# الرجوع من الخلفية: لو اليوم اتغير الشاشة بتتفتح من جديد، وإلا بتقرا سجل اليوم من التخزين. والحفظ بيعدّل حقول الأكل بس في سجل اليوم
p.rep("Y.saveDay(TODAY,st.day)}","var cur=Y.day(TODAY);['sel','ate','extra','sup'].forEach(function(k){cur[k]=st.day[k]});Y.saveDay(TODAY,cur);st.day=cur}")
p.rep("  render();\n})();","  window.addEventListener('message',function(ev){if(!ev.data||!ev.data.yawmiRefresh)return;if(Y.clock().today!==TODAY){location.reload();return}var f0=Y.food();Object.keys(f0).forEach(function(k){st[k]=f0[k]});st.day=Y.day(TODAY);W=Y.weight();render()});\n  render();\n})();")
# كارت «مثال»: الزرار للعرض بس، ما بيغيّرش الهدف الحقيقي
p.rep("""+(s.d?'<button type="button" class="btn primary" data-act="applysc" data-d="'+s.d+'">'+(s.d>0?'زوّد':'قلّل')+' هدف السعرات '+Math.abs(s.d)+'</button><p class="hint">بعد التطبيق، تبويب اليوم هيقترح عليك تضيف أو تشيل إيه بالظبط.</p>':'')""",
      """+(s.d?'<button type="button" class="btn" disabled>'+(s.d>0?'زوّد':'قلّل')+' هدف السعرات '+Math.abs(s.d)+'</button><p class="hint">ده مثال للعرض. الزرار بيشتغل في مراجعتك الحقيقية بعد 14 يوم تسجيل.</p>':'')""")
p.rep("else if(a==='applysc')keep(function(){st.kcal+= +d.d;","else if(a==='applysc')keep(function(){st.kcal=(+st.kcal||0)+(+d.d);st.kcalAt=TODAY;")
# التموين: تبويب جديد، وقائمة الشراء بتتنقل له من «الأسبوع»
i=p.js.index("    var need={};meals().forEach(");j=p.js.index("ثم الوجبات.</p></section>';",i)+len("ثم الوجبات.</p></section>';")
shop=p.js[i:j]
p.js=p.js[:i]+"    h+='<section class=\"card\"><h2>قائمة الشراء</h2><p class=\"hint\">اتنقلت لتبويب «التموين».</p><button type=\"button\" class=\"btn\" data-act=\"tab\" data-v=\"prov\">افتح التموين</button></section>';"+p.js[j:]
shop=shop.replace("    var need={};","  function shopCard(){var h='',need={};",1)+"\n    return h}\n"
p.rep("  function tabWeek(){",rd('src/food_prov.js')+shop+"  function tabWeek(){")
p.rep("var T=[['day','اليوم'],['week','الأسبوع'],['foods','الأكلات'],['sups','المكملات']];","var T=[['day','اليوم'],['week','الأسبوع'],['prov','التموين'],['foods','الأكلات'],['sups','المكملات']];")
p.rep("{day:tabDay,week:tabWeek,","{day:tabDay,week:tabWeek,prov:tabProv,")
p.rep("    if(a==='tab')keep(","""    if(a==='psys')keep(function(){pv().sys=d.v;save()});
    else if(a==='cooked'){var ss=sessions(),s0=ss[0],nd=rangeNeed(s0.from,s0.to,function(f){return ck(f)>0}),it=Object.keys(nd).map(function(id){return[id,nd[id]]});if(!it.length)return;keep(function(){st.fridge=st.fridge.filter(function(b){return b.d!==TODAY});st.fridge.push({d:TODAY,items:it});save()})}
    else if(a==='frdel'){var b0=st.fridge.filter(function(b){return b.d===d.d})[0];if(!b0)return;confirmDel('تشيل أكل '+dk(b0.d)+' من التلاجة؟','هيتشال من قايمة التلاجة بس. لو لسه فيه أكل، سيبه.',function(){st.fridge=st.fridge.filter(function(b){return b.d!==d.d});save()},'شيل')}
    else if(a==='tab')keep(""")
p.rep("  $('view').addEventListener('change',function(ev){var t=ev.target,d=t.dataset;","  $('view').addEventListener('change',function(ev){var t=ev.target,d=t.dataset;if(d.ck){var f0=food(d.ck);if(f0){f0.cook=+t.value;save();var cd=document.querySelector('.ckd'),op=cd&&cd.open,y=window.scrollY;render();cd=document.querySelector('.ckd');if(cd)cd.open=op;window.scrollTo(0,y)}return}")
# هدف البروتين: مدى من 1.6 لـ 2.2 جم لكل كيلو بدل رقم ثابت
p.rep("PMIN=Math.round(1.6*W);","PMIN=Math.round(1.6*W),PMAX=Math.round(2.2*W);")
p.rep("    return{T:T,bad:bad,fx:fx,over:kl<-300,pl:pl}}","    return{T:T,bad:bad,fx:fx,over:kl<-300,pl:pl,hi:Math.max(0,p-PMAX)}}")
p.rep("  function tabDay(){",rd('src/food_protein.js')+"  function tabDay(){")
p.rep("+bar('البروتين',v.T.ea.p,v.T.pl.p,PMIN,'جم')+","+pbar(v)+")
p.rep("+(v.over?'<p class=\"hint\">قلّل:","+(v.hi>0?'<p class=\"hint\">الزيادة فوق '+PMAX+' جم مش هتبني عضل أكتر. لو عايز توفّر، شيل إضافة أو اختار اختيار أخف في وجبة.</p>':'')+pwhy()+(v.over?'<p class=\"hint\">قلّل:")
p.rep("هدف البروتين '+PMIN+' جم محسوب من وزنك ('+W+' كجم)،","هدف البروتين من '+PMIN+' لـ'+PMAX+' جم محسوب من وزنك ('+W+' كجم)،")
p.rep("var ok=p>=PMIN&&Math.abs(k-st.kcal)<=200,s=ok?10000-c:","var ok=p>=PMIN&&Math.abs(k-st.kcal)<=200,s=ok?10000-c-Math.max(0,p-PMAX)*20:")
# مكتبة الأكل: المكتبة الجاهزة (src/foodlib.js) + أكلاتي في تبويب «الأكلات»، والتسجيل بكسور وجرامات
p.rep("  function food(id){return st.foods.filter(function(f){return f.id===id})[0]}","  function food(id){return Y.foodById(id,st)}")
p.rep("  function tot(list){return list.reduce(function(a,x){var f=food(x[0]);a.p+=f.p*x[1];a.k+=f.k*x[1];a.c+=f.c*x[1];return a},{p:0,k:0,c:0})}",
      "  function tot(list){var r=list.reduce(function(a,x){var f=food(x[0]);a.p+=f.p*x[1];a.k+=f.k*x[1];a.c+=f.c*x[1];return a},{p:0,k:0,c:0});r.p=Math.round(r.p);r.k=Math.round(r.k);return r}")
p.rep("  function label(list){return list.map(function(x){var f=food(x[0]);return esc(f.n)+(x[1]>1?' ×'+x[1]:'')}).join(' + ')||'لسه مفيش أكل'}",
      "  function label(list){return list.map(function(x){return esc(Y.foodLabel(food(x[0]),x[1]))}).join(' + ')||'لسه مفيش أكل'}")
p.rep("var f=food(q[0]);return '<li><span>'+esc(f.n)+(q[1]>1?' ×'+q[1]:'')+' <span class=\"ex\">إضافة النهارده</span><small>'+f.p*q[1]+' جم بروتين · '+f.k*q[1]+' سعرة</small>",
      "var f=food(q[0]);return '<li><span>'+esc(Y.foodLabel(f,q[1]))+' <span class=\"ex\">إضافة النهارده</span><small>'+Math.round(f.p*q[1])+' جم بروتين · '+Math.round(f.k*q[1])+' سعرة</small>")
i=p.js.index("      if(ui.fed===f.id)return ")+len("      if(ui.fed===f.id)return ");j=p.js.index(";\n      return '<li><button type=\"button\" class=\"rowbtn\" data-act=\"fed\"",i)
fed=p.js[i:j]
p.cut("  function foodList(){","}).join('')+'</ul>'}\n","  function fedForm(f){return "+fed+"}\n"+rd('src/food_lib.js'))
p.cut("  function tabFoods(){return '<section class=\"card\"><h2>أكلاتي</h2>","+'<section class=\"card\"><h2>أكلة جديدة</h2>","  function tabFoods(){return tabLib()+'<section class=\"card\"><h2>أكلة جديدة</h2>")
p.rep("لو عندك رقم أدق من على العلبة، عدّله من القائمة فوق.","لو عندك رقم أدق من على العلبة، افتحها من قسم «أكلاتي» في المكتبة فوق ودوس «تعديل الأكلة».")
p.rep("    else if(a==='ff')keep(function(){ui.ff=d.v});\n","")
p.rep("if(ev.target.id==='fq'){ui.fq=ev.target.value;$('flist').innerHTML=foodList()}","")
backstep(p,"\n    function q(s){return document.querySelector(s)}\n    if(ui.fed!==null)return{form:q('[data-form=fedit]'),run:function(){keep(function(){ui.fed=null})}};\n    if(ui.sed!==null)return{form:q('[data-form=sedit]'),run:function(){keep(function(){ui.sed=null})}};\n    if(ui.addm)return{form:q('[data-form=meal]'),run:function(){keep(function(){ui.addm=false})}};\n    if(ui.tab==='foods'&&lu.open)return{run:function(){lu.open=null;render()}};\n    if(ui.tab==='day'&&ui.open)return{run:function(){keep(function(){ui.open=null})}};\n    if(ui.tab!=='day')return{form:ui.tab==='foods'?q('[data-form=fadd]'):null,run:function(){ui.tab='day';ui.err='';ui.note='';render();window.scrollTo(0,0)}};\n    ")
# المرحلة 1: قائمة الشراء من الـ7 أيام الجاية بنوع كل يوم، و«اشتريته» بيتمسح بعد أسبوع، وأضعف وجبة من اللي لسه جاية، والأرقام العربي والكسور
p.rep("function shopCard(){var h='',need={};meals().forEach(function(m){optItems(m).forEach(function(q){need[q[0]]=(need[q[0]]||0)+q[1]*7})});","function shopCard(){var h='',need=rangeNeed(TODAY,Y.addDays(TODAY,6),function(){return true});Object.keys(need).forEach(function(id){need[id]=Math.round(need[id]*10)/10});")
p.rep("<p class=\"hint\">محسوبة من اختياراتك الحالية في 7 أيام.</p>","<p class=\"hint\">محسوبة من اختياراتك في الـ7 أيام الجاية، كل يوم بوجبات نوعه (شغل أو أجازة). علامة «اشتريته» بتتشال لوحدها بعد أسبوع.</p>")
p.rep("    else if(d.bought)keep(function(){st.bought[d.bought]=t.checked;save()});","    else if(d.bought)keep(function(){if(t.checked)st.bought[d.bought]=TODAY;else delete st.bought[d.bought];save()});")
p.rep("  function save(){var o=Y.clone(st);","  (function(){var b=st.bought&&typeof st.bought==='object'?st.bought:{};Object.keys(b).forEach(function(k){if(b[k]===true)b[k]=TODAY;else if(typeof b[k]!=='string'||Y.addDays(b[k],7)<=TODAY)delete b[k]});st.bought=b})();\n  function save(){var o=Y.clone(st);")
p.rep("function weakest(key){var ms=meals(),best=null,bv=1e9;","function weakest(key){var now=Y.clock(S).min,ms=meals().filter(function(m){return !st.day.ate[m.id]&&mt(m)>now}),best=null,bv=1e9;")
p.rep("  function num(id,max){var v=$(id).value.trim();return /^\\d+$/.test(v)&&+v<=max?+v:NaN}","  function num(id,max){var v=Y.num($(id).value);return v>=0&&v<=max?Math.round(v*10)/10:NaN}")
shell('food',p.js,'الأكل',css=('food_prov.css','food_protein.css','food_lib.css'))

# ---------- الإعدادات
p=P('settings',mockjs('settings'))
p.cut("  function B(n,s,e,c,o){","DEF.meals.forEach(function(m){m.off=true});","  var B=Y.B,tk=Y.tk,DEF=Y.defaults();")
p.cut("  var st=clone(DEF);\n","if(sv&&sv.sched&&sv.sched.work)st=sv}catch(e){}","  var st=Y.settings();")
p.rep("function save(){try{localStorage.setItem(KEY,JSON.stringify(st));localStorage.setItem('yawmi-look',st.look)}catch(e){}}",
      "function save(){Y.store(KEY,st);try{localStorage.setItem('yawmi-look',st.look);window.parent.postMessage({yawmiLook:st.look},'*')}catch(e){}}")
p.cut("  function pMeals(){","  // 9,10: افتراضيات الكورسات والتصنيفات",
"""  function pMeals(){head('الوجبات');var f=Y.food();
    return '<section class="card"><h2>الوجبات والمكملات</h2><p class="hint">المواعيد والاختيارات والمكملات بتتدار من شاشة الأكل نفسها، عشان كل معلومة يبقى ليها مكان واحد.</p><ul class="rows">'+f.meals.slice().sort(function(a,b){return a.t-b.t}).map(function(m){return '<li><span>'+esc(m.n)+'<small>'+(m.work?'يوم الشغل '+fmt(m.t):'')+(m.work&&m.off?' · ':'')+(m.off?'الأجازة '+fmt(m.to):'')+'</small></span></li>'}).join('')+'</ul><button type="button" class="btn primary" data-act="gofood">افتح شاشة الأكل</button></section>'
      +'<section class="card"><div class="row"><h2>حاجات يدوية لقائمة الشراء</h2><span class="hint">'+st.shop.length+'</span></div><p class="hint">الأكل نفسه بيتحسب لوحده من اختياراتك. هنا الحاجات اللي مش في الوجبات، زي الملح والزيت.</p>'+(st.shop.length?'<ul class="rows">'+st.shop.map(function(x,i){return '<li><span>'+esc(x)+'</span><button type="button" class="x" data-act="shopdel" data-i="'+i+'" aria-label="احذف '+esc(x)+'">×</button></li>'}).join('')+'</ul>':'<p class="hint">القائمة فاضية.</p>')
      +'<form class="add" data-form="shop"><input class="field" id="in-shop" maxlength="30" placeholder="حاجة جديدة" aria-label="حاجة جديدة للقائمة"><button type="submit" class="btn">إضافة</button></form></section>'}
""",incl=False)
p.rep("['meals','الوجبات','المواعيد، الاختيارات، وقائمة الشراء','اكل فطار غدا عشا سناك شراء']","['meals','الوجبات','بتتدار من شاشة الأكل، وحاجات الشراء اليدوية','اكل فطار غدا عشا سناك شراء']")
# الكورسات: من غير تصنيفات (مش مربوطة)
p.cut("      +'<section class=\"card\"><h2>التصنيفات</h2>","المسارات بتتدار من شاشة الكورسات.</p></section>'}","}")
p.rep("['courses','الكورسات','الخطوات الافتراضية والتصنيفات','كورس خطوات تصنيف حصة فيديو']","['courses','الكورسات','الخطوات الافتراضية لأي كورس جديد','كورس خطوات حصة فيديو']")
# المؤقت: اللي شغال فعلا بس
p.rep("+gsel('اسألني \"لسه شغال؟\" بعد','timer.ask',[[120,'ساعتين'],[180,'3 ساعات'],[240,'4 ساعات']])+gtg('زرار \"ابدأ المؤقت\" في تنبيه البلوك<small>تبدأ من الإشعار من غير ما تفتح التطبيق</small>','timer.prompt')","")
# التنبيهات
p.rep("+sel('الصوت','n-sound',n.sound,[['def','الافتراضي'],['soft','هادي'],['vib','هزاز بس'],['none','صامت']])+sel('زرار التأجيل','n-snooze',n.snooze,[[5,'5 دقايق'],[10,'10 دقايق'],[15,'15 دقيقة']])","")
p.rep("+[['sleep','النوم'],['food','الأكل'],['gym','الجيم'],['course','الكورسات'],['weight','الوزن'],['wins','الإنجازات']].map(function(x){return gtg(x[1],'smart.fam.'+x[0])}).join('')+'</section>';","+'</section>';")
p.rep("<h2>التنبيهات الذكية</h2><p class=\"hint\">اللي بتطلع في لوحة المتابعة من تحليل بياناتك.</p>'+gsel('أقصى عدد في اليوم'","<h2>التنبيهات الذكية</h2><p class=\"hint\">اللي بتطلع في ملخص لوحة المتابعة من تحليل بياناتك.</p>'+gsel('أقصى عدد في الملخص'")
p.cut("    h+='<section class=\"card\"><h2>الصلاحيات</h2>","في التطبيق بيفتح نافذة أندرويد.</p></section>';",
"""    var N=nat(),ps=ui.pst;if(N&&!ps&&!ui.pstAsk){ui.pstAsk=true;N.status().then(function(x){ui.pst=x;if(ui.page==='notif')keep(function(){})})}
    h+='<section class="card"><h2>الصلاحيات</h2><p class="hint">التطبيق بيطلبها بنفسه من نافذة أندرويد. مفيش حاجة تتظبط يدوي من إعدادات التليفون.</p>'
      +(N?'<ul class="rows"><li><span>الإشعارات<small>عشان التنبيهات توصلك</small></span><button type="button" class="btn'+(ps&&ps.display?'':' primary')+'" data-act="perm" data-i="0"'+(ps&&ps.display?' disabled':'')+'>'+(ps&&ps.display?'✓ مسموح':'اطلب')+'</button></li><li><span>التنبيهات الدقيقة<small>عشان التنبيه ييجي في ميعاده بالظبط</small></span><button type="button" class="btn'+(ps&&ps.exact?'':' primary')+'" data-act="perm" data-i="1"'+(ps&&ps.exact?' disabled':'')+'>'+(ps&&ps.exact?'✓ مسموح':'اطلب')+'</button></li></ul><button type="button" class="btn" data-act="ntest">ابعت تنبيه تجريبي بعد 5 ثواني</button>'
         :'<div class="msg">التنبيهات بتشتغل في التطبيق المثبت على التليفون بس.</div>')+'</section>';""")
p.rep("    else if(a==='perm')keep(function(){ui.perm=ui.perm||{};ui.perm[i]=true});",
"""    else if(a==='gofood'){try{window.parent.location.hash='food'}catch(e){}}
    else if(a==='perm'){var N1=nat();if(N1)N1.ask(i).then(function(s){ui.pst=s;keep(function(){})})}
    else if(a==='ntest'){var N2=nat();if(N2)N2.test().then(function(r){keep(function(){ui.note=r&&r.granted?'التنبيه التجريبي هييجي بعد 5 ثواني.':'الإشعارات مش مسموحة. دوس "اطلب" الأول.'})})}
    else if(a==='bksave'){var N3=nat(),bk=Y.exportAll();if(N3)N3.backup(true).then(function(r){keep(function(){if(r&&r.ok)ui.note='اتحفظت النسخة: '+r.path;else ui.perr='ما قدرتش أحفظ الملف على التليفون.'})});
      else{try{var a2=document.createElement('a');a2.href=URL.createObjectURL(new Blob([JSON.stringify(bk)],{type:'application/json'}));a2.download='yawmi-backup-'+Y.clock(st).today+'.json';document.body.appendChild(a2);a2.click();a2.remove();keep(function(){ui.note='اتنزل ملف النسخة الاحتياطية.'})}catch(e){keep(function(){ui.perr='ما قدرتش أنزّل الملف.'})}}}""")
p.rep("function check(bl){var err='',warn=[],i,a,b;bl=bl.slice().sort(function(x,y){return x.s-y.s});","function check(bl){var err='',warn=[],i,a,b;bl=bl.slice().sort(function(x,y){return x.s-y.s});if(!bl.length)return{err:'',warn:[],sleep:0};")
p.rep("  function tg(id,lab,on){","  function nat(){try{var n=window.parent.YawmiNative;return n&&n.isNative()?n:null}catch(e){return null}}\n  function tg(id,lab,on){")
# البيانات: نسخ حقيقي
p.cut("<section class=\"card\"><h2>نسخة احتياطية يدوي</h2>","<button type=\"button\" class=\"btn\" data-act=\"restore\">استرجع</button></section>'",
"""<section class="card"><h2>نسخة احتياطية يدوي</h2><p class="hint">ملف واحد فيه كل حاجة: الإعدادات، العلامات، الأكل، الكورسات، والوزن.</p><button type="button" class="btn primary" data-act="bksave">احفظ نسخة احتياطية دلوقتي</button>'+(ui.note?'<div class="msg" role="status">'+ui.note+'</div>':'')+'</section>'
      +'<section class="card"><h2>استرجاع</h2><p class="hint">اختار ملف نسخة احتياطية، أو الصق محتواه. هيستبدل كل البيانات الحالية.</p><input class="field" type="file" id="rsf" accept="application/json,.json" aria-label="ملف النسخة" style="padding:8px"><textarea class="field" id="rs" aria-label="نسخة للاسترجاع" placeholder="أو الصق النسخة هنا" style="min-height:60px;direction:ltr;font-size:12px"></textarea>'+(ui.perr?'<div class="msg warn" role="alert">'+ui.perr+'</div>':'')+'<button type="button" class="btn" data-act="restore">استرجع</button></section>'""")
p.rep("function pData(){head('البيانات');var js=JSON.stringify(st);return","function pData(){head('البيانات');var bkm=Y.load('yawmi-bk',{});return")
p.rep("<p class=\"hint\">بتتحفظ في مجلد \"يومي\" على التليفون. آخر نسخة: لسه مفيش (نموذج).</p>'","<p class=\"hint\">بتتحفظ كملف في مجلد Documents/Yawmi على التليفون. آخر نسخة: '+(bkm.at?Y.dmy(bkm.at):'لسه مفيش')+'.</p>'")
p.cut("    else if(a==='restore'){var raw=$('rs').value.trim(),obj=null;","},'استرجع')}",
"""    else if(a==='restore'){var fl=$('rsf').files&&$('rsf').files[0],go2=function(raw){var obj=null;try{obj=JSON.parse(raw)}catch(e){}
        if(!raw){keep(function(){ui.perr='اختار ملف أو الصق النسخة الأول.'});return}
        if(Y.validBackup(obj)){var ss=null;try{ss=JSON.parse(obj.data[KEY])}catch(e){}
          if(!ss||!ss.sched||!Array.isArray(ss.sched.work)||!ss.sched.work.length||check(ss.sched.work).err||(Array.isArray(ss.sched.off)&&check(ss.sched.off).err)){keep(function(){ui.perr='النسخة دي تالفة أو فيها مواعيد متعارضة، فمش هتتسترجع.'});return}
          confirmDel('استرجاع النسخة؟','كل بيانات التطبيق الحالية هتتبدل بنسخة '+Y.dmy(String(obj.at||'').slice(0,10))+' ('+Object.keys(obj.data).length+' عنصر).',function(){Y.importAll(obj);st=Y.settings();save();ui.note='اتسترجعت النسخة.'},'استرجع');return}
        keep(function(){ui.perr='ده مش ملف نسخة احتياطية سليم من يومي.'})};
      if(fl){var fr=new FileReader();fr.onload=function(){go2(String(fr.result||'').trim())};fr.onerror=function(){keep(function(){ui.perr='ما قدرتش أقرا الملف.'})};fr.readAsText(fl)}else go2($('rs').value.trim())}""")
p.sub(r"    else if\(a==='copy'\)\{.*?\n","")
p.cut("    else if(a==='wipe')confirmDel(","},'امسح الكل');","    else if(a==='wipe')confirmDel('تمسح كل بيانات التطبيق؟','كل حاجة هتتمسح: العلامات، الوزن، الأكل، الكورسات، الملاحظات، والإعدادات. ما بيترجعش.',function(){Y.wipe();st=Y.settings();save();ui.note='اتمسحت كل البيانات، والتطبيق رجع زي أول مرة.'},'امسح الكل');")
# القفل: رقم سري بس
p.rep("gsel('طريقة الفتح','lock.how',[['bio','البصمة'],['pin','رقم سري']],1)+","")
p.rep("'+(l.how==='bio'?'الرقم السري احتياطي لو البصمة ما اشتغلتش.':'الرقم السري هو طريقة الفتح.')+' '+(l.pin?'في رقم محفوظ.':'لسه ما حددتش رقم.')+'","'+(l.pin?'في رقم محفوظ.':'لسه ما حددتش رقم، والقفل مش هيشتغل من غيره.')+'")
p.rep("بياناتك كلها على التليفون بس. مفيش حساب ولا سيرفر. في النموذج القفل مش بيشتغل فعليًا.","بياناتك كلها على التليفون بس. مفيش حساب ولا سيرفر. لو نسيت الرقم، امسح بيانات التطبيق من أندرويد واسترجع آخر نسخة احتياطية.")
p.rep("st.lock.pin='set';","st.lock.pin=a;")
p.rep("lock:st.lock.on?'مقفول بـ'+(st.lock.how==='bio'?'البصمة':'رقم سري'):'من غير قفل'","lock:st.lock.on&&st.lock.pin?'مقفول برقم سري':(st.lock.on?'حدد الرقم السري':'من غير قفل')")
p.rep("['lock','القفل والخصوصية','رقم سري أو بصمة','قفل بصمة رقم سري خصوصية']","['lock','القفل والخصوصية','رقم سري','قفل رقم سري خصوصية']")
p.rep("<small>يطلب بصمة أو رقم سري لما تفتحه</small>","<small>يطلب الرقم السري لما تفتحه</small>")
# عن التطبيق
p.cut("  function pAbout(){","هيظهر لك إشعار وتتثبت فوق القديمة من غير ما بياناتك تتمسح.</p></section>'}",
"""  function build(){try{return window.parent.YAWMI_BUILD||0}catch(e){return 0}}
  // الأساسية (yawmi.apk) ولا الكاملة (yawmi-full.apk)؟ برّه التليفون: مش معروف
  function kind(){try{var x=window.parent.YSCR;return x&&x.full?x.full():null}catch(e){return null}}
  function pAbout(){head('عن التطبيق');var b=build(),k=kind();return '<section class="card"><h2>يومي</h2><dl class="kv"><dt>النسخة</dt><dd id="ab-ver">2.0'+(b?' (بناء '+b+')':'')+(k===true?' · الكاملة':k===false?' · الأساسية':'')+'</dd><dt>التخزين</dt><dd>على التليفون فقط، من غير حساب</dd></dl>'
      +'<button type="button" class="btn primary" data-act="update">تحقق من التحديثات</button>'+(ui.note?'<div class="msg" role="status">'+ui.note+'</div>':'')+(ui.upd?'<a class="btn primary" style="display:grid;place-items:center;text-decoration:none" href="'+ui.upd+'" target="_blank" rel="noopener">نزّل النسخة الجديدة</a>':'')+'<p class="hint">النسخة الجديدة بتتثبت فوق القديمة من غير ما بياناتك تتمسح. اعمل نسخة احتياطية الأول للاحتياط.</p></section>'}""")
p.cut("    else if(a==='update')keep(","مثال للرد.'})});",
"""    else if(a==='update'){keep(function(){ui.note='بتحقق...'});fetch('https://api.github.com/repos/amr513538-maker/yawmi/releases/latest').then(function(r){return r.json()}).then(function(j){var n=+String(j.tag_name||'').replace('build-',''),b=build();
        keep(function(){if(!n)ui.note='ما قدرتش أعرف آخر نسخة.';else if(b&&n<=b)ui.note='أنت على آخر نسخة (بناء '+b+').';else{ui.note='في نسخة أحدث: بناء '+n+'.';var want=kind()===true?'yawmi-full.apk':'yawmi.apk',as=(j.assets||[]).filter(function(x){return x&&x.name===want})[0];ui.upd=(as&&as.browser_download_url)||j.html_url;if(kind()===true)ui.note+=' الكاملة بتتسطب من الكمبيوتر بسلك: adb install -r yawmi-full.apk'}})}).catch(function(){keep(function(){ui.note='مفيش نت، أو الخدمة مش متاحة دلوقتي.'})})}});""")
p.rep("<p class=\"hint\">في التطبيق بتتحفظ","<p class=\"hint\">بتتحفظ",0)
left=[m.group(0) for m in re.finditer(r"[^'<>]{0,40}(نموذج|في التطبيق)[^'<>]{0,40}",p.js)]
print('settings leftovers:',left)
# «+ بلوك جديد» بيشتغل حتى لو مفيش بلوكات
p.rep("slot?slot[0]:srt[srt.length-1].e,slot?slot[1]:srt[srt.length-1].e+30,0,{});ui.err=slot?'':","slot?slot[0]:(srt.length?srt[srt.length-1].e:480),slot?slot[1]:(srt.length?srt[srt.length-1].e:480)+30,0,{});ui.err=slot||!srt.length?'':")
# رجوع الإعدادات الأصلية: البلوكات والمهام اللي بنفس الاسم بتحتفظ بمعرفاتها (عشان علامات الأيام ما تضيعش)، وبياناتي والقفل والأيام الاستثنائية والخط زي ما هم
p.rep("'المواعيد والبلوكات والوجبات والتنبيهات هترجع زي أول مرة. علاماتك اليومية والوزن مش هيتمسحوا.',function(){var lk=st.look;st=clone(DEF);st.look=lk;",
      "'الأيام والبلوكات والعلامات والتنبيهات وباقي الإعدادات هترجع زي أول مرة. علاماتك اليومية، والوزن، والأكل، والكورسات، وبياناتي، والرقم السري، والأيام الاستثنائية مش هيتغيروا.',function(){var lk=st.look,old=st;st=clone(DEF);st.look=lk;st.font=old.font;st.me=old.me;st.exc=old.exc;st.lock=old.lock;['work','off'].forEach(function(t){(st.sched[t]||[]).forEach(function(b){var ob=(old.sched[t]||[]).filter(function(x){return x.n===b.n})[0];if(!ob)return;b.id=ob.id;b.tasks.forEach(function(x){var ot=(ob.tasks||[]).filter(function(q){return q.t===x.t})[0];if(ot)x.id=ot.id})})});")
p.rep("'+tot+' / 100</b>","'+tot+' من 100</b>")
p.rep("el.textContent=tt+' / 100';","el.textContent=tt+' من 100';")
# النوم 7 ساعات حد أدنى، وزيادة الوزن بالمعدل العلمي (مش اختيار)
p.rep("if(sl<st.policy.sleep)warn.push('النوم '+dur(sl)+' ساعة، أقل من '+dur(st.policy.sleep));","if(sl<Y.sleepMin(st))warn.push('النوم '+dur(sl)+' ساعة، أقل من '+dur(Y.sleepMin(st)));")
p.rep("sel('أقل مدة نوم','pol-sleep',st.policy.sleep,[[360,'6 ساعات'],[390,'6 ونص'],[420,'7 ساعات']])","sel('أقل مدة نوم','pol-sleep',Y.sleepMin(st),[[420,'7 ساعات'],[450,'7 ونص'],[480,'8 ساعات']])")
p.rep("+gsel('في الأسبوع','me.rate',[['low','ربع كيلو'],['mid','ربع إلى نص كيلو'],['high','نص كيلو']])+'<p class=\"hint\">لوحة المتابعة بتقارن معدلك بيه وبتحذرك لو أسرع أو أبطأ.</p></section>'}",
      "+(function(){var W=Y.weight(),g=Y.gainBand(W).kg,f=function(v){return (Math.round(v*100)/100).toString()};return '<p>من 0.25% إلى 0.5% من وزنك في الأسبوع. على وزنك الحالي ('+f(W)+' كجم) يعني من '+f(g[0])+' إلى '+f(g[1])+' كجم في الأسبوع.</p>'})()+'<p class=\"hint\">ده المعدل العلمي لزيادة العضل بأقل دهون (Iraki وزملاؤه 2019)، وبيكبر مع وزنك. لوحة المتابعة ومراجعة الأكل بيقارنوا معدلك بيه.</p></section>'}")
# أنظمة التمرين: قسم جديد بيشتغل على نفس st وبيحفظ بـ save()
p.rep("['lock','القفل والخصوصية','رقم سري','قفل رقم سري خصوصية']","['train','أنظمة التمرين','النظام الحالي، المكتبة، والتمارين','تمرين نظام جيم ارنولد عضلة مجموعات قياس تخفيف'],['lock','القفل والخصوصية','رقم سري','قفل رقم سري خصوصية']")
p.rep("data:st.abk.on?","train:(Y.trainSys(st.train.active,st)||{n:''}).n,data:st.abk.on?")
p.rep("function render(){var f={home:home,","function render(){var f={train:pTrain,home:home,")
p.rep("  function go(p){ui.page=p;","  function go(p){if(p==='train'){tu.sub='home';tu.edit=false;tu.pick=null}ui.page=p;")
p.rep("  function render(){",rd('src/train.js')+"  function render(){")
# زرار الرجوع في محرر البلوك: نسخة مقروءة من الفورم وقت فتحه (من غير ما نلمس المسودة) عشان نعرف لو اتغير
i=p.js.rindex(END); p.js=p.js[:i]+"\n  var edSnap={},render0=render;\n  render=function(){render0();if(ui.page==='blocks'&&ui.ed!==null&&ui.draft&&edSnap.d!==ui.draft){var o=ui.draft;ui.draft=clone(o);readEd();edSnap={d:o,j:JSON.stringify(ui.draft)};ui.draft=o}};"+p.js[i:]
backstep(p,"\n    if(ui.page==='blocks'&&ui.ed!==null&&ui.draft&&edSnap.d===ui.draft){readEd();return{dirty:JSON.stringify(ui.draft)!==edSnap.j,ask:'التعديلات على البلوك مش هتتحفظ.',run:function(){go('blocks')}}}\n    ")
# التنبيهات بالتاريخ: «الأيام الجاية» و«إيقاف مؤقت» فوق أنواع التنبيهات
p.rep("var h='<section class=\"card\"><h2>الأنواع</h2>'+tg('n-all'","var h=nDays()+nPause()+'<section class=\"card\"><h2>الأنواع</h2>'+tg('n-all'")
i=p.js.rindex(END); p.js=p.js[:i]+'\n'+rd('src/notif_days.js')+p.js[i:]
# هدف الوزن بالأرقام العربي والفاصلة زي المتابعة
p.rep('id="me-goal" type="number" inputmode="decimal" step="0.5" min="40" max="150"','id="me-goal" type="text" inputmode="decimal" maxlength="6"')
p.rep("g=$('me-goal').value,s=","g=$('me-goal').value.trim(),gv=Y.num(g),s=")
p.rep("else if(g!==''&&!(+g>=40&&+g<=150))","else if(g!==''&&!(gv>=40&&gv<=150))")
p.rep("st.me={name:nm,height:h,goal:g,","st.me={name:nm,height:h,goal:g===''?'':String(gv),")
# الصلاة: صفحة جديدة بعد التنبيهات
p.rep("['notif','التنبيهات',","['prayer','الصلاة','المواقيت، المكان، وتنبيه كل صلاة','صلاه صلوات فجر ظهر عصر مغرب عشاء جمعه اذان موقع مكان محافظه مدينه مواقيت'],['notif','التنبيهات',")
p.rep("function render(){var f={train:pTrain,","function render(){var f={prayer:pPrayer,train:pTrain,")
p.rep("  function go(p){if(p==='train')","  function go(p){ui.pnote='';ui.snote='';if(p==='train')")
i=p.js.rindex(END); p.js=p.js[:i]+'\n'+rd('src/prayer_set.js')+p.js[i:]
# المساعد: صفحة في الإعدادات قبل الصلاة
p.rep("['prayer','الصلاة',","['ai','المساعد','الخدمة، المفتاح، التليفون، واللي عمله المساعد','مساعد ذكي ذكاء اصطناعي ai جيميناي gemini claude كلود openrouter مفتاح شات صوت مايك مرفقات'],['prayer','الصلاة',")
p.rep("function render(){var f={prayer:pPrayer,","function render(){var f={ai:pAI,prayer:pPrayer,")
# المرحلة 4ب: المساعد على التليفون (الفقاعة والويدجت) بعد المساعد
p.rep("['prayer','الصلاة',","['phoneai','المساعد على التليفون','الفقاعة فوق التطبيقات، والويدجت','فقاعة ويدجت widget الشاشة الرئيسية فوق التطبيقات إحصائيات شات صغير'],['prayer','الصلاة',")
p.rep("function render(){var f={ai:pAI,","function render(){var f={phoneai:pPhoneAI,ai:pAI,")
p.rep("  function go(p){ui.pnote='';","  function go(p){ui.ainote='';ui.aikey=null;ui.aiq='';ui.aiall=false;ui.aishow=false;ui.pnote='';")
p.rep("  function go(p){ui.ainote='';","  function go(p){if(p==='phoneai'){ui.hbnote='';hbRead()}ui.ainote='';")
p.rep("  function go(p){if(p==='phoneai'){","  function go(p){if(p==='ai'){ui.capnote='';psRead()}if(p==='phoneai'){")
i=p.js.rindex(END); p.js=p.js[:i]+'\n'+rd('src/ai_set.js')+p.js[i:]
i=p.js.rindex(END); p.js=p.js[:i]+'\n'+rd('src/home_set.js')+p.js[i:]
# المرحلة 5: المساعد يتحكم في الشاشة، بعد «المساعد على التليفون»
p.rep("['prayer','الصلاة',","['ctl','المساعد يتحكم في الشاشة','يقرا الشاشة لما تطلب، ويعمل مهام في التطبيقات اللي تسمح بيها','تحكم شاشه سهوله الاستخدام accessibility تطبيقات مسموحه صلاحيات حساسه فكرني تذكير روتين واتساب بنوك كلمه سر'],['prayer','الصلاة',")
p.rep("function render(){var f={phoneai:pPhoneAI,","function render(){var f={ctl:pCtl,phoneai:pPhoneAI,")
p.rep("  function go(p){if(p==='ai'){","  function go(p){if(p==='ctl'){ui.ctnote='';ui.ctq='';ui.ctwq='';ui.ctrq='';ui.ctlq='';ui.ctall=false;ui.ctlall=false;ctRead()}if(p==='ai'){")
i=p.js.rindex(END); p.js=p.js[:i]+'\n'+rd('src/ctl_set.js')+p.js[i:]
# الحساب (الدخول بجوجل): أول صفحة في الإعدادات
p.rep("var PAGES=[['days',","var PAGES=[['acct','الحساب','حساب جوجل والخروج منه','حساب جوجل جيميل ايميل خروج تسجيل دخول اطلع'],['days',")
p.rep("function render(){var f={ctl:pCtl,","function render(){var f={acct:pAcct,ctl:pCtl,")
i=p.js.rindex(END); p.js=p.js[:i]+'\n'+rd('src/acct_set.js')+p.js[i:]
shell('settings',p.js+rd('src/zoom.js'),'الإعدادات',css=('train.css','notif_days.css'))
print('built today, food, settings')

# ---------- الكورسات
p=P('courses',mockjs('courses'))
p.rep("  var SLOT={s:1275,e:1335,name:'العشا والكورس'},OFF=[5],SLOTMIN=SLOT.e-SLOT.s;\n  var DAY=864e5,CUT=180,KEY='yawmi4-lib';",
"""  var S=Y.applyLook(),SL=Y.studySlot('work',S)||Y.studySlot('off',S)||{s:1275,e:1335,name:'بلوك المذاكرة'};
  var SLOT={s:SL.s,e:SL.e,name:SL.name},OFF=[0,1,2,3,4,5,6].filter(function(d){return !Y.studySlot(S.days[d]==='off'?'off':'work',S)}),SLOTMIN=SLOT.e-SLOT.s;
  var DAY=864e5,CUT=S.dayEnd||0,KEY=Y.K.lib;""")
p.cut("  var T=today(),db=null;","],log:[]};","  var T=today(),db=Y.lib();")
p.rep("function save(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}}","function save(){Y.store(KEY,db)}")
p.rep("function isOff(k){return OFF.indexOf(dow(k))>-1||!!db.offs[k]}","function isOff(k){return !Y.studySlot(Y.typeOf(k,S),S)||!!db.offs[k]}")
p.rep("c.steps=c.steps||(c.lang?['مشاهدة الدرس','تطبيق عملي','تلخيص الدرس','مراجعة المفردات']:['مشاهدة الدرس','تطبيق عملي','تلخيص الدرس']);","c.steps=c.steps||S.cdef.steps.concat(c.lang&&S.cdef.steps.indexOf('مراجعة المفردات')<0?['مراجعة المفردات']:[]);")
p.rep("lang:false,secs:[{name:'',count:''}],hours:'',mode:'wait',days:[],per:1,","lang:false,secs:[{name:'',count:''}],hours:'',mode:'wait',days:[],per:S.cdef.per||1,")
p.cut("  var phone=$('phone'),lb=[].slice.call(document.querySelectorAll('[data-set]'));","if(lk==='2'||lk==='3')setLook(lk);","")
p.cut("+'<button type=\"button\" class=\"btn\" data-act=\"offtoggle\">'","والكورسات بتتظبط عليها لوحدها.</p>'","+'<p class=\"hint\">الأجازة بتتحدد من شاشة اليوم أو الإعدادات، والكورسات بتتظبط عليها لوحدها.</p>'")
p.rep("+(db.offs[T]?'<div class=\"msg\">النهارده متسجل أجازة","+(isOff(T)?'<div class=\"msg\">النهارده متسجل أجازة")
p.rep("+(db.offs[T]&&cur.days.indexOf(d)>-1?","+(isOff(T)&&cur.days.indexOf(d)>-1?")
p.rep("<p class=\"hint\">في التطبيق المؤقت هيفضل شغال في الخلفية وله إشعار تتحكم منه.</p>","")
p.rep(" صورة الشهادة هتتضاف في التطبيق.","")
p.rep("function nice(k){var d=toDate(k);return d.getDate()+' '+MON[d.getMonth()]+(d.getFullYear()!==toDate(T).getFullYear()?' '+d.getFullYear():'')}","function nice(k){return Y.dmy(k)}")
p.cut("  function dayPicker(sel,self,act){","}).join('')+'</div>'}","""  function dayPicker(sel,self,act){var own={};
    var h='<div class="days">'+ORD.map(function(d){var off=OFF.indexOf(d)>-1,o=owner(d,self);if(o&&!off)(own[o.name]=own[o.name]||[]).push(DN[d]);
      return '<button type="button" data-act="'+act+'" data-d="'+d+'" aria-pressed="'+(sel.indexOf(d)>-1)+'"'+(off||o?' disabled':'')+(o&&!off?' aria-label="'+DN[d]+' محجوز لكورس '+esc(o.name)+'"':'')+'>'+DN[d]+(off?'<small>أجازة</small>':(o?'<small>محجوز</small>':''))+'</button>'}).join('')+'</div>';
    return h+Object.keys(own).map(function(n){return '<p class="days-own">'+own[n].join('، ')+': محجوز لكورس «'+esc(n)+'»</p>'}).join('')}""")
# تاريخ الهدف: حساب دقيق بالتقويم + زرار "خلّي الهدف هو المتوقع"
p.rep("function endDate(days,per,left){var k=T,g=0;","function endDate(days,per,left){var k=db.log.some(function(l){return l.d===T})?T:addDays(T,-1),g=0;")
p.rep("  function plan(c){","""  function fit(days,per,left,target){var o={end:endDate(days,per,left)};if(!target)return o;if(target<=T){o.bad=true;return o}
    o.diff=Math.round((toDate(target)-toDate(o.end))/DAY);if(o.diff<0)for(var q=per+1;q<=5;q++)if(endDate(days,q,left)<=target){o.per=q;break}return o}
  function fitHtml(days,per,left,target,act){var f=fit(days,per,left,target),warn=f.bad||f.diff<0;
    return '<div class="msg'+(warn?' warn':'')+'">'+(days.length*per)+' فيديو في الأسبوع، يعني تخلص '+nice(f.end)+'.'
      +(f.bad?' تاريخ الهدف لازم يكون بعد النهارده.':(target?(f.diff>0?' ده قبل هدفك بـ'+f.diff+' يوم.':(f.diff===0?' ده نفس يوم هدفك.':' ده بعد هدفك بـ'+(-f.diff)+' يوم. '+(f.per?'عشان تلحق خلّيها '+f.per+' فيديو في الحصة.':'حتى بـ5 فيديوهات في الحصة مش هتلحق. زوّد يوم أو أخّر الهدف.'))):''))+'</div>'
      +(target!==f.end?'<button type="button" class="btn" data-act="'+act+'" data-d="'+f.end+'">خلّي الهدف '+nice(f.end)+' (المتوقع)</button>':'')}
  function plan(c){""")
p.cut("        if(w.days.length&&left>0){var end=endDate(w.days,w.per,left),late=","(w.target&&w.target>T?' ده قبل هدفك.':''))+'</div>'}}","        if(w.days.length&&left>0)h+=fitHtml(w.days,w.per,left,w.target,'wtgt')}")
p.cut("      if(s.days.length&&c.total){var en=endDate(s.days,s.per,c.total-c.done);","' ده قبل هدفك.'):'')+'</div>'}","      if(s.days.length&&c.total&&c.total>c.done)h+=fitHtml(s.days,s.per,c.total-c.done,s.target,'stgt');")
p.rep("    else if(a==='wfill'){readWiz();w[t.dataset.to]=t.dataset.v}","    else if(a==='wfill'){readWiz();w[t.dataset.to]=t.dataset.v}\n    else if(a==='wtgt'){readWiz();w.target=t.dataset.d;w.err=''}")
p.rep("    else if(a==='sgo'){readStart();","    else if(a==='stgt'){readStart();ui.start.target=t.dataset.d;ui.start.err=''}\n    else if(a==='sgo'){readStart();")
p.rep("if(c.target){r.diff=Math.round((toDate(c.target)-toDate(r.end))/DAY);r.need=Math.ceil(left/Math.max(1,(toDate(c.target)-toDate(T))/DAY/7))}","if(c.target){var ft=fit(c.days,c.per||1,left,c.target);r.diff=Math.round((toDate(c.target)-toDate(r.end))/DAY);r.per=ft.per||0}")
p.rep("if(f&&f.diff<0)h+='<div class=\"msg warn\">عشان توصل هدفك محتاج '+f.need+' فيديو في الأسبوع.</div>';","if(f&&f.diff<0)h+='<div class=\"msg warn\">'+(f.per?'عشان تلحق هدفك خلّيها '+f.per+' فيديو في الحصة.':'حتى بـ5 فيديوهات في الحصة مش هتلحق الهدف. زوّد يوم أو أخّر الهدف.')+'</div>';")
p.rep("if(ui.view==='wiz'&&ui.w.step===3&&/^w-(per|target)$/.test(t.id)){readWiz();render()}\n    if(/^s-(per|target)$/.test(t.id)){readStart();render()}","if(ui.view==='wiz'&&ui.w.step===3&&/^w-(per|target)$/.test(t.id)){var y1=window.scrollY;readWiz();render();window.scrollTo(0,y1)}\n    if(/^s-(per|target)$/.test(t.id)){var y2=window.scrollY;readStart();render();window.scrollTo(0,y2)}")
assert '.need' not in p.js, [m.start() for m in re.finditer(r'\.need',p.js)]
left=[m.group(0) for m in re.finditer(r"[^'<>]{0,50}(نموذج|في التطبيق|للعرض)[^'<>]{0,50}",p.js)]
print('courses leftovers:',left)
# الرجوع من الخلفية: النهارده والبيانات بتتقري من جديد
p.rep("  render();\n})();","  window.addEventListener('message',function(ev){if(ev.data&&ev.data.yawmiRefresh){db=Y.lib();render()}});\n  render();\n})();")
# المؤقت: مؤقت على كورس اتمسح بيتشال، وحذف الكورس بيمسح مؤقته، و«وقّف الكورس» بيسأل لو المؤقت شغال
p.rep("db.timer=db.timer||null;","db.timer=db.timer||null;if(db.timer&&!db.courses.some(function(q){return q.id===db.timer.id}))db.timer=null;")
p.rep("db.courses=db.courses.filter(function(q){return q.id!==c.id});","db.courses=db.courses.filter(function(q){return q.id!==c.id});if(db.timer&&db.timer.id===c.id)db.timer=null;")
p.rep("(c.status==='paused'?'كمّل':'إيقاف مؤقت')","(c.status==='paused'?'كمّل':'وقّف الكورس')")
p.rep("    else if(a==='pause'){\n","    else if(a==='pause'&&c.status==='active'&&db.timer&&db.timer.id===c.id&&elapsed()>0&&!t.dataset.ok){confirmDel('توقف الكورس؟','المؤقت شغال على «'+esc(c.name)+'»، ووقته ('+hms(elapsed())+') هيضيع لو ما سجلتش الحصة الأول.',function(){t.dataset.ok='1';t.click()},'وقّف');return}\n    else if(a==='pause'){\n")
p.rep("+wl.length+' / '+goal+' حصة</b>","+wl.length+' من '+Y.plural(goal,'حصة واحدة','حصتين','حصص','حصة')+'</b>")
p.rep("+dn+' / '+sc.count+'</span>","+dn+' من '+sc.count+'</span>")
# المراجعة المتباعدة: الفاصل حسب الصندوق الحالي قبل الترقية (1، 2، 4، 7، 14 يوم) — Cepeda 2006
p.rep("w.box=Math.min(5,w.box+1);w.due=addDays(T,IV[w.box]);","w.due=addDays(T,IV[Math.min(5,Math.max(1,w.box))]);w.box=Math.min(5,w.box+1);")
backstep(p,"\n    if(ui.view==='wiz'&&ui.w&&ui.w.step>1)return{run:function(){document.querySelector('[data-act=wprev]').click()}};\n    if(ui.view==='home'&&ui.open)return{run:function(){ui.open=null;render()}};\n    if(ui.view==='home'&&ui.mode!=='courses')return{run:function(){ui.mode='courses';render();window.scrollTo(0,0)}};\n    ")
# المرحلة 1: الكورسات. حساب الخلاص من سجل الكورس نفسه، ومن غير بلوك مذاكرة ما يطلعش تاريخ وهمي، والسلسلة بتعدّي الأجازات، وتعديل كورس خلص من غير خطوة الأيام، وتنبيه الأيام المحجوزة
p.rep("function endDate(days,per,left){var k=db.log.some(function(l){return l.d===T})?T:addDays(T,-1),g=0;while(left>0&&g++<4000){k=addDays(k,1);if(days.indexOf(dow(k))>-1&&!isOff(k))left-=per}return k}",
"function endDate(days,per,left,cid){var k=cid&&db.log.some(function(l){return l.d===T&&l.id===cid})?T:addDays(T,-1),g=0,any=false;for(var z=1;z<=28&&!any;z++){var kz=addDays(T,z-1);if(days.indexOf(dow(kz))>-1&&!isOff(kz))any=true}if(!any)return null;while(left>0&&g++<4000){k=addDays(k,1);if(days.indexOf(dow(k))>-1&&!isOff(k))left-=per}return left>0?null:k}")
p.rep("  function fit(days,per,left,target){var o={end:endDate(days,per,left)};","  function fit(days,per,left,target,cid){var o={end:endDate(days,per,left,cid)};if(!o.end)return{none:true};")
p.rep("if(endDate(days,q,left)<=target){o.per=q;break}","{var eq=endDate(days,q,left,cid);if(eq&&eq<=target){o.per=q;break}}")
p.rep("  function fitHtml(days,per,left,target,act){var f=fit(days,per,left,target),warn=f.bad||f.diff<0;","  function fitHtml(days,per,left,target,act,cid){var f=fit(days,per,left,target,cid),warn=f.bad||f.diff<0;if(f.none)return NOSLOT;")
p.rep("h+=fitHtml(s.days,s.per,c.total-c.done,s.target,'stgt');","h+=fitHtml(s.days,s.per,c.total-c.done,s.target,'stgt',c.id);")
p.rep("h+=fitHtml(w.days,w.per,left,w.target,'wtgt')}","h+=fitHtml(w.days,w.per,left,w.target,'wtgt',w.id)}")
p.rep("    var r={end:endDate(c.days,c.per||1,left)};","    var r={end:endDate(c.days,c.per||1,left,c.id)};if(!r.end)return null;")
p.rep("var ft=fit(c.days,c.per||1,left,c.target);","var ft=fit(c.days,c.per||1,left,c.target,c.id);")
p.rep("    if(f){kv.push(['المتوقع يخلص',nice(f.end)]);","    if(!f&&c.status==='active'&&c.days.length&&c.total>c.done)kv.push(['المتوقع يخلص','مش محسوب: مفيش بلوك مذاكرة في أيامه']);\n    if(f){kv.push(['المتوقع يخلص',nice(f.end)]);")
p.rep("في الأسبوع) يخلص '+nice(endDate(fd,1,c.total))","في الأسبوع)'+(function(e){return e?' يخلص '+nice(e):'، بس مفيش بلوك مذاكرة فيها'})(endDate(fd,1,c.total))")
p.rep("+(f?'<dt>المتوقع يخلص</dt><dd>'+nice(f.end)+'</dd>':'')","+(f?'<dt>المتوقع يخلص</dt><dd>'+nice(f.end)+'</dd>':(c.status==='active'&&c.days.length&&c.total>c.done?'<dt>المتوقع يخلص</dt><dd>مفيش بلوك مذاكرة</dd>':''))")
p.rep("  function streak(){var has=function(k){return db.log.some(function(l){return l.d===k})},n=0,k=T;if(!has(k))k=addDays(k,-1);while(has(k)){n++;k=addDays(k,-1)}return n}",
"  function streak(){var has=function(k){return db.log.some(function(l){return l.d===k})},first=db.log.reduce(function(a,l){return !a||l.d<a?l.d:a},''),n=0,k=T;if(!first)return 0;if(!has(k))k=addDays(k,-1);while(k>=first&&(has(k)||isOff(k))){if(has(k))n++;k=addDays(k,-1)}return n}")
p.rep("  function owner(d,self){","  var NOSLOT='<div class=\"msg warn\">مفيش بلوك مذاكرة في الأيام دي، فمش هقدر أحسب هتخلص إمتى. شغّل «بلوك مذاكرة» في بلوك من الإعدادات.</div>';\n  function owner(d,self){")
p.rep("if(w.mode==='now'){if(c.status==='wait'){c.status='active';c.start=T;delete c.order}c.days=w.days.filter(function(d){return !owner(d,c.id)});c.per=w.per;c.target=w.target}",
"var drop=[];if(w.mode==='now'&&c.status!=='done'){if(c.status==='wait'){c.status='active';c.start=T;delete c.order}drop=w.days.filter(function(d){return owner(d,c.id)});c.days=w.days.filter(function(d){return !owner(d,c.id)});c.per=w.per;c.target=w.target}")
p.rep("[c.status]+'.';ui.w=null}","[c.status]+'.'+(drop.length?' أيام '+drop.map(function(d){return DN[d]}).join('، ')+' اتحجزت لكورس تاني، فاتشالت منه. عدّل أيامه.':'');ui.w=null}")
p.rep("      else if(!w.err){if(w.step<3){","      else if(!w.err){var fin2=w.step===2&&w.id&&byId(w.id).status==='done';if(w.step<3&&!fin2){")
p.rep("data-act=\"wnext\">'+(w.step<3?'التالي':'حفظ الكورس')","data-act=\"wnext\">'+(w.step<3&&!(w.step===2&&w.id&&byId(w.id).status==='done')?'التالي':'حفظ الكورس')")
p.rep("'+wTotal()+' فيديو في '+w.secs.length+' أقسام</span>","'+wTotal()+' فيديو في '+Y.plural(w.secs.length,'قسم واحد','قسمين','أقسام','قسم')+'</span>")
p.rep("+(isOff(T)?'<div class=\"msg\">النهارده متسجل أجازة: مفيش حصة، وتواريخ الانتهاء اتحسبت من غيره.</div>':'')","+(OFF.length===7?'<div class=\"msg warn\">مفيش بلوك مذاكرة في أي يوم، فالكورسات مش متجدولة. شغّل «بلوك مذاكرة» في بلوك من الإعدادات.</div>':(isOff(T)?'<div class=\"msg\">النهارده متسجل أجازة: مفيش حصة، وتواريخ الانتهاء اتحسبت من غيره.</div>':''))")
shell('courses',p.js,'الكورسات')

# ---------- المتابعة
p=P('progress',mockjs('progress'))
p.rep("  var DAY=864e5,CUT=180,START='2026-11-21',END='2027-05-21',KEY='yawmi-dash';","  var S=Y.applyLook(),FD=Y.food(),DAY=864e5,CUT=S.dayEnd||0,START=S.me.start||'2026-11-21',END=S.me.end||'2027-05-21',KEY=Y.K.dash;")
p.rep("st.fixes=st.fixes||{};st.pts=st.pts||JSON.parse(JSON.stringify(DEFPTS));","st.fixes=st.fixes||{};st.pts={};Object.keys(DEFPTS).forEach(function(k){var m=S.marks.filter(function(x){return x.k===k})[0];st.pts[k]=m&&m.on?m.p:0});st.goal=+S.me.goal||0;")
p.rep("function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}","function save(){Y.store(KEY,st);var s2=Y.settings(),g=st.goal?String(st.goal):'';if(String(s2.me.goal||'')!==g){s2.me.goal=g;Y.store(Y.K.set,s2)}}")
p.cut("  var DAYS=[];(function(){var n=diff(T,START);","DAYS.push(o)}})();","  var DAYS=[];(function(){var ks=Y.dayKeys().filter(function(k){return k<T});if(!ks.length)return;var k=ks[0];while(k<T){DAYS.push(Y.record(k,S,FD));k=addDays(k,1)}})();")
p.rep("var PARTS=[['meal','الأكل',30],['gym','الجيم',25],['course','الكورس',20],['sleep','النوم',15],['prep','التجهيز',5],['cre','الكرياتين',5]];",
      "var PARTS=[['meal','الأكل',30],['gym','الجيم',25],['course','الكورس',20],['sleep','النوم',15],['prep','التجهيز',5],['cre','الكرياتين',5]];PARTS.forEach(function(p){var m=S.marks.filter(function(x){return x.k===p[0]})[0];if(m)p[1]=m.n});\n  function skipPart(o,k){return (o.off&&(k==='gym'||k==='course'))||(o.noc&&k==='course')||(o.nog&&k==='gym')}")
p.rep("if(k==='meal')return o.meal.filter(Boolean).length/4;","if(k==='meal')return o.meal.filter(Boolean).length/o.meal.length;")
p.rep("PARTS.forEach(function(p){if(o.off&&(p[0]==='gym'||p[0]==='course'))return;of+=p[2];got+=p[2]*part(o,p[0])});return Math.round(100*got/of)}","PARTS.forEach(function(p){if(skipPart(o,p[0]))return;of+=p[2];got+=p[2]*part(o,p[0])});return of?Math.round(100*got/of):0}")
p.rep("PARTS.forEach(function(p){if(y.off&&(p[0]==='gym'||p[0]==='course'))return;var v=part(y,p[0]);","PARTS.forEach(function(p){if(skipPart(y,p[0]))return;var v=part(y,p[0]);",2)
p.rep("function brief(c){var y=c.y,off=dow(T)===5,eng=[0,2,4].indexOf(dow(T))>-1,","function brief(c){var y=c.y,off=Y.typeOf(T,S)==='off',LT=Y.libToday(T),")
p.rep("'شغل، جيم، وكورس '+(eng?'الإنجليزي':'المحاسبة')+' بالليل.'","'شغل، جيم'+(LT.c?'، وكورس '+esc(LT.c.name)+' بالليل.':'، ومفيش كورس محجوز النهارده.')")
p.rep("var MN=['الفطار','الغدا','السناك','العشا'],","var MN=Y.mealsOf('work',FD).map(function(x){return x.m.n}),",2)
p.rep("var cm={acc:0,eng:0};P.forEach(function(o){cm[o.cid]+=o.smin});var mx=Math.max(cm.acc,cm.eng,1),",
      "var cm={};P.forEach(function(o){if(o.cid&&o.course)cm[o.cid]=(cm[o.cid]||0)+o.smin});var LB=Y.load(Y.K.lib,{courses:[]}),cn=function(id){var x=(LB.courses||[]).filter(function(q){return q.id===id})[0];return x?x.name:'كورس'},mx=Math.max.apply(null,Object.keys(cm).map(function(k){return cm[k]}).concat([1])),")
p.sub(r"\+'<div class=\"hb\"><div><span>المحاسبة</span>.*?hm\(cm\.eng\)\+' س</b></div></div>'","+(Object.keys(cm).length?'<div class=\"hb\">'+Object.keys(cm).map(function(k){return '<div><span>'+esc(cn(k))+'</span><span class=\"bar\"><i style=\"width:'+(100*cm[k]/mx)+'%\"></i></span><b>'+hm(cm[k])+' س</b></div>'}).join('')+'</div>':'')")
p.rep("<span class=\"pill\">أسبوع '+Math.min(26,Math.floor(diff(T,START)/7)+1)+' من 26</span>'","<span class=\"pill\">أسبوع '+Math.max(1,Math.min(Math.round(diff(END,START)/7),Math.floor(diff(T,START)/7)+1))+' من '+Math.round(diff(END,START)/7)+'</span>'")
n=p.js.count('<span class="ex">مثال</span>'); p.js=p.js.replace('<span class="ex">مثال</span>',''); print('ex removed',n)
p.rep("    if(ui.tab==='sum')h+='<div class=\"msg\">الوزن أرقامك الحقيقية. باقي الأرقام <b>بيانات مثال</b>، وفي التطبيق هتتحسب من علاماتك اليومية.</div>';",
"""    if(!DAYS.length){$('bar').innerHTML='';$('view').innerHTML=h+'<section class="card"><h2>اللوحة هتبدأ من بكرة</h2><p class="hint">المتابعة بتتحسب من الأيام اللي خلصت. علّم على مهامك ووجباتك النهارده من شاشة اليوم، وبكرة هتلاقي هنا رقمك اليومي والتنبيهات والتوقعات.</p></section><section class="card"><h2>الوزن</h2>'+secW(c)+'</section>';return}
    if(DAYS.length<7&&ui.tab==='sum')h+='<div class="msg">عندك '+YW.plural(DAYS.length,'يوم واحد','يومين','أيام','يوم')+' مسجلة بس. الأرقام هتبقى أدق بعد أسبوع.</div>';""")
p.rep("alHtml(al.slice(0,3))+(al.length>3?","alHtml(al.slice(0,S.smart.max||3))+(al.length>(S.smart.max||3)?")
p.rep("+(x.fix?'<button","+(false&&x.fix?'<button")
p.rep("<p class=\"hint\">في التطبيق هدف الوزن بيتحدد من مكان واحد: الإعدادات، ثم بياناتي. الخانة دي هنا للتجربة في النموذج بس.</p>","<p class=\"hint\">هدف الوزن هو نفسه اللي في الإعدادات، ثم بياناتي. لو عدلته هنا بيتعدل هناك.</p>")
p.cut("    h+='<h2 style=\"font-size:14px\">صور قبل وبعد</h2>","هتتحفظ على التليفون بتاريخها.</p>';","")
p.rep("+'<button type=\"button\" class=\"btn\" data-act=\"pdf\">تصدير التقرير PDF</button></section>';","+'</section>';")
p.rep("function nice(k){var d=toDate(k);return d.getDate()+' '+MON[d.getMonth()]+(d.getFullYear()!==toDate(T).getFullYear()?' '+d.getFullYear():'')}","function nice(k){return Y.dmy(k)}")
p.rep("<h2>تقرير '+MON[toDate(T).getMonth()]+'</h2>","<h2>تقرير شهر '+T.slice(5,7)+'/'+T.slice(0,4)+'</h2>")
# رقم يومي واحد مع شاشة اليوم: أجزاء الرقم من Y.record، والعلامة اللي مالهاش بنود ما بتتحسبش، والعلامات المخصصة داخلة
p.rep("st.goal=+S.me.goal||0;","S.marks.forEach(function(m){st.pts[m.k]=m.on?m.p:0});st.goal=+S.me.goal||0;")
p.rep("function skipPart(o,k){return (o.off","function skipPart(o,k){if(o.na&&o.na[k]!==undefined)return !!o.na[k];return (o.off")
p.rep("PARTS.forEach(function(p){var m=S.marks.filter(function(x){return x.k===p[0]})[0];if(m)p[1]=m.n});","PARTS.forEach(function(p){var m=S.marks.filter(function(x){return x.k===p[0]})[0];if(m)p[1]=m.n});S.marks.forEach(function(m){if(!PARTS.some(function(p){return p[0]===m.k}))PARTS.push([m.k,m.n,m.p])});")
p.rep("function part(o,k){if(k==='meal')return o.meal.filter(Boolean).length/o.meal.length;","function part(o,k){if(o.parts&&typeof o.parts[k]==='number')return o.parts[k];if(k==='meal')return o.meal.length?o.meal.filter(Boolean).length/o.meal.length:0;")
p.rep("var u=a.filter(function(o){return !(o.off&&(k==='gym'||k==='course'))})","var u=a.filter(function(o){return !skipPart(o,k)})")
p.rep("PARTS.filter(function(p){return !(y.off&&(p[0]==='gym'||p[0]==='course'))})","PARTS.filter(function(p){return !skipPart(y,p[0])})")
p.rep("na=o.off&&(k==='gym'||k==='course')","na=k!=='score'&&skipPart(o,k)")
p.rep("mo.filter(function(o){return !(o.off&&(p[0]==='gym'||p[0]==='course'))})","mo.filter(function(o){return !skipPart(o,p[0])})")
# الأيام اللي مفيهاش أي تسجيل ما بتتحسبش أيام فاشلة
p.rep("while(k<T){DAYS.push(Y.record(k,S,FD));k=addDays(k,1)}","while(k<T){var r0=Y.record(k,S,FD);if(r0.has)DAYS.push(r0);k=addDays(k,1)}")
# النوم: من الأيام اللي ميعاد نومها متسجل بس
p.rep("function avg(a,f){return a.length?a.reduce(function(x,o){return x+f(o)},0)/a.length:0}","function avg(a,f){var v=a.map(f).map(function(x){return typeof x==='boolean'?+x:x}).filter(function(x){return typeof x==='number'&&isFinite(x)});return v.length?v.reduce(function(x,y){return x+y},0)/v.length:0}\n  function hasSl(a){return a.some(function(o){return o.hrs!==null&&o.hrs!==undefined})}")
p.rep("var ah=avg(w7,function(o){return o.hrs});if(ah<6.5)","var ah=avg(w7,function(o){return o.hrs});if(hasSl(w7)&&ah<6.5)")
p.rep("dv=Math.round(b1-b0);","dv=hasSl(c.w7)&&hasSl(c.p7)?Math.round(b1-b0):0;")
p.rep("for(var i=1;i<a.length;i++)(a[i-1].hrs<6.5?s1:s2).push(a[i].s);","for(var i=1;i<a.length;i++)if(a[i-1].hrs!==null)(a[i-1].hrs<6.5?s1:s2).push(a[i].s);")
p.rep("function secSleep(c){var P=c.P,","function secSleep(c){if(!hasSl(c.P))return '<p class=\"hint\">مفيش ميعاد نوم متسجل لسه. علّم على مهمة النوم من شاشة اليوم وقت ما تنام فعلًا.</p>';var P=c.P,")
p.rep("'<div class=\"'+(o.hrs<6.5?'lo':'')+'\"><b>'+num(o.hrs)+'</b><i style=\"height:'+Math.min(100,100*o.hrs/9)+'%\"></i>'","'<div class=\"'+(o.hrs!==null&&o.hrs<6.5?'lo':'')+'\"><b>'+(o.hrs===null?'—':num(o.hrs))+'</b><i style=\"height:'+Math.min(100,100*(o.hrs||0)/9)+'%\"></i>'")
p.rep("' · نوم '+num(o.hrs)+' س</p>'","(o.hrs===null?'':' · نوم '+num(o.hrs)+' س')+'</p>'")
p.rep("function(c){return num(avg(c.P,function(o){return o.hrs}))+' س في الليلة'}","function(c){return hasSl(c.P)?num(avg(c.P,function(o){return o.hrs}))+' س في الليلة':'مفيش تسجيل'}")
# العدادات بصيغة «من»
p.rep("' ('+y.meal.filter(Boolean).length+'/4)'","' ('+y.meal.filter(Boolean).length+' من '+y.meal.length+')'")
p.rep("Math.round(p[2]*v)+'/'+p[2]+'</b>","Math.round(p[2]*v)+' من '+p[2]+'</b>")
p.rep("أكل '+o.meal.filter(Boolean).length+'/4'","أكل '+o.meal.filter(Boolean).length+' من '+o.meal.length")
p.rep("return c.P.filter(function(o){return o.meal.every(Boolean)}).length+'/'+YW.plural(c.P.length,'يوم واحد','يومين','أيام','يوم')+' كامل'","return 'يوم كامل: '+c.P.filter(function(o){return o.meal.every(Boolean)}).length+' من '+c.P.length")
p.rep("+'/'+YW.plural(c.gD.length,'تمرين واحد','تمرينين','تمارين','تمرين')+''","+' من '+YW.plural(c.gD.length,'تمرين واحد','تمرينين','تمارين','تمرين')")
p.js=p.js.replace("+' / '+","+' من '+"); assert "+' / '+" not in p.js
p.rep("<small>أيام 4 وجبات كاملة</small>","<small>أيام الأكل الكامل</small>")
p.rep("في الملخص بيظهر أهم 3 بس.","في الملخص بيظهر أهم '+(S.smart.max||3)+' بس.")
p.rep("meas:['المقاسات والصور',","meas:['المقاسات',")
p.sub(r"    else if\(a==='pdf'\)\{[^\n]*?top\(\)\}\n","")
p.rep("  render();\n})();","  window.addEventListener('message',function(ev){if(ev.data&&ev.data.yawmiRefresh)location.reload()});\n  render();\n})();")
# بيانات تالفة: الأوزان بتتفلتر وبتتحول أرقام، والحالة الباقية ما بتضيعش لو قايمة الأوزان فاضية
p.rep("if(sv&&Array.isArray(sv.w)&&sv.w.length)st=sv}catch(e){}","if(sv&&typeof sv==='object'&&!Array.isArray(sv)){var w0=(Array.isArray(sv.w)?sv.w:[]).filter(function(x){return x&&typeof x.d==='string'&&isFinite(+x.v)&&+x.v>0}).map(function(x){x.v=+x.v;return x});sv.w=w0.length?w0:st.w;st=sv}}catch(e){}")
p.rep("st.notes=st.notes||{};st.meas=st.meas||[];st.hide=st.hide||[];","st.notes=st.notes&&typeof st.notes==='object'&&!Array.isArray(st.notes)?st.notes:{};st.meas=Array.isArray(st.meas)?st.meas:[];st.hide=Array.isArray(st.hide)?st.hide:[];")
# مسح نص الملاحظة وحفظها فاضية بيسأل قبل الحذف
p.rep("if(k==='note'){v=$('in-note').value.trim();if(v)st.notes[ui.day]=v;else delete st.notes[ui.day];save()}","if(k==='note'){v=$('in-note').value.trim();if(v)st.notes[ui.day]=v;else if(st.notes[ui.day]){var dd=ui.day;confirmDel('حذف الملاحظة؟','الخانة فاضية، فملاحظة يوم '+nice(dd)+' هتتحذف.',function(){delete st.notes[dd];save()});return}save()}")
# الوزن: المعدل العلمي (0.25%–0.5% من الوزن في الأسبوع) من مكان واحد، والنوم: هدف من الإعدادات بحد أدنى 7 ساعات
p.rep("function hasSl(a){",
"""var BAND=[0,0],SLP=Y.sleepMin(S)/60;
  function wNow(){var t=trend();return t.length?t[t.length-1].v:st.w[st.w.length-1].v}
  function setBand(){BAND=Y.gainBand(wNow()).kg;return BAND}
  function n2(v){return (Math.round(v*100)/100).toString()}
  function bandTxt(){return 'من '+n2(BAND[0])+' إلى '+n2(BAND[1])+' كجم في الأسبوع'}
  function slTxt(h){return h%1?Math.floor(h)+' ساعات ونص':h+' ساعات'}
  function bedSd(a){var b=a.filter(function(o){return o.hrs!==null&&o.hrs!==undefined});if(b.length<3)return null;var m=avg(b,function(o){return o.bed});return Math.sqrt(avg(b,function(o){return (o.bed-m)*(o.bed-m)}))}
  function hasSl(a){""")
p.rep("c.lastW=st.w[st.w.length-1];c.r=wRate();","c.lastW=st.w[st.w.length-1];c.r=wRate();setBand();")
p.rep("if(r!==null&&r>.6)add('n','الوزن بيزيد أسرع من المطلوب',sign(r)+' كجم في الأسبوع. طبيعي في أول شهر مع الكرياتين. لو فضل كده بعد أسبوعين، قلّل شوية.');",
    "if(r!==null&&r>BAND[1])add('n','الوزن بيزيد أسرع من المطلوب',sign(r)+' كجم في الأسبوع، والمعدل العلمي '+bandTxt()+'. طبيعي في أول شهر مع الكرياتين. لو فضل كده بعد أسبوعين، قلّل شوية.');")
p.rep("if(r!==null&&r<.1)add('w','الوزن واقف','المعدل '+sign(r)+' كجم في الأسبوع، والمطلوب ربع إلى نص كيلو.',",
    "if(r!==null&&r<BAND[0])add('w',r<.1?'الوزن واقف':'الوزن بيزيد أبطأ من المطلوب','المعدل '+sign(r)+' كجم في الأسبوع، والمعدل العلمي '+bandTxt()+'.',")
p.rep("if(hasSl(w7)&&ah<6.5)add('d','نومك أقل من 6 ساعات ونص',","if(hasSl(w7)&&ah<SLP)add('d','نومك أقل من '+slTxt(SLP),")
p.rep("(a[i-1].hrs<6.5?s1:s2)","(a[i-1].hrs<SLP?s1:s2)")
p.rep("'بعد ليلة نوم أقل من 6 ساعات ونص، رقمك","'بعد ليلة نوم أقل من '+slTxt(SLP)+'، رقمك")
p.rep("""    return '<div class="tiles"><div class="tile"><small>متوسط ميعاد النوم</small><b>'+bt(ab)+'</b></div><div class="tile"><small>متوسط ساعات النوم</small><b>'+num(ah)+' س</b></div></div>'
      +'<p class="hint">نمت قبل 12 في '+ok+' من '+YW.plural(P.length,'يوم واحد','يومين','أيام','يوم')+'.</p>'+(ah<6.5?'<div class="msg warn">متوسط نومك أقل من 6 ساعات ونص، وده بيأثر على التمرين والتضخيم.</div>':'')""",
"""    var sl=P.filter(function(o){return o.hrs!==null&&o.hrs!==undefined}),hit=sl.filter(function(o){return o.hrs>=SLP}).length,sd=bedSd(P);
    return '<div class="tiles"><div class="tile"><small>متوسط ميعاد النوم</small><b>'+bt(ab)+'</b></div><div class="tile"><small>متوسط ساعات النوم</small><b>'+num(ah)+' س</b></div>'
      +'<div class="tile"><small>وصلت هدف النوم</small><b>'+hit+' من '+sl.length+'</b><span class="dl eq">هدفك '+slTxt(SLP)+'</span></div>'
      +'<div class="tile"><small>انتظام ميعاد النوم</small><b>'+(sd===null?'—':'± '+Math.round(sd)+' د')+'</b><span class="dl '+(sd===null?'eq':(sd<=30?'up':(sd<=60?'eq':'dn')))+'">'+(sd===null?'محتاج 3 ليالي':(sd<=30?'منتظم':(sd<=60?'متذبذب شوية':'مش منتظم')))+'</span></div></div>'
      +'<p class="hint">نمت قبل 12 في '+ok+' من '+YW.plural(P.length,'يوم واحد','يومين','أيام','يوم')+'. الانتظام: ميعاد نومك بيبعد في المتوسط كام دقيقة عن ميعادك المعتاد، وأقل من نص ساعة كويس.</p>'
      +(ah<SLP?'<div class="msg warn">متوسط نومك أقل من هدفك ('+slTxt(SLP)+')، وده بيأثر على التمرين والتضخيم.</div>':'')""")
p.rep("(o.hrs!==null&&o.hrs<6.5?'lo':'')","(o.hrs!==null&&o.hrs<SLP?'lo':'')")
p.rep("<p class=\"hint\">البرتقالي: أقل من 6 ساعات ونص.","<p class=\"hint\">البرتقالي: أقل من هدفك ('+slTxt(SLP)+').")
p.rep("""  function secW(c){var h='',lastW=c.lastW;""",
"""  function goalEta(w){var a=Y.weeksTo(w,st.goal,.5),b=Y.weeksTo(w,st.goal,.25);return{a:Math.ceil(a),b:Math.ceil(b),da:addDays(T,Math.ceil(a*7)),db:addDays(T,Math.ceil(b*7))}}
  function secW(c){var h='',lastW=c.lastW,r=c.r,tw=wNow(),inb=r===null?null:(r<BAND[0]?'dn':(r>BAND[1]?'warn':'up')),wk=Math.max(0,diff(END,T)/7);
    h+='<div class="tiles"><div class="tile"><small>وزنك الفعلي (بعد التنعيم)</small><b>'+num(tw)+' كجم</b><span class="dl eq">آخر قراءة '+num(lastW.v)+'</span></div>'
      +'<div class="tile"><small>معدل الزيادة (آخر 4 أسابيع)</small><b>'+(r===null?'—':'<bdi dir="ltr">'+(r>0?'+':'')+n2(r)+'</bdi> كجم')+'</b><span class="dl '+(inb==='up'?'up':(inb===null?'eq':'dn'))+'">'+(r===null?'محتاج قراءتين':(inb==='up'?'في المعدل العلمي':(inb==='dn'?'أبطأ من العلمي':'أسرع من العلمي')))+'</span></div></div>'
      +'<p class="hint">المعدل العلمي لزيادة العضل بأقل دهون: 0.25% إلى 0.5% من وزنك في الأسبوع، يعني '+bandTxt()+'. الوزن بيتذبذب يوم بيوم بالمياه والأكل، عشان كده الحكم على الخط مش على القراءة.</p>';
    if(st.goal&&st.goal>tw){var e=goalEta(tw);h+='<div class="msg">بالمعدل العلمي هتوصل '+num(st.goal)+' كجم بين '+nice(e.da)+' و'+nice(e.db)+' (من '+e.a+' إلى '+e.b+' أسبوع).'
      +(e.da>END?' ده بعد نهاية الخطة ('+nice(END)+')، يعني الهدف أكبر من مدة الخطة.':(e.db>END?' لو مشيت على أبطأ المعدل هتعدّي نهاية الخطة ('+nice(END)+').':' ده قبل نهاية الخطة ('+nice(END)+').'))+'</div>'}
    else if(!st.goal&&wk>0)h+='<p class="hint">لحد نهاية الخطة ('+nice(END)+') المعدل العلمي يوصلك من '+num(tw*Math.pow(1.0025,wk))+' إلى '+num(tw*Math.pow(1.005,wk))+' كجم. حط هدف وأنا أقولك هتوصله إمتى.</p>';""")
p.rep("var rU=r===null?0:Math.max(-.5,Math.min(.5,r)),clamp=r!==null&&Math.abs(r)>.5,","var rU=r===null?0:Math.max(-BAND[1],Math.min(BAND[1],r)),clamp=r!==null&&Math.abs(r)>BAND[1],")
p.rep("'، واتحسب بحد أقصى نص كيلو)'","'، واتحسب بحد أقصى '+n2(BAND[1])+' كجم)'")
p.rep("عشان كده التوقع محسوب بنص كيلو في الأسبوع بدل معدلك الفعلي.","عشان كده التوقع محسوب بـ'+n2(BAND[1])+' كجم في الأسبوع (أعلى المعدل العلمي) بدل معدلك الفعلي.")
p.rep("sign(.375*wk)","sign((BAND[0]+BAND[1])/2*wk)")
p.rep("وزيادة ربع إلى نص كيلو في الأسبوع.</p></section>'","وزيادة '+bandTxt()+'.</p></section>'")
p.rep("if(st.goal&&r!==null){var rU=Math.max(-.5,Math.min(.5,r));","if(st.goal&&r!==null){var rU=Math.max(-BAND[1],Math.min(BAND[1],r));")
p.rep("+(st.goal?'<div><span>توصل هدف الوزن ('+num(st.goal)+')<small>'+(rU>0&&st.goal>lastW.v?'باقي '+num(st.goal-lastW.v)+' كجم'",
      "+(st.goal?'<div><span>توصل هدف الوزن ('+num(st.goal)+')<small>'+(rU>0&&st.goal>lastW.v?'باقي '+num(st.goal-lastW.v)+' كجم'+(st.goal>wNow()?'. بمعدلك الحالي التاريخ ده، وبالمعدل العلمي ('+nice(goalEta(wNow()).da)+' – '+nice(goalEta(wNow()).db)+')':'')")
# التمرين في قسم الجيم: سجل التمارين الواضح بدل الدواير، قياس الأسبوع، مجموعات العضلات الفعلية، والنوم والتمرين
p.sub(r"'<p class=\"hint\">سجل التمارين: الدايرة أكبر كل ما التمرين أطول\.</p>'\+weekGrid\(P,function\(o\)\{.*?\}\)\s*\+'<div class=\"row\"><span class=\"hint\">خطة 6 شهور","'<h3 class=\"sub\">سجل التمارين</h3>'+gymLog(P)+'<div class=\"row\"><span class=\"hint\">خطة 6 شهور")
p.rep("""<i style="width:'+(100*el/diff(END,START))+'%"></i></div>';""","""<i style="width:'+(100*el/diff(END,START))+'%"></i></div>'+gymTrain(c);""")
p.rep("  function secGym(c){",rd('src/progress_train.js')+"  function secGym(c){")
p.rep("    else if(a==='day')keep(","    else if(a==='gday')keep(function(){GSEL=GSEL===d?null:d});\n    else if(a==='ltip')keep(function(){TT[k]=TT[k]===+d?undefined:+d});\n    else if(a==='day')keep(")
assert not re.search(r'\bY\.',mockjs('progress'))
p.js=re.sub(r'\bY\.','YW.',p.js)
left=[m.group(0) for m in re.finditer(r"[^'<>]{0,60}(نموذج|في التطبيق|للعرض|مثال|pdf|PDF)[^'<>]{0,60}",p.js)]
print('progress leftovers:'); [print('   ',x) for x in left]
backstep(p,"\n    if(ui.edit)return{run:function(){ui.edit=false;render()}};\n    if(ui.day)return{run:function(){keep(function(){ui.day=null})}};\n    if(Object.keys(ui.open).some(function(k){return ui.open[k]}))return{run:function(){keep(function(){ui.open={}})}};\n    if(ui.tab!=='sum')return{run:function(){ui.tab='sum';ui.draft=null;render();window.scrollTo(0,0)}};\n    ")
# المرحلة 1: المتابعة. مذاكرة الأجازة من سجل الكورسات، «—» بدل 0% لما مفيش أيام، جملة واحدة لما الأقوى هو الأضعف، حد الجيم من الإعدادات، وتأكيد قبل مسح هدف الوزن
p.rep("sess=P.filter(function(o){return o.course}).length;","sess=P.filter(function(o){return o.course}).length;var a0=addDays(T,-({week:7,month:30,q:90,all:9999}[ui.per])),offd={};(LB.log||[]).forEach(function(l){if(!l||typeof l.d!=='string'||l.d<a0||l.d>Y)return;if(P.some(function(o){return o.d===l.d&&!o.off&&o.course}))return;if(l.id)cm[l.id]=(cm[l.id]||0)+Math.round((+l.ms||0)/60000);if(!P.some(function(o){return o.d===l.d}))vids+=(+l.n||0);offd[l.d]=1});var nOff=Object.keys(offd).length;mx=Math.max.apply(null,Object.keys(cm).map(function(k){return cm[k]}).concat([1]));")
p.rep("<small>حصص</small><b>'+sess+' من '+gD.length+'</b></div>","<small>حصص</small><b>'+sess+' من '+gD.length+'</b>'+(nOff?'<span class=\"dl up\">+ مذاكرة في '+YW.plural(nOff,'يوم واحد','يومين','أيام','يوم')+' برّه الجدول</span>':'')+'</div>")
p.rep("rows.map(function(x){var f=function(a){var u=a.map(x[1]).filter(function(v){return v!==null});return u.length?x[2]*u.reduce(function(p,q){return p+q},0)/u.length:0},A=f(tw),B=f(lw);return rrow(x[0],tw.length?Math.round(A)+(x[2]===100?'%':''):'—',Math.round(B)+(x[2]===100?'%':''),tw.length?Math.sign(Math.round(A)-Math.round(B)):0)}).join('')",
"rows.map(function(x){var f=function(a){var u=a.map(x[1]).filter(function(v){return v!==null});return u.length?x[2]*u.reduce(function(p,q){return p+q},0)/u.length:null},A=f(tw),B=f(lw),tx=function(v){return v===null?'مفيش أيام':Math.round(v)+(x[2]===100?'%':'')};return rrow(x[0],tw.length?tx(A):'—',tx(B),A!==null&&B!==null?Math.sign(Math.round(A)-Math.round(B)):0)}).join('')")
p.rep("PARTS.forEach(function(p){var v=avg(mo.filter(function(o){return !skipPart(o,p[0])}),function(o){return part(o,p[0])});if(!best||v>best[1])best=[p[1],v];if(!wst||v<wst[1])wst=[p[1],v]});",
"PARTS.forEach(function(p){var u=mo.filter(function(o){return !skipPart(o,p[0])});if(!u.length)return;var v=avg(u,function(o){return part(o,p[0])});if(!best||v>best[1])best=[p[1],v];if(!wst||v<wst[1])wst=[p[1],v]});")
p.rep("<dt>أقوى حاجة</dt><dd>'+best[0]+' · '+Math.round(100*best[1])+'%</dd><dt>محتاجة شغل</dt><dd>'+wst[0]+' · '+Math.round(100*wst[1])+'%</dd>'",
"'+(!best?'':(Math.round(100*best[1])===Math.round(100*wst[1])?'<dt>الأجزاء</dt><dd>كلها نفس المستوى · '+Math.round(100*best[1])+'%</dd>':'<dt>أقوى حاجة</dt><dd>'+best[0]+' · '+Math.round(100*best[1])+'%</dd><dt>محتاجة شغل</dt><dd>'+wst[0]+' · '+Math.round(100*wst[1])+'%</dd>'))")
p.rep("rate=function(a,k){var u=a.filter(function(o){return !skipPart(o,k)});return u.length?avg(u,function(o){return part(o,k)}):0};","rate=function(a,k){var u=a.filter(function(o){return !skipPart(o,k)});return u.length?avg(u,function(o){return part(o,k)}):null};")
p.rep("PARTS.forEach(function(p){var x=rate(lw,p[0]),y=ww.length?rate(ww,p[0]):x,d=Math.round(100*(x-y));","PARTS.forEach(function(p){var x=rate(lw,p[0]),y=ww.length?rate(ww,p[0]):x;if(x===null)return;if(y===null)y=x;var d=Math.round(100*(x-y));")
p.rep("أقوى حاجة '+hi[0]+(lo[1]<1?'، واللي نقصك '+lo[0]+'.':'، وما نقصكش حاجة.')","'+(!hi?'مفيش أجزاء متحسبة.':(hi[1]===lo[1]?(lo[1]>=1?'عملت كل حاجة.':(lo[1]<=0?'ما اتعلّمش على حاجة.':'كل الأجزاء اتعملت جزء منها بس.')):'أقوى حاجة '+hi[0]+(lo[1]<1?'، واللي نقصك '+lo[0]+'.':'، وما نقصكش حاجة.')))")
p.rep("if(g7.length>=3&&ga>135)","if(g7.length>=3&&ga>GM-15)")
p.rep("(gAvg>150?'<div class=\"msg warn\">متوسط التمرين أطول من ساعتين ونص، وده بياكل من وقت الكورس.</div>':'')","(gAvg>GM?'<div class=\"msg warn\">متوسط التمرين أطول من '+durW(GM)+'، وده بياكل من وقت الكورس.</div>':'')")
p.rep("lg=wd.filter(function(o){return o.gmin>130}),sh=wd.filter(function(o){return o.gmin<=130});","lg=wd.filter(function(o){return o.gmin>GM-20}),sh=wd.filter(function(o){return o.gmin<=GM-20});")
p.rep("'لما التمرين بيعدّي ساعتين و10 دقايق،","'لما التمرين بيعدّي '+durW(GM-20)+'،")
p.rep("<dd>'+low[0]+' ('+Math.round(100*low[1])+'% بس)</dd>","<dd>'+(low?low[0]+' ('+Math.round(100*low[1])+'% بس)':'—')+'</dd>")
p.rep("  function perDays(){","  var GM=+(S.policy&&S.policy.gymmax)||150;\n  function durW(m){var h=Math.floor(m/60),r=m%60;return (h?YW.plural(h,'ساعة','ساعتين','ساعات','ساعة'):'')+(r?(h?' و':'')+(r===30&&h?'نص':(r===15&&h?'ربع':YW.plural(r,'دقيقة','دقيقتين','دقايق','دقيقة'))):'')}\n  function perDays(){")
p.rep("if($('in-goal').value===''){st.goal=0;save()}","if($('in-goal').value===''){if(st.goal){confirmDel('تمسح هدف الوزن؟','هدف '+num(st.goal)+' كجم هيتشال، والتوقعات هتتحسب من غير هدف.',function(){st.goal=0;save()});return}}")
# المرحلة 2: كل قراءات الوزن بزرار «عرض الكل»، وخانات الوزن بتقبل الأرقام العربي
p.rep("+'<ul class=\"log\">'+st.w.slice().reverse().slice(0,5).map(","+'<ul class=\"log\">'+st.w.slice().reverse().slice(0,ui.wall?st.w.length:5).map(")
p.rep("(st.w.length>1?'<button type=\"button\" class=\"x\" data-act=\"wdel\" data-d=\"'+x.d+'\" aria-label=\"احذف وزن '+nice(x.d)+'\">×</button>':'<span></span>')+'</li>'}).join('')+'</ul>';",
"(st.w.length>1?'<button type=\"button\" class=\"x\" data-act=\"wdel\" data-d=\"'+x.d+'\" aria-label=\"احذف وزن '+nice(x.d)+'\">×</button>':'<span></span>')+'</li>'}).join('')+'</ul>'+(st.w.length>5?'<button type=\"button\" class=\"btn\" data-act=\"wall\">'+(ui.wall?'اعرض آخر 5 بس':'عرض الكل ('+YW.plural(st.w.length,'قراءة واحدة','قراءتين','قراءات','قراءة')+')')+'</button>':'');")
p.rep("    else if(a==='wdel')","    else if(a==='wall')keep(function(){ui.wall=!ui.wall});\n    else if(a==='wdel')")
p.rep("<input class=\"field\" id=\"in-w\" type=\"number\" inputmode=\"decimal\" step=\"0.1\" min=\"40\" max=\"150\"","<input class=\"field\" id=\"in-w\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\"")
p.rep("id=\"in-goal\" type=\"number\" inputmode=\"decimal\" step=\"0.5\" min=\"40\" max=\"150\"","id=\"in-goal\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\"")
p.rep("if(k==='w'){v=parseFloat($('in-w').value);","if(k==='w'){v=YW.num($('in-w').value);")
p.rep("if(k==='goal'){v=parseFloat($('in-goal').value);","if(k==='goal'){v=YW.num($('in-goal').value);")
# ق2 وق3: شيل «اقتراحات اتطبقت» وزرار التطبيق المقفول وبقايا الصور (البيانات المتخزنة زي ما هي)
p.rep("var done=x.fix&&st.fixes[x.fix[0]];\n","\n")
p.sub(r"\+\(false&&x\.fix\?'<button type=\"button\" class=\"btn'.*?'</button>':''\)","")
p.sub(r"\n    else if\(a==='fix'\)keep\(function\(\)\{st\.fixes\[k\]=true;save\(\);ui\.note='[^']*'\+t\.dataset\.t\+'[^']*'\}\);","")
p.rep("  $('view').addEventListener('change',function(ev){var t=ev.target;if(!t.dataset.pic||!t.files||!t.files[0])return;try{ui.pics[t.dataset.pic]=URL.createObjectURL(t.files[0])}catch(e){}keep(function(){})});\n","")
p.rep(",merr:'',pics:{}};",",merr:''};")
shell('progress','var YW=window.Y;\n'+p.js,'المتابعة',css=('progress_train.css',))
for f in ['start.js','start.css','core.js','prayer.js','ai.js','ai_phone.js','ai_screen.js','ai_ui.js','home.js','ai.css','office.js','app.css','train.css','progress_train.css','food_prov.css','food_protein.css','food_lib.css','notif_days.css','foodlib.js']: shutil.copy(os.path.join(R,'src',f),os.path.join(R,'www',f))
# صور التمارين (Free Exercise DB، ملكية عامة): src/ex → www/ex
os.makedirs(os.path.join(R,'www','ex'),exist_ok=True)
for f in sorted(os.listdir(os.path.join(R,'src','ex'))):
    if f.endswith('.jpg'): shutil.copy(os.path.join(R,'src','ex',f),os.path.join(R,'www','ex',f))
print('built all')
