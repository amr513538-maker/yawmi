  // هدف البروتين: من 1.6 لـ 2.2 جم لكل كيلو من آخر وزن (Morton وزملاؤه 2018)
  function pbar(v){var ea=v.T.ea.p,pl=v.T.pl.p,top=Math.max(PMAX*1.15,pl,ea),w=function(x){return Math.min(100,Math.round(x/top*1000)/10)},
      st2=pl<PMIN?['lo','أقل من الحد الأدنى بـ'+(PMIN-pl)+' جم']:pl>PMAX?['hi','فوق الحد الأعلى بـ'+(pl-PMAX)+' جم']:['ok','في المدى'];
    return '<div><div class="kv"><span>البروتين</span><b>'+ea+' جم · الهدف من '+PMIN+' لـ'+PMAX+'</b></div>'
      +'<div class="bar2 pz" role="img" aria-label="البروتين: أكلت '+ea+' جم، والخطة '+pl+' جم، والهدف من '+PMIN+' لـ'+PMAX+' جم"><i style="width:'+w(pl)+'%"></i><b style="width:'+w(ea)+'%"></b><span class="zone" style="inset-inline-start:'+w(PMIN)+'%;width:'+(w(PMAX)-w(PMIN))+'%"></span></div>'
      +'<div class="tk" aria-hidden="true"><span style="inset-inline-start:'+w(PMIN)+'%">'+PMIN+'</span><span style="inset-inline-start:'+w(PMAX)+'%">'+PMAX+'</span></div>'
      +'<p class="hint">خطة اليوم كلها: '+pl+' جم · <span class="pst '+st2[0]+'">'+st2[1]+'</span></p></div>'}
  function pwhy(){var f=function(x){return (Math.round(x*10)/10).toString()};
    return '<details class="pwhy"><summary>ليه الهدف ده؟</summary><ul>'
      +'<li><b>الحد الأدنى '+PMIN+' جم</b> (1.6 جم لكل كيلو): أقل كمية بتدّي أغلب الناس أقصى فايدة من التمرين في بناء العضل.</li>'
      +'<li><b>الحد الأعلى '+PMAX+' جم</b> (2.2 جم لكل كيلو): فوقه مظهرش أي فايدة زيادة، فالزيادة فلوس من غير لازمة.</li>'
      +'<li><b>كل وجبة '+PMEAL+' جم أو أكتر</b> (0.4 جم لكل كيلو)، عشان البروتين يتوزع على اليوم.</li>'
      +'<li>الأرقام محسوبة من آخر وزن سجلته ('+f(W)+' كجم)، وبتتغير لوحدها لما تسجل وزن جديد.</li>'
      +'</ul><p class="hint">المصادر: الحد اليومي من <bdi>Morton et al. 2018</bdi> (تحليل 49 دراسة)، وتوزيع الوجبات من <bdi>Schoenfeld &amp; Aragon 2018</bdi>.</p></details>'}
