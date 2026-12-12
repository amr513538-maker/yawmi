// صورة التمرين بالحجم الكامل: دوسة على أي صورة عليها data-zoom
(function(){var box=null,cur=null,last=null,esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  function draw(){var x=Y.EXDB[cur.id],n=esc(x.n);box.innerHTML='<div class="zm-in" role="dialog" aria-modal="true" aria-label="'+n+'"><div class="zm-top"><b>'+n+'</b><button type="button" class="zm-x" data-zx="1" aria-label="اقفل الصورة">×</button></div>'
    +'<img src="'+Y.exImg(cur.id,cur.i)+'" alt="'+n+': '+(cur.i?'النهاية':'البداية')+'"><div class="zm-tabs">'+[0,1].map(function(i){return '<button type="button" data-zi="'+i+'" aria-pressed="'+(cur.i===i)+'">'+(i?'2. النهاية':'1. البداية')+'</button>'}).join('')+'</div><p class="zm-h">اسحب يمين أو شمال، أو دوس برّه الصورة عشان تقفل.</p></div>'}
  function open(id,i){if(!Y.EXDB[id])return;last=document.activeElement;cur={id:id,i:i?1:0};box=document.createElement('div');box.className='zm';document.body.appendChild(box);draw();box.querySelector('.zm-x').focus()}
  function close(){if(!box)return;box.remove();box=null;if(last&&document.contains(last)&&last.focus)last.focus()}
  document.addEventListener('click',function(ev){var t=ev.target;
    if(box){ev.preventDefault();ev.stopPropagation();if(t.closest('[data-zx]')||t===box){close();return}var b=t.closest('[data-zi]');if(b){cur.i=+b.dataset.zi;draw()}return}
    var z=t.closest('[data-zoom]');if(z){ev.preventDefault();ev.stopPropagation();open(z.dataset.zoom,+(z.dataset.zi||0))}},true);
  document.addEventListener('keydown',function(ev){if(!box)return;if(ev.key==='Escape'){ev.preventDefault();close()}else if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){cur.i=1-cur.i;draw()}},true);
  var sx=null;document.addEventListener('touchstart',function(ev){if(box)sx=ev.touches[0].clientX},{passive:true});
  document.addEventListener('touchend',function(ev){if(!box||sx===null)return;var dx=ev.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>50){cur.i=1-cur.i;draw()}});
  window.YZoom={open:open,close:close,isOpen:function(){return !!box}};
})();
