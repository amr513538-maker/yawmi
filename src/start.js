// يومي: الدخول بحساب جوجل، وأسئلة أول مرة اللي بتبني يومك، والخروج لوحده بعد 30 يوم (المدة مش بتظهر للمستخدم)
// الدخول شغال بس لما النسخة فيها «Web client ID» (GoogleAuthPlugin.config). البيانات كلها بتفضل على التليفون
(function(){
  var Y=window.Y,N=window.YawmiNative,phone=document.getElementById('phone'),frame=document.getElementById('frame');if(!Y||!phone)return;
  var AK='yawmi-auth',OW='yawmi-owner',CF='yawmi-authcfg',GD='yawmi-guide',TTL=30*864e5;
  function get(k){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v&&typeof v==='object'?v:null}catch(e){return null}}
  function put(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function nat(){return !!(N&&N.isNative&&N.isNative()&&N.auth)}
  // الدخول متظبط؟ آخر قيمة معروفة (عشان القرار يبقى فوري) وبعدين بنسأل التليفون
  function conf(){try{return localStorage.getItem(CF)==='1'&&nat()}catch(e){return false}}
  function valid(){var a=get(AK),n=Date.now();return !!(a&&a.sub&&a.at>0&&n-a.at<TTL&&a.at<=n+6*36e5)}
  function need(){if(conf()&&!valid())return 'login';if(Y.onb()==='new'&&!S.skipQ)return 'q';return ''}

  var DN=['الأحد','الاثنين','التلات','الأربع','الخميس','الجمعة','السبت'],ORDD=[6,0,1,2,3,4,5];
  var MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  // السرعة الصحية في الأسبوع (كيلو)
  var RATES={gain:{low:[.25,'هادي','ربع كيلو'],mid:[.375,'متوسط','ربع لنص كيلو'],high:[.5,'سريع','نص كيلو']},lose:{low:[.25,'هادي','ربع كيلو'],mid:[.5,'متوسط','نص كيلو'],high:[.75,'سريع','تلت تربع كيلو']}};
  var STEPS=['عنك','هدفك','يومك','الجيم والأكل','الكورسات والصلاة'];
  function blank(){return{name:'',h:'',w:'',goal:'gain',tw:'',rate:'mid',end:'',picked:false,work:[6,0,1,2,3],ws:'09:00',we:'17:00',wake:'07:00',sleep:'23:30',gym:'work',gt:'19:00',meals:4,courses:[],cname:'',pray:'gps',gov:'cairo'}}
  var S={el:null,v:'',step:0,warn:false,cal:null,dlg:null,err:'',busy:false,pend:null,a:blank()};

  // ---- التواريخ والأوقات
  function today(){return Y.clock().today}
  function t2m(t){var p=String(t||'').split(':');return p.length===2?(+p[0])*60+(+p[1]):NaN}
  function days(a,b){return Math.round((Y.toDate(b)-Y.toDate(a))/864e5)}
  function n(v){return Y.num(v)}
  function diff(){return Math.abs(n(S.a.tw)-n(S.a.w))}
  function badT(){var a=S.a,w=n(a.w),t=n(a.tw);if(a.goal==='keep'||String(a.tw).trim()==='')return '';if(!(t>=30&&t<=250))return 'اكتب وزن صح بالكيلو.';
    if(a.goal==='gain'&&!(t>w))return 'الوزن اللي عاوز توصله لازم يكون أكبر من وزنك دلوقتي ('+w+' كيلو).';if(a.goal==='lose'&&!(t<w))return 'الوزن اللي عاوز توصله لازم يكون أقل من وزنك دلوقتي ('+w+' كيلو).';return ''}
  function expected(){var a=S.a;if(a.goal==='keep'||String(a.tw).trim()===''||badT())return '';return Y.addDays(today(),Math.ceil(diff()/RATES[a.goal][a.rate][0])*7)}
  function pl(k,one,two,few,many){return Y.plural(k,one,two,few,many)}
  function wkLbl(d){var w=Math.max(1,Math.round(d/7)),mo=Math.round(d/30.4);return 'حوالي '+pl(w,'أسبوع','أسبوعين','أسابيع','أسبوع')+(mo>=2?' ('+pl(mo,'شهر','شهرين','شهور','شهر')+')':'')}

  // ---- الشاشة
  function open(v){S.v=v;if(!S.el){S.el=document.createElement('div');S.el.className='st';S.el.id='start';S.el.setAttribute('role','dialog');S.el.setAttribute('aria-modal','true');phone.appendChild(S.el);
      bg(true)}render()}
  function bg(on){[frame,document.querySelector('.nav'),document.getElementById('ai-fab'),document.getElementById('ai')].forEach(function(x){if(!x)return;x.inert=on;if(on)x.setAttribute('aria-hidden','true');else x.removeAttribute('aria-hidden')})}
  function close(){if(S.el){S.el.remove();S.el=null}bg(false);S.v='';S.dlg=null;S.cal=null}
  function check(){var w=need();if(w==='login'){if(S.v!=='login'){put(AK,null);S.dlg=null;S.cal=null;open('login')}}else if(w==='q'){if(S.v!=='q'&&S.v!=='sum'){S.a=blank();var a=get(AK);if(a)S.a.name=a.first||a.name||'';S.step=0;open('q')}}else if(S.v==='login')close()}

  function vLogin(){var ow=get(OW),old=Y.onb()==='old'&&!ow,again=!!ow;
    return '<div class="st-sc"><div class="st-logo">يومي</div><div class="st-c"><h2 style="margin:0 0 6px;font:var(--w) 21px var(--display)">'+(again?'سجّل الدخول تاني':old?'أهلًا بيك في التحديث الجديد':'أهلًا بيك في يومي')+'</h2>'
      +'<p class="hint" style="margin:0 16px">'+(again?'سجّل الدخول بحساب جوجل عشان تكمّل. بياناتك كلها محفوظة على التليفون، وهترجع زي ما هي.'
        :old?'من النسخة دي يومي بيفتح بحساب جوجل. بياناتك اللي على التليفون زي ما هي ومش هتتمسح.'
        :'منظّم يومك: الشغل والجيم والأكل والكورسات والصلاة. ادخل بحساب جوجل وجاوب على كام سؤال، ويومك هيتبني ليك.')+'</p></div>'
      +'<div style="margin-top:auto">'+(S.err?'<div class="st-msg warn" role="alert" style="margin-bottom:10px">'+esc(S.err)+'</div>':'')
      +'<button type="button" class="btn gbtn" data-s="google"'+(S.busy?' disabled':'')+'><b>G</b>'+(S.busy?'بيفتح حساب جوجل…':'سجّل الدخول بحساب جوجل')+'</button>'
      +'<p class="hint st-c">يومي بياخد من حسابك الاسم والإيميل والصورة بس. بياناتك بتفضل على تليفونك.</p></div></div>'}

  function chips(key,arr){return '<div class="st-chips">'+ORDD.map(function(d){return '<button type="button" class="st-chip'+(arr.indexOf(d)>-1?' on':'')+'" data-s="day" data-k="'+key+'" data-d="'+d+'" aria-pressed="'+(arr.indexOf(d)>-1)+'">'+DN[d]+'</button>'}).join('')+'</div>'}
  function opt(act,val,cur,lbl){return '<button type="button" class="st-chip'+(cur===val?' on':'')+'" data-s="'+act+'" data-k="'+val+'" aria-pressed="'+(cur===val)+'">'+lbl+'</button>'}
  function fld(id,lbl,val,ph,mode,type){return '<label class="f">'+lbl+'<input class="fd" data-m="'+id+'" type="'+(type||'text')+'"'+(mode?' inputmode="'+mode+'"':'')+' value="'+esc(val)+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+' autocomplete="off"></label>'}
  function err(m){return S.warn&&m?'<div class="st-err" role="alert">'+m+'</div>':''}

  // ---- التحقق من كل خطوة
  function stepErr(st){var a=S.a;
    if(st===0){if(!String(a.name).trim())return 'اكتب اسمك.';var h=n(a.h),w=n(a.w);if(!(h>=120&&h<=230))return 'اكتب طولك بالسنتيمتر (من 120 لـ 230).';if(!(w>=30&&w<=250))return 'اكتب وزنك بالكيلو.';return ''}
    if(st===1){if(a.goal==='keep')return '';if(String(a.tw).trim()==='')return 'اكتب الوزن اللي عاوز توصله.';return badT()}
    if(st===2){var W=t2m(a.wake),L=t2m(a.sleep);if(isNaN(W)||isNaN(L))return 'اختار ميعاد الصحيان والنوم.';
      if(a.work.length){var s=t2m(a.ws),e=t2m(a.we);if(isNaN(s)||isNaN(e))return 'اختار مواعيد الشغل.';if(e<=s)return 'نهاية الشغل لازم تكون بعد بدايته. لو شغلك بالليل ظبّطه من الإعدادات بعد كده.';if(s<W+30)return 'الشغل بيبدأ قبل ما تصحى بنص ساعة على الأقل. راجع ميعاد الصحيان.';if(L>W&&e>L-30)return 'الشغل بيخلص بعد ميعاد النوم. راجع المواعيد.'}
      return ''}
    if(st===3){if(a.gym==='none')return '';var g=t2m(a.gt),W2=t2m(a.wake),L2=sleepEnd();if(isNaN(g))return 'اختار ميعاد الجيم.';if(g<W2+30)return 'الجيم قبل ما تصحى. راجع الميعاد.';if(g+90>L2-30)return 'الجيم (ساعة ونص) بيخلص بعد ميعاد النوم. اختار ميعاد أبدري.';
      if((a.gym==='work'||a.gym==='both')&&a.work.length){var s2=t2m(a.ws),e2=t2m(a.we);if(g<e2&&g+90>s2)return 'ميعاد الجيم وقت الشغل. اختار ميعاد قبل '+Y.fmt(s2-90)+' أو بعد '+Y.fmt(e2)+'.'}return ''}
    return ''}
  function sleepEnd(){var W=t2m(S.a.wake),L=t2m(S.a.sleep);return L>W?L:1440}

  function vQ(){var st=S.step,a=S.a,e=stepErr(st),h='<div class="st-hd"><div class="st-steps">'+STEPS.map(function(x,i){return '<i class="'+(i<=st?'on':'')+'"></i>'}).join('')+'</div><h1>'+STEPS[st]+'<small>خطوة '+(st+1)+' من '+STEPS.length+' · تقدر تغيّر أي حاجة بعدين من الإعدادات</small></h1></div><div class="st-sc"><div class="st-card">';
    if(st===0)h+=fld('name','اسمك <small>(من حساب جوجل لو دخلت بيه)</small>',a.name,'مثال: أحمد')+fld('h','طولك (سم)',a.h,'مثال: 175','numeric')+fld('w','وزنك النهارده (كيلو)',a.w,'مثال: 70','decimal')+'<button type="button" class="st-link" data-s="restore">عندك نسخة احتياطية من يومي؟ استرجعها بدل الأسئلة</button>';
    if(st===1){h+='<label class="f">عاوز إيه؟</label><div class="st-chips">'+opt('goal','gain',a.goal,'أزوّد وزن')+opt('goal','lose',a.goal,'أنزّل وزن')+opt('goal','keep',a.goal,'أثبت وزني')+'</div>';
      if(a.goal!=='keep'){h+=fld('tw','الوزن اللي عاوز توصله (كيلو) <small>· وزنك دلوقتي '+esc(a.w)+'</small>',a.tw,'مثال: '+(a.goal==='gain'?Math.round(n(a.w)+8):Math.round(n(a.w)-8)),'decimal')
        +(badT()?'<div class="st-err" role="alert">'+badT()+'</div>':'')
        +'<label class="f">السرعة في الأسبوع</label><div class="st-chips">'+['low','mid','high'].map(function(k){var r=RATES[a.goal][k];return opt('rate',k,a.rate,r[1]+' · '+r[2])}).join('')+'</div>'+est()}
      else h+='<p class="hint">هنتابع وزنك ونقولك لو اتغيّر كتير.</p>'}
    if(st===2){var off=ORDD.filter(function(d){return a.work.indexOf(d)<0});
      h+='<label class="f">أيام الشغل</label>'+chips('work',a.work)+'<p class="hint">'+(a.work.length?'الباقي أيام أجازة: '+(off.map(function(d){return DN[d]}).join('، ')||'مفيش')+'.':'مفيش أيام شغل: كل الأيام أجازة.')+'</p>'
        +(a.work.length?'<div class="st-two"><label class="f" style="margin:0">الشغل من<input class="fd" type="time" data-m="ws" value="'+a.ws+'"></label><label class="f" style="margin:0">لحد<input class="fd" type="time" data-m="we" value="'+a.we+'"></label></div>':'')
        +'<div class="st-two"><label class="f" style="margin:0">بتصحى<input class="fd" type="time" data-m="wake" value="'+a.wake+'"></label><label class="f" style="margin:0">بتنام<input class="fd" type="time" data-m="sleep" value="'+a.sleep+'"></label></div>'}
    if(st===3){h+='<label class="f">بتروح الجيم إمتى؟</label><div class="st-chips">'+opt('gym','work',a.gym,'أيام الشغل')+opt('gym','off',a.gym,'أيام الأجازة')+opt('gym','both',a.gym,'الاتنين')+opt('gym','none',a.gym,'مش بروح')+'</div>'
        +(a.gym!=='none'?'<label class="f">الساعة كام؟<input class="fd" type="time" data-m="gt" value="'+a.gt+'"></label><p class="hint">التمرين ساعة ونص. تقدر تغيّر المدة والأيام بعدين من الإعدادات › البلوكات.</p>':'')
        +'<label class="f">كام وجبة في اليوم؟</label><div class="st-chips">'+[3,4,5].map(function(k){return opt('meals',String(k),String(a.meals),String(k))}).join('')+'</div>'}
    if(st===4){h+='<label class="f">بتذاكر كورسات؟ <small>(اختياري)</small></label>'
        +(a.courses.length?'<div style="margin-top:6px">'+a.courses.map(function(c,i){return '<div class="st-row"><span>'+esc(c)+'</span><button type="button" class="st-chip" data-s="cdel" data-k="'+i+'" aria-label="شيل '+esc(c)+'">شيل</button></div>'}).join('')+'</div>':'<p class="hint">مفيش كورسات لسه.</p>')
        +'<div class="st-two" style="grid-template-columns:2fr 1fr"><input class="fd" style="margin:0" data-m="cname" value="'+esc(a.cname)+'" placeholder="مثال: الإنجليزي" aria-label="اسم الكورس" autocomplete="off"><button type="button" class="btn" data-s="cadd">ضيف</button></div>'
        +'<label class="f">مواعيد الصلاة حسب</label><div class="st-chips">'+opt('pray','gps',a.pray,'موقعي (هيطلب إذن)')+opt('pray','gov',a.pray,'أختار المحافظة')+'</div>'
        +(a.pray==='gov'?'<select class="fd" data-m="gov" aria-label="المحافظة">'+((window.YPray&&window.YPray.GOV)||[]).map(function(g){return '<option value="'+g[0]+'"'+(g[0]===a.gov?' selected':'')+'>'+esc(g[1])+'</option>'}).join('')+'</select>':'')}
    h+=err(e)+'</div></div><div class="st-foot'+(st?'':' one')+'">'+(st?'<button type="button" class="btn" data-s="back">رجوع</button>':'')+'<button type="button" class="btn p" data-s="next">'+(st===STEPS.length-1?'شوف يومك':'التالي')+'</button></div>';
    return h}

  function est(){var a=S.a,ex=expected();if(!ex)return '<div class="st-est"><div class="l">التاريخ المتوقع</div><p class="hint" style="margin:4px 0 0">اكتب الوزن اللي عاوز توصله وهنحسبلك التاريخ.</p></div>';
    if(!a.picked)a.end=ex;var d=days(today(),a.end),need=d>0?diff()/(d/7):99,max=RATES[a.goal].high[0],bad=need>max+1e-9;
    return '<div class="st-est'+(bad?' bad':'')+'" aria-live="polite"><div class="l">'+(a.picked?'التاريخ اللي اخترته':'التاريخ المتوقع (اتحسب لوحده)')+'</div><div class="d">'+Y.dmy(a.end)+'</div>'
      +'<div class="l">'+wkLbl(d)+' · '+(Math.round(diff()*10)/10)+' كيلو · حوالي '+(Math.round(need*100)/100)+' كيلو في الأسبوع</div>'
      +(bad?'<p class="hint" style="color:#b3261e">ده أسرع من الصحي (أقصى حاجة '+max+' كيلو في الأسبوع). الأحسن ترجع للمتوقع.</p>':a.picked?'<p class="hint">المتوقع بالسرعة دي: '+Y.dmy(ex)+'.</p>':'<p class="hint">اتحسب من وزنك وهدفك بالسرعة اللي اخترتها. تقدر تغيّره.</p>')
      +'<div class="st-two"><button type="button" class="btn" data-s="calopen">📅 اختار تاريخ تاني</button>'+(a.picked?'<button type="button" class="btn p" data-s="calreset">رجّع المتوقع</button>':'<span></span>')+'</div></div>'}
  function vCal(){var c=S.cal;if(!c)return '';var first=new Date(c.y,c.m,1),lead=(first.getDay()+1)%7,cnt=new Date(c.y,c.m+1,0).getDate(),ex=expected(),T=today(),h='',p2=function(x){return ('0'+x).slice(-2)};
    for(var i=0;i<lead;i++)h+='<span></span>';
    for(var d=1;d<=cnt;d++){var k=c.y+'-'+p2(c.m+1)+'-'+p2(d);h+='<button type="button" data-s="calpick" data-k="'+k+'" class="'+(k===c.sel?'sel ':'')+(k===ex?'ex':'')+'"'+(days(T,k)<7?' disabled':'')+' aria-label="'+Y.dmy(k)+'">'+d+'</button>'}
    var atMin=c.y*12+c.m<=+T.slice(0,4)*12+(+T.slice(5,7)-1);
    return '<div class="st-ov"><div class="st-dlg st-cal" role="dialog" aria-label="اختار التاريخ"><div class="mh"><button type="button" class="nav" data-s="calprev"'+(atMin?' disabled':'')+' aria-label="الشهر اللي فات">›</button><b>'+MN[c.m]+' '+c.y+'</b><button type="button" class="nav" data-s="calnext" aria-label="الشهر الجاي">‹</button></div>'
      +'<div class="g7">'+['س','ح','ن','ث','ر','خ','ج'].map(function(x){return '<span>'+x+'</span>'}).join('')+h+'</div>'
      +(ex?'<p class="lg">النقطة = التاريخ المتوقع ('+Y.dmy(ex)+')</p>':'')
      +'<div class="st-row" style="margin-top:6px"><span>اخترت</span><b>'+Y.dmy(c.sel)+'</b></div><div class="st-two"><button type="button" class="btn" data-s="calx">إلغاء</button><button type="button" class="btn p" data-s="calok">تمام</button></div></div></div>'}

  // ---- يومك من الإجابات
  var MEALN={3:[['m1','الفطار'],['m2','الغدا'],['m4','العشا']],4:[['m1','الفطار'],['m2','الغدا'],['m3','السناك'],['m4','العشا']],5:[['m1','الفطار'],['m5','سناك الصبح'],['m2','الغدا'],['m3','السناك'],['m4','العشا']]};
  function plan(){var a=S.a,B=Y.B,tk=Y.tk,W=t2m(a.wake),L=sleepEnd(),ws=t2m(a.ws),we=t2m(a.we),g=t2m(a.gt),noC=false;
    function gymOn(t){return a.gym==='both'||a.gym===t}
    function sched(t){var o=[B('الصبح',W,Math.min(W+30,L-60),6,{tasks:[tk('صحيان')]})];
      if(t==='work'&&a.work.length)o.push(B('الشغل',ws,we,6,{locked:true}));
      if(gymOn(t))o.push(B('الجيم',g,g+90,2,{timer:true,gym:true,tasks:[tk('تمرين اليوم','gym'),tk('شاور')]}));
      if(a.courses.length){var busy=o.slice().sort(function(x,y){return x.s-y.s}),cur=W+30,cs=null;
        // أقرب ساعة فاضية بعد آخر حاجة في اليوم، وإلا أول ساعة فاضية
        var last=busy.reduce(function(m,b){return Math.max(m,b.e)},W+30);if(L-30-(last+15)>=60)cs=Math.ceil((last+15)/15)*15;
        if(cs===null)busy.forEach(function(b){if(cs===null&&b.s-cur>=60)cs=cur;cur=Math.max(cur,b.e)});
        if(cs!==null&&cs+60<=L-30)o.push(B('الكورس',cs,cs+60,1,{timer:true,study:true,studyMin:60,tasks:[tk('حصة الكورس','course')]}));else noC=true}
      o.push(B('تجهيز بكرة والنوم',L-30,L,3,{tasks:[tk('تجهيز بكرة','prep'),tk('نوم قبل '+Y.fmt(L%1440===0?1440:L).replace('12:00 ص','12 بالليل'),'sleep')]}));
      return o.sort(function(x,y){return x.s-y.s})}
    // مواعيد الوجبات: من بعد الصحيان لحد قبل النوم بساعة ونص، وبعيد عن الجيم
    var ns=MEALN[a.meals]||MEALN[4],s0=W+20,e0=Math.max(s0+60,L-90),D=Y.foodDefaults(),opts={};D.meals.forEach(function(m){opts[m.id]=m.opts});opts.m5=opts.m3;
    var meals=ns.map(function(x,i){var t=Math.round((s0+(e0-s0)*i/Math.max(1,ns.length-1))/15)*15;if(a.gym!=='none'&&t>=g-15&&t<g+90)t=Math.ceil((g+100)/15)*15;return{id:x[0],n:x[1],t:t,to:t,work:true,off:true,opts:opts[x[0]]||[]}});
    var w=n(a.w),kc=Math.max(1400,Math.round((w*33+(a.goal==='gain'?300:a.goal==='lose'?-400:0))/50)*50);
    return{work:sched('work'),off:sched('off'),meals:meals,kcal:kc,noC:noC}}
  function apply(){var a=S.a,p=plan(),st=Y.settings(),T=today(),f=Y.foodDefaults();
    st.days={};for(var d=0;d<7;d++)st.days[d]=a.work.indexOf(d)>-1?'work':'off';
    st.sched={work:p.work,off:p.off};st.exc=[];
    var goal=a.goal==='keep'?'':String(n(a.tw));
    st.me={name:String(a.name).trim(),height:n(a.h),goal:goal,start:T,end:a.goal==='keep'?Y.addDays(T,182):a.end,rate:a.rate,dir:a.goal};
    if(st.prayer){st.prayer.src=a.pray;if(a.pray==='gov')st.prayer.gov=a.gov}
    Y.store(Y.K.set,st);
    f.meals=p.meals;f.sups=[];f.kcal=p.kcal;Y.store(Y.K.food,f);
    var dash=(function(){try{return JSON.parse(localStorage.getItem(Y.K.dash)||'{}')||{}}catch(e){return{}}})();dash.w=[{d:T,v:n(a.w)}];dash.goal=goal?+goal:0;Y.store(Y.K.dash,dash);
    var all=[0,1,2,3,4,5,6],nc=a.courses.length;
    Y.store(Y.K.lib,{courses:a.courses.map(function(c,i){return{id:'c'+i+Y.uid(),name:c,platform:'',teacher:'',link:'',cat:'',path:'',color:Y.COL[(i+1)%Y.COL.length],lang:false,secs:[],total:0,hours:0,done:0,days:all.filter(function(d){return d%nc===i}),per:1,target:'',start:T,status:'active'}}),log:[]});
    Y.onb('done');put(GD,{on:true,at:T});
    if(a.pray==='gps'&&N&&N.locate)N.locate(true).then(function(r){if(!r||!r.ok)return;var s2=Y.settings();s2.prayer.lat=r.lat;s2.prayer.lng=r.lng;s2.prayer.fix=Y.clock(s2).today;Y.store(Y.K.set,s2);reload()}).catch(function(){})}
  // تنقّل لشاشة، ولصفحة جوه الإعدادات (بعد ما الإطار يتحمّل من تغيير العنوان)
  function nav(to,sub){sub=to==='prefs'&&sub?String(sub).replace(/[^a-z-]/g,''):'';var go=function(){if(sub)frame.src='settings.html#'+sub};
    if(location.hash==='#'+to)go();else{var hc=function(){window.removeEventListener('hashchange',hc);go()};if(sub)window.addEventListener('hashchange',hc);try{location.hash=to}catch(e){}}}
  function reload(){try{if(N&&N.sync)N.sync().catch(function(){})}catch(e){}try{location.hash='today'}catch(e){}frame.src='today.html'}

  function vSum(){var p=plan(),a=S.a,typ=a.work.length?'work':'off';
    return '<div class="st-hd"><h1>ده يومك<small>'+(typ==='work'?'يوم شغل':'يوم أجازة')+' · اتبنى من إجاباتك</small></h1></div><div class="st-sc">'
      +'<div class="st-card"><h2>'+(typ==='work'?'يوم شغل':'يوم أجازة')+'</h2>'+p[typ].map(function(b){return '<div class="st-blk"><span>'+Y.fmt(b.s)+' – '+Y.fmt(b.e)+'</span><b>'+esc(b.n)+'</b></div>'}).join('')+'</div>'
      +'<div class="st-card"><h2>اللي اتسجّل</h2><div class="st-row"><span>الاسم</span><b>'+esc(a.name)+'</b></div><div class="st-row"><span>الطول والوزن</span><b>'+n(a.h)+' سم · '+n(a.w)+' كيلو</b></div>'
      +'<div class="st-row"><span>الهدف</span><b>'+({gain:'أزوّد وزن',lose:'أنزّل وزن',keep:'أثبت وزني'})[a.goal]+(a.goal!=='keep'?' لـ '+n(a.tw)+' كيلو':'')+'</b></div>'
      +(a.goal!=='keep'?'<div class="st-row"><span>التاريخ المتوقع</span><b>'+Y.dmy(a.end)+'</b></div>':'')
      +'<div class="st-row"><span>الأكل</span><b>'+pl(a.meals,'وجبة واحدة','وجبتين','وجبات','وجبة')+' · حوالي '+p.kcal+' سعرة</b></div>'
      +'<div class="st-row"><span>الكورسات</span><b>'+(a.courses.length?a.courses.map(esc).join('، '):'مفيش')+'</b></div></div>'
      +(p.noC?'<div class="st-msg warn">مفيش ساعة فاضية للكورس في يومك. ضيف وقت للمذاكرة من الإعدادات › البلوكات.</div>':'')
      +'<p class="hint">كل اللي في يومك من إجاباتك. تقدر تعدّل أي بلوك أو وجبة من الإعدادات.</p></div>'
      +'<div class="st-foot"><button type="button" class="btn" data-s="back">عدّل</button><button type="button" class="btn p" data-s="start">ابدأ يومي</button></div>'}

  function dlg(){var d=S.dlg,ow=get(OW),pd=S.pend;if(!d)return '';
    if(d==='other')return '<div class="st-ov"><div class="st-dlg" role="alertdialog" aria-labelledby="st-dh"><h2 id="st-dh">ده حساب تاني</h2><p>البيانات اللي على التليفون بتاعة <b dir="ltr">'+esc(ow&&ow.email)+'</b>، وإنت اخترت <b dir="ltr">'+esc(pd&&pd.email)+'</b>.</p><div style="display:grid;gap:8px;margin-top:14px"><button type="button" class="btn p" data-s="x">ارجع واختار الحساب الصح</button><button type="button" class="btn del" data-s="fresh">ابدأ من الأول بالحساب ده</button></div></div></div>';
    if(d==='fresh')return '<div class="st-ov"><div class="st-dlg" role="alertdialog" aria-labelledby="st-dh"><h2 id="st-dh">متأكد؟ البيانات القديمة هتتمسح</h2><p>قبل المسح هعمل نسخة احتياطية في Documents/Yawmi على التليفون، وتقدر ترجّعها من الإعدادات بعدين.</p>'+(S.err?'<div class="st-msg warn" style="margin-top:10px">'+esc(S.err)+'</div>':'')+'<div class="st-two"><button type="button" class="btn" data-s="x">لأ</button><button type="button" class="btn del" data-s="dofresh"'+(S.busy?' disabled':'')+'>امسح وابدأ</button></div></div></div>';
    return ''}

  function render(){if(!S.el)return;var f=document.activeElement,fm=f&&f.dataset?f.dataset.m:null,pos=fm&&f.selectionStart!=null?f.selectionStart:null,sc=S.el.querySelector('.st-sc'),top=sc?sc.scrollTop:0;
    var h=S.v==='login'?vLogin():S.v==='sum'?vSum():vQ();S.el.innerHTML=h+dlg()+vCal();
    var sc2=S.el.querySelector('.st-sc');if(sc2)sc2.scrollTop=top;
    if(fm){var e=S.el.querySelector('[data-m="'+fm+'"]');if(e){e.focus();try{if(pos!==null)e.setSelectionRange(pos,pos)}catch(x){}}}}

  // ---- الدخول
  function signIn(){if(S.busy||!nat())return;S.err='';if(navigator.onLine===false){S.err='مفيش نت. تسجيل الدخول بجوجل محتاج نت، شغّل الواي فاي أو البيانات وجرّب تاني.';return render()}
    S.busy=true;render();N.auth.signIn().then(function(r){S.busy=false;
      if(r&&r.ok&&r.sub){var ow=get(OW);if(ow&&ow.sub&&ow.sub!==r.sub){S.pend=r;S.dlg='other';return render()}return done(r)}
      var c=r&&r.code;S.err=c==='CANCELED'?'':c==='NETWORK'?'مفيش نت أو النت ضعيف. اتأكد من النت وجرّب تاني.':c==='NO_ACCOUNT'?'مفيش حساب جوجل على التليفون. ضيف حساب من إعدادات التليفون › الحسابات وجرّب تاني.':c==='NOT_CONFIGURED'?'الدخول بجوجل مش متظبط في النسخة دي.':'ما قدرتش أدخل بحساب جوجل. جرّب تاني.'+(r&&r.error?' ('+String(r.error).slice(0,80)+')':'');render()})}
  function done(r){var ow=get(OW);if(!ow||!ow.sub)put(OW,{sub:r.sub,email:r.email||''});
    put(AK,{sub:r.sub,email:r.email||'',name:r.name||'',first:r.first||'',pic:r.pic||'',at:Date.now()});S.err='';S.dlg=null;S.pend=null;
    if(Y.onb()==='new'){if(!(S.a&&(S.a.h||S.a.w))){S.a=blank();S.step=0}if(!S.a.name)S.a.name=r.first||r.name||'';S.warn=false;S.v='q';render()}else{close();reload()}}
  function signOut(){put(AK,null);try{if(N&&N.auth)N.auth.signOut()}catch(e){}if(conf())open('login')}

  function S_click(ev){var b=ev.target.closest('[data-s]');if(!b||!S.el||!S.el.contains(b))return;var a=b.dataset.s,k=b.dataset.k,A=S.a;
    if(a==='google')return signIn();
    if(a==='restore'){S.skipQ=true;close();nav('prefs','data');return}
    if(a==='next'){S.warn=true;if(stepErr(S.step))return render();S.warn=false;if(S.step<STEPS.length-1)S.step++;else S.v='sum';var sc=S.el.querySelector('.st-sc');render();var sc2=S.el.querySelector('.st-sc');if(sc2)sc2.scrollTop=0;return}
    if(a==='back'){S.warn=false;if(S.v==='sum'){S.v='q';S.step=STEPS.length-1}else if(S.step>0)S.step--}
    else if(a==='day'){var arr=A.work,d=+b.dataset.d,i=arr.indexOf(d);if(i>-1)arr.splice(i,1);else arr.push(d)}
    else if(a==='goal'){A.goal=k;A.picked=false}else if(a==='rate'){A.rate=k;A.picked=false}else if(a==='gym')A.gym=k;else if(a==='meals')A.meals=+k;else if(a==='pray')A.pray=k;
    else if(a==='cadd'){var c=String(A.cname).trim();if(c&&A.courses.indexOf(c)<0&&A.courses.length<6)A.courses.push(c);A.cname=''}
    else if(a==='cdel')A.courses.splice(+k,1);
    else if(a==='calopen'){var e=A.end||expected(),p=e.split('-');S.cal={y:+p[0],m:+p[1]-1,sel:e}}
    else if(a==='calprev'){S.cal.m--;if(S.cal.m<0){S.cal.m=11;S.cal.y--}}else if(a==='calnext'){S.cal.m++;if(S.cal.m>11){S.cal.m=0;S.cal.y++}}
    else if(a==='calpick')S.cal.sel=k;else if(a==='calx')S.cal=null;else if(a==='calok'){A.end=S.cal.sel;A.picked=S.cal.sel!==expected();S.cal=null}else if(a==='calreset')A.picked=false;
    else if(a==='start'){apply();close();reload();return}
    else if(a==='x'){S.dlg=null;S.pend=null;S.err='';try{N.auth.signOut()}catch(x){}}
    else if(a==='fresh'){S.dlg='fresh';S.err=''}
    else if(a==='dofresh'){var pd=S.pend;if(!pd||S.busy)return;S.busy=true;render();
      (N&&N.backup?N.backup(true):Promise.resolve({ok:false})).then(function(r){S.busy=false;if(!r||!r.ok){S.err='ما قدرتش أعمل النسخة الاحتياطية، فما مسحتش حاجة. جرّب تاني.';return render()}
        Y.wipe();put(OW,{sub:pd.sub,email:pd.email||''});done(pd)},function(){S.busy=false;S.err='ما قدرتش أعمل النسخة الاحتياطية، فما مسحتش حاجة.';render()});return}
    render()}
  document.addEventListener('click',function(ev){S_click(ev)});
  document.addEventListener('input',function(ev){var t=ev.target,m=t&&t.dataset&&t.dataset.m;if(!m||!S.el||!S.el.contains(t))return;S.a[m]=t.value;
    if(m==='tw'||m==='w')S.a.picked=false;if(m==='tw'||(S.warn&&m!=='cname'))render()});
  document.addEventListener('change',function(ev){var t=ev.target,m=t&&t.dataset&&t.dataset.m;if(!m||!S.el||!S.el.contains(t))return;S.a[m]=t.value;if(m==='gov'||t.type==='time')render()});
  document.addEventListener('keydown',function(ev){var t=ev.target;if(ev.key==='Enter'&&t&&t.dataset&&t.dataset.m==='cname'&&S.el&&S.el.contains(t)){ev.preventDefault();var b=S.el.querySelector('[data-s=cadd]');if(b)b.click()}});

  // ---- رسايل من الشاشات: اطلع من الحساب، روح لصفحة، اسأل المساعد
  window.addEventListener('message',function(ev){var d=ev.data;if(!d||ev.source!==frame.contentWindow)return;
    if(d.yawmiSignOut)signOut();
    if(d.yawmiNav)nav(String(d.yawmiNav),d.sub);
    if(d.yawmiAsk!==undefined&&window.YAIUI){window.YAIUI.open();setTimeout(function(){var q=document.getElementById('ai-q');if(q&&d.yawmiAsk){q.value=d.yawmiAsk;q.dispatchEvent(new Event('input',{bubbles:true}))}},80)}});

  // زرار الرجوع: يقفل اللي مفتوح أو يرجّع خطوة، وإلا الخروج العادي
  var back0=window.yawmiBack;
  window.yawmiBack=function(){if(S.el){if(S.cal){S.cal=null;render();return 'start'}if(S.dlg){S.dlg=null;S.pend=null;render();return 'start'}
      if(S.v==='sum'){S.v='q';S.step=STEPS.length-1;render();return 'start'}if(S.v==='q'&&S.step>0){S.step--;S.warn=false;render();return 'start'}
      var L=document.getElementById('lock');if(!L){var o=document.createElement('i');o.id='lock';o.hidden=true;phone.appendChild(o);try{return back0()}finally{o.remove()}}}
    return back0?back0():null};

  // التحقق: أول ما يفتح، ولما يرجع من الخلفية، وكل دقيقة
  check();
  if(nat())N.auth.config().then(function(r){var on=!!(r&&r.ok&&r.configured);try{localStorage.setItem(CF,on?'1':'0')}catch(e){}check()}).catch(function(){});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
  setInterval(check,60000);
  // بعد «امسح كل البيانات» من الإعدادات: أسئلة البداية من تاني
  window.addEventListener('message',function(ev){if(ev.data&&ev.data.yawmiChanged==='all'){S.skipQ=false;setTimeout(check,50)}});
  window.YStart={check:check,need:need,valid:valid,signOut:signOut,state:S,plan:plan};
})();
