// زرار الرجوع جوه الشاشة: بيقفل أقرب حاجة مفتوحة، وبيرجّع true لو عمل حاجة.
// backStep() بترجّع {run, form أو dirty, ask}: لو الفورم اتكتب فيه بيسأل «تسيب اللي كتبته؟» قبل run.
// الترتيب: نافذة مفتوحة، ثم backStep() بتاعة الشاشة (فورم أو حاجة متفتحة أو تبويب أو يوم تاني)، ثم زرار «رجوع» اللي فوق.
(function(){
  function changed(e){if(e.disabled||/^(hidden|search|submit|button|reset)$/.test(e.type))return false;
    if(e.type==='checkbox'||e.type==='radio')return e.checked!==e.defaultChecked;
    if(e.tagName==='SELECT'){var d=0;[].forEach.call(e.options,function(o,i){if(o.defaultSelected)d=i});return e.options.length>0&&e.selectedIndex!==d}
    return e.value!==e.defaultValue}
  function dirty(root){return !!root&&[].some.call(root.querySelectorAll('input,textarea,select'),changed)}
  function ask(run,text){Y.confirm('تسيب اللي كتبته؟',text||'اللي كتبته مش هيتحفظ.',run,'سيبه','كمّل')}
  window.yawmiBack=function(){
    if(window.YZoom&&YZoom.isOpen()){YZoom.close();return 'zoom'}
    var no=document.getElementById('dlg-no');if(no){no.click();return 'dialog'}
    var st=typeof window.backStep==='function'?window.backStep():null;
    if(st){if(st.dirty||(st.form&&dirty(st.form)))ask(st.run,st.ask);else st.run();return st.why||'step'}
    var hb=document.querySelector('#head .back');
    if(hb){var f=[].filter.call(document.querySelectorAll('#view form'),function(x){return x.querySelector('[type=submit]')&&dirty(x)})[0];
      if(f&&hb.dataset.act!=='wcancel')ask(function(){hb.click()});else hb.click();return 'page'}
    return false};
  window.YBack={dirty:dirty};
})();
