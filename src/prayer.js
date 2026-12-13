// أوقات الصلاة من غير إنترنت: طريقة الهيئة المصرية العامة للمساحة (الفجر 19.5°، العشاء 17.5°)، والعصر شافعي (ظل المثل)، والظهر بعد الزوال بدقيقة
// الحساب بالتوقيت العالمي، والتحويل للتوقيت المحلي من التليفون نفسه (فبيتظبط مع التوقيت الصيفي لوحده)
(function(G){
  var RAD=Math.PI/180,DEG=180/Math.PI;
  function sin(d){return Math.sin(d*RAD)}function cos(d){return Math.cos(d*RAD)}function tan(d){return Math.tan(d*RAD)}
  function asin(x){return Math.asin(x)*DEG}function acos(x){return Math.acos(x)*DEG}function atan2(y,x){return Math.atan2(y,x)*DEG}function acot(x){return Math.atan(1/x)*DEG}
  function fix(a,b){a=a-b*Math.floor(a/b);return a<0?a+b:a}
  function julian(y,m,d){if(m<=2){y-=1;m+=12}var A=Math.floor(y/100),B=2-A+Math.floor(A/4);return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5}
  function sunPos(jd){var D=jd-2451545,g=fix(357.529+.98560028*D,360),q=fix(280.459+.98564736*D,360),L=fix(q+1.915*sin(g)+.020*sin(2*g),360),e=23.439-.00000036*D,
    RA=atan2(cos(e)*sin(L),cos(L))/15;return{decl:asin(sin(e)*sin(L)),eqt:q/15-fix(RA,24)}}
  var M={n:'الهيئة المصرية العامة للمساحة',fajr:19.5,isha:17.5,asr:1,adj:{dhuhr:1}};
  // بيرجّع مواعيد اليوم بالساعات العالمية (UTC) لتاريخ k (YYYY-MM-DD)
  function utcHours(k,lat,lng){var p=k.split('-'),y=+p[0],m=+p[1],d=+p[2],jd=julian(y,m,d)-lng/(15*24);
    function mid(t){return fix(12-sunPos(jd+t).eqt,24)}
    function ang(a,t,ccw){var dc=sunPos(jd+t).decl,n=mid(t),T=acos((-sin(a)-sin(dc)*sin(lat))/(cos(dc)*cos(lat)))/15;return n+(ccw?-T:T)}
    function asr(f,t){var dc=sunPos(jd+t).decl;return ang(-acot(f+tan(Math.abs(lat-dc))),t)}
    var t={fajr:5,sunrise:6,dhuhr:12,asr:13,maghrib:18,isha:18},i;
    for(i=0;i<2;i++){var g={};for(var x in t)g[x]=t[x]/24;
      t={fajr:ang(M.fajr,g.fajr,true),sunrise:ang(.833,g.sunrise,true),dhuhr:mid(g.dhuhr),asr:asr(M.asr,g.asr),maghrib:ang(.833,g.maghrib),isha:ang(M.isha,g.isha)}}
    for(var z in t)t[z]=t[z]-lng/15;return t}
  var ORD=['fajr','sunrise','dhuhr','asr','maghrib','isha'],NAMES={fajr:'الفجر',sunrise:'الشروق',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
  // المواعيد كتواريخ ودقايق محلية (من نص ليل اليوم ده). الدقيقة بتتقرّب لأقرب دقيقة زي النتيجة الرسمية
  function times(k,lat,lng){var h=utcHours(k,lat,lng),p=k.split('-'),base=Date.UTC(+p[0],+p[1]-1,+p[2]),d0=Date.UTC(+p[0],+p[1]-1,+p[2])/864e5,out={};
    // الدقيقة من ساعة الحيطة (مش من نص الليل بالملي ثانية) عشان يوم بداية التوقيت الصيفي اللي نص ليله مش موجود
    ORD.forEach(function(x){var ms=base+h[x]*36e5+((M.adj[x]||0)*60000),r=Math.round(ms/60000)*60000,t=new Date(r),dd=Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/864e5-d0;
      out[x]={at:r,min:dd*1440+t.getHours()*60+t.getMinutes(),n:NAMES[x]}});return out}
  // عواصم المحافظات: الاختيار اليدوي لو الموقع مش متاح
  var GOV=[['cairo','القاهرة',30.0444,31.2357],['giza','الجيزة',30.0131,31.2089],['alex','الإسكندرية',31.2001,29.9187],['qalyubia','القليوبية (بنها)',30.4660,31.1858],
    ['portsaid','بورسعيد',31.2653,32.3019],['suez','السويس',29.9668,32.5498],['ismailia','الإسماعيلية',30.5965,32.2715],['damietta','دمياط',31.4165,31.8133],
    ['dakahlia','الدقهلية (المنصورة)',31.0409,31.3785],['sharqia','الشرقية (الزقازيق)',30.5877,31.5020],['gharbia','الغربية (طنطا)',30.7865,31.0004],['monufia','المنوفية (شبين الكوم)',30.5527,31.0094],
    ['kafr','كفر الشيخ',31.1107,30.9388],['beheira','البحيرة (دمنهور)',31.0341,30.4682],['faiyum','الفيوم',29.3084,30.8428],['benisuef','بني سويف',29.0661,31.0994],
    ['minya','المنيا',28.1099,30.7503],['asyut','أسيوط',27.1809,31.1837],['sohag','سوهاج',26.5591,31.6957],['qena','قنا',26.1551,32.7160],['luxor','الأقصر',25.6872,32.6396],
    ['aswan','أسوان',24.0889,32.8998],['redsea','البحر الأحمر (الغردقة)',27.2579,33.8116],['newvalley','الوادي الجديد (الخارجة)',25.4390,30.5586],['matrouh','مطروح',31.3543,27.2373],
    ['nsinai','شمال سيناء (العريش)',31.1316,33.7984],['ssinai','جنوب سيناء (الطور)',28.2410,33.6222]];
  G.YPray={times:times,utcHours:utcHours,ORD:ORD,NAMES:NAMES,GOV:GOV,METHOD:M};
})(typeof window!=='undefined'?window:this);
