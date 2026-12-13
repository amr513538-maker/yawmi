  // ---- التمرين في المتابعة: قياس الأسبوع، الحجم الفعلي، والنوم والتمرين
  var TT={};
  function gwOf(d){var g=YW.day(d).gw;return g&&g.sets?g:null}
  function planOf(g){var s=YW.trainSys(g.sys);if(!s)return null;var di=s.week[g.pos];return s.days[di]||null}
  function testHist(id){var out=[];DAYS.forEach(function(o){var g=gwOf(o.d);if(g&&g.test&&g.test[id]&&g.test[id].w>0)out.push({d:o.d,w:+g.test[id].w,r:+g.test[id].r,m:YW.e1rm(+g.test[id].w,+g.test[id].r)})});return out}
  function liftChart(id,pts){var W=320,H=150,L=8,R=46,Tp=14,B=24,lo=Math.min.apply(null,pts.map(function(p){return p.m})),hi=Math.max.apply(null,pts.map(function(p){return p.m}));
    var pad=Math.max(2.5,(hi-lo)*.25);lo=Math.floor((lo-pad)/5)*5;hi=Math.ceil((hi+pad)/5)*5;
    var t0=YW.toDate(pts[0].d).getTime(),t1=YW.toDate(pts[pts.length-1].d).getTime(),x=function(d){return pts.length<2?L+(W-L-R)/2:L+(W-L-R)*(YW.toDate(d).getTime()-t0)/(t1-t0)},y=function(v){return Tp+(H-Tp-B)*(1-(v-lo)/(hi-lo))};
    var g='',k;for(k=0;k<3;k++){var v=lo+(hi-lo)*k/2;g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="var(--line)" stroke-width="1"/><text x="'+(W-R+6)+'" y="'+(y(v)+4)+'" font-size="11" fill="var(--muted)" text-anchor="start" direction="ltr">'+Math.round(v)+'</text>'}
    var path=pts.map(function(p,i){return (i?'L':'M')+x(p.d).toFixed(1)+' '+y(p.m).toFixed(1)}).join(' '),last=pts[pts.length-1],sel=TT[id];
    var dots=pts.map(function(p,i){var on=sel===i;return '<circle cx="'+x(p.d)+'" cy="'+y(p.m)+'" r="'+(on?6:4.5)+'" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>'}).join('');
    var hits=pts.map(function(p,i){return '<circle cx="'+x(p.d)+'" cy="'+y(p.m)+'" r="16" fill="transparent" data-act="ltip" data-k="'+id+'" data-d="'+i+'" style="cursor:pointer"><title>'+nice(p.d)+': '+num(p.w)+' كجم × '+p.r+'</title></circle>'}).join('');
    var xl='<text x="'+x(pts[0].d)+'" y="'+(H-6)+'" font-size="11" fill="var(--muted)" text-anchor="middle">'+nice(pts[0].d).slice(0,5)+'</text>'+(pts.length>1?'<text x="'+x(last.d)+'" y="'+(H-6)+'" font-size="11" fill="var(--muted)" text-anchor="middle">'+nice(last.d).slice(0,5)+'</text>':'');
    var lab='<text x="'+x(last.d)+'" y="'+(y(last.m)-10)+'" font-size="12" font-weight="700" fill="var(--ink)" text-anchor="middle">'+num(last.m)+'</text>';
    return '<svg class="lc" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(YW.EXDB[id].n)+': أقصى وزن متوقع من '+num(pts[0].m)+' لـ '+num(last.m)+' كجم">'+g+'<path d="'+path+'" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'+dots+lab+xl+hits+'</svg>'}
  function liftCard(id){var x=YW.EXDB[id],h=testHist(id),n=h.length,h2='<div class="lift"><div class="row"><b>'+esc(x.n)+'</b><span class="hint">'+YW.plural(n,'قياس واحد','قياسين','قياسات','قياس')+'</span></div>';
    if(!n)return h2+'<p class="hint">لسه ما سجلتش قياس. بيتسجل من بلوك الجيم في شاشة اليوم، مرة في الأسبوع.</p></div>';
    var last=h[n-1],first=h[0],dm=last.m-first.m,wk=Math.max(1,Math.round(diff(last.d,first.d)/7)),st3=n>=3&&h.slice(-3).every(function(p,i,a){return !i||p.m<=a[0].m+.01});
    h2+=liftChart(id,h);
    var sel=TT[id];h2+=sel!==undefined&&h[sel]?'<p class="tip">'+nice(h[sel].d)+' · '+num(h[sel].w)+' كجم × '+h[sel].r+' عدة · أقصى متوقع '+num(h[sel].m)+' كجم</p>':'<p class="hint">دوس على أي نقطة تشوف القياس بتاعها. الرقم: أقصى وزن متوقع لعدة واحدة (كجم).</p>';
    h2+='<div class="tiles"><div class="tile"><small>'+(n===1?'أول قياس':'آخر قياس')+'</small><b>'+num(last.w)+' × '+last.r+'</b><span class="dl eq">'+nice(last.d)+'</span></div>'+(n===1?'<div class="tile"><small>التغيير</small><b>—</b><span class="dl eq">بيبان من القياس الجاي</span></div>':'<div class="tile"><small>التغيير من أول قياس</small><b>'+(dm>=0?'+':'')+num(dm)+' كجم</b><span class="dl '+(dm>0?'up':(dm<0?'dn':'eq'))+'">في '+wk+(wk===1?' أسبوع':(wk===2?' أسبوعين':(wk<=10?' أسابيع':' أسبوع')))+'</span></div>')+'</div>';
    if(st3)h2+='<div class="msg warn">ثابت آخر 3 قياسات. جرّب تنام 7 ساعات على الأقل وتكمّل البروتين، ولو فضل ثابت خد أسبوع تخفيف.</div>';
    h2+='<details class="tbl"><summary>الأرقام كجدول</summary><table><thead><tr><th>اليوم</th><th>الوزن × العدات</th><th>أقصى متوقع</th></tr></thead><tbody>'+h.slice().reverse().map(function(p){return '<tr><td>'+nice(p.d)+'</td><td>'+num(p.w)+' × '+p.r+'</td><td>'+num(p.m)+'</td></tr>'}).join('')+'</tbody></table></details>';
    return h2+'</div>'}
  function volDone(P){var v={},pl={};YW.MUO.forEach(function(m){v[m]=0;pl[m]=0});P.forEach(function(o){var g=gwOf(o.d);if(!g)return;var dd=planOf(g);if(!dd)return;dd.ex.forEach(function(e){var x=YW.EXDB[e.id];if(!x)return;pl[x.m]+=e.s;v[x.m]+=(g.sets[e.id]||[]).slice(0,e.s).filter(Boolean).length})});return{v:v,pl:pl}}
  function sleepGym(P){var a=[],b=[];P.forEach(function(o){var g=gwOf(o.d);if(!g)return;var dd=planOf(g);if(!dd)return;var pl=0,dn=0;dd.ex.forEach(function(e){pl+=e.s;dn+=(g.sets[e.id]||[]).slice(0,e.s).filter(Boolean).length});if(!pl)return;
      var r=YW.record(addDays(o.d,-1));if(r.hrs===null||r.hrs===undefined)return;(r.hrs>=SLP?a:b).push(dn/pl)});return{a:a,b:b}}
  function gymTrain(c){var T0=YW.settings().train,h='';
    h+='<h3 class="sub">قياس الأسبوع</h3>'+T0.test.map(liftCard).join('');
    var wks=Math.max(1,c.P.length/7),V=volDone(c.P),any=YW.MUO.some(function(m){return V.pl[m]});
    h+='<h3 class="sub">مجموعات الأسبوع لكل عضلة</h3>';
    if(!any)h+='<p class="hint">مفيش تمارين متسجلة في الفترة دي.</p>';
    else{h+='<p class="hint">'+(c.P.length>7?'متوسط الأسبوع في الفترة. ':'')+'الخط الرفيع: 10 مجموعات (المستهدف). الرقم الصغير: المخطط في نظامك.</p><div class="vol">'+YW.MUO.map(function(m){var d=V.v[m]/wks,p=V.pl[m]/wks,lo=Math.round(d)<10;return '<div class="'+(lo?'lo':'')+'"><span>'+YW.MUS[m]+'</span><span class="bar"><i style="width:'+Math.min(100,d/24*100)+'%"></i><em style="inset-inline-start:'+(10/24*100)+'%"></em></span><b>'+Math.round(d)+'</b><small>من '+Math.round(p)+'</small></div>'}).join('')+'</div>';
      var low=YW.MUO.filter(function(m){return Math.round(V.v[m]/wks)<10});if(low.length)h+='<p class="hint warn">أقل من 10 مجموعات في الأسبوع: '+low.map(function(m){return YW.MUS[m]}).join('، ')+'.</p>'}
    var S2=sleepGym(c.P),pc=function(l){return Math.round(100*l.reduce(function(s,x){return s+x},0)/l.length)};
    h+='<h3 class="sub">النوم والتمرين</h3>';
    if(S2.a.length<3||S2.b.length<3)h+='<p class="hint">محتاج 3 تمارين على الأقل بعد نوم '+slTxt(SLP)+' أو أكتر، و3 بعد نوم أقل، عشان أقارن. عندك '+S2.a.length+' و'+S2.b.length+'.</p>';
    else{var pa=pc(S2.a),pb=pc(S2.b);h+='<div class="tiles"><div class="tile"><small>بعد نوم '+slTxt(SLP)+' أو أكتر</small><b>'+pa+'%</b><span class="dl eq">من المجموعات في '+S2.a.length+' تمرين</span></div><div class="tile"><small>بعد نوم أقل</small><b>'+pb+'%</b><span class="dl eq">من المجموعات في '+S2.b.length+' تمرين</span></div></div>'
      +(pa-pb>=10?'<div class="msg warn">لما بتنام أقل من '+slTxt(SLP)+' بتكمّل '+(pa-pb)+'% أقل من مجموعاتك.</div>':'<p class="hint">مفيش فرق واضح في الفترة دي.</p>')+'<p class="hint">ده نمط في بياناتك، مش إثبات إن النوم هو السبب.</p>'}
    return h}
  // ---- سجل التمارين: كل يوم برقمه، علامة واضحة، ومدة التمرين مكتوبة. دوسة على اليوم بتطلع تفاصيله
  var GSEL=null;
  function gymLog(P){var by={};P.forEach(function(o){by[o.d]=o});if(!P.length)return '';
    var first=P[0].d,sat=addDays(first,-((dow(first)+1)%7)),h='<div class="glg"><span><i class="gk ok">✓</i>اتمرنت</span><span><i class="gk no">×</i>فوّت</span><span><i class="gk rs"></i>راحة</span></div><div class="grid7 glog">'+ORD.map(function(d){return '<span class="hd">'+DN[d]+'</span>'}).join('');
    for(var k=sat;k<=T;k=addDays(k,1)){var o=by[k],dn=+k.slice(8,10)+(+k.slice(8,10)===1||k===sat?'/'+(+k.slice(5,7)):''),sel=GSEL===k?' sel':'';
      if(k===T){h+='<span class="gc td"><b>'+dn+'</b><small>النهارده</small></span>';continue}
      if(!o){h+='<span class="gc empty"></span>';continue}
      var cls=o.off?'rs':(o.gym?'ok':'no'),sm=o.off?'راحة':(o.gym?(o.gmin?hm(o.gmin):'✓'):'×');
      h+='<button type="button" class="gc '+cls+sel+'" data-act="gday" data-d="'+k+'" aria-label="'+WD[dow(k)]+' '+nice(k)+': '+(o.off?'راحة':(o.gym?'اتمرنت'+(o.gmin?' '+hm(o.gmin)+' ساعة':''):'فوّت'))+'"><b>'+dn+'</b><small>'+sm+'</small></button>'}
    h+='</div>';
    var s=GSEL&&by[GSEL];if(s){var g=gwOf(GSEL),dd=g&&planOf(g),pl=0,dn2=0;if(dd)dd.ex.forEach(function(e){pl+=e.s;dn2+=(g.sets[e.id]||[]).slice(0,e.s).filter(Boolean).length});
      h+='<p class="tip">'+WD[dow(GSEL)]+' '+nice(GSEL)+' · '+(s.off?'يوم راحة':(s.gym?'اتمرنت'+(dd?' '+esc(dd.n):'')+(s.gmin?' · '+hm(s.gmin)+' ساعة':'')+(pl?' · '+dn2+' من '+pl+' مجموعة':''):'فوّت التمرين'))+'</p>'}
    else h+='<p class="hint">الرقم في كل مربع هو اليوم في الشهر، وتحته مدة التمرين. دوس على أي يوم تشوف تفاصيله.</p>';
    return h}
