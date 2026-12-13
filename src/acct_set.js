  // ---- الإعدادات › الحساب: حساب جوجل والخروج منه (src/start.js بيعرض شاشة الدخول)
  function acctGet(){try{var v=JSON.parse(localStorage.getItem('yawmi-auth')||'null');return v&&v.sub?v:null}catch(e){return null}}
  function pAcct(){head('الحساب');var a=acctGet(),N=natN(),on=false;try{on=localStorage.getItem('yawmi-authcfg')==='1'}catch(e){}
    if(!a)return '<section class="card"><h2>حساب جوجل</h2><p class="hint" style="margin:0">'+(N&&on?'إنت مش داخل بحساب دلوقتي.':'الدخول بحساب جوجل لسه مش متفعّل على النسخة دي من التطبيق.')+'</p></section>';
    var nm=String(a.name||a.email||'').trim(),ini=nm?nm.charAt(0):'؟';
    return '<section class="card"><div style="display:flex;gap:12px;align-items:center"><span style="width:48px;height:48px;border-radius:50%;background:var(--accent);color:var(--on);display:grid;place-items:center;font-weight:800;font-size:20px;flex:none" aria-hidden="true">'+esc(ini)+'</span>'
      +'<span><b style="display:block">'+esc(a.name||'')+'</b><small dir="ltr" style="color:var(--muted)">'+esc(a.email||'')+'</small></span></div></section>'
      +'<section class="card"><button type="button" class="btn del" data-act="acctout" style="width:100%">اطلع من الحساب</button><p class="hint">لو طلعت، بياناتك بتفضل على التليفون ومش هتظهر غير لما تدخل تاني بنفس الحساب.</p></section>'}
  $('view').addEventListener('click',function(ev){var b=ev.target.closest('[data-act=acctout]');if(!b)return;var a=acctGet();
    confirmDel('تطلع من الحساب؟','بياناتك هتفضل على التليفون، ومش هتظهر غير لما تدخل تاني بنفس الحساب'+(a&&a.email?' ('+a.email+')':'')+'.',function(){try{window.parent.postMessage({yawmiSignOut:1},'*')}catch(e){}},'اطلع')});
  // روابط من شاشات تانية: #acct، و#blocks-work أو #blocks-off (من «يومك فاضي»)
  if(location.hash==='#acct')setTimeout(function(){go('acct')},0);
  if(location.hash==='#data')setTimeout(function(){go('data')},0);
  (function(){var m=/^#blocks(?:-(work|off))?$/.exec(location.hash);if(!m)return;setTimeout(function(){if(m[1])ui.sk=m[1];go('blocks')},0)})();
