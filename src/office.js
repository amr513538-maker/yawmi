// ملفات أوفيس (docx/xlsx/pptx) لنص على التليفون نفسه قبل ما تتبعت للمساعد: فك الـzip بـDecompressionStream، وقراية الـXML
(function(G){
  function u16(b,o){return b[o]|b[o+1]<<8}function u32(b,o){return (b[o]|b[o+1]<<8|b[o+2]<<16|b[o+3]<<24)>>>0}
  // بيرجّع {اسم: Promise<Uint8Array>} للملفات اللي الفلتر قبلها
  function unzip(buf,want){var b=new Uint8Array(buf),e=-1,i;for(i=b.length-22;i>=Math.max(0,b.length-66000);i--)if(u32(b,i)===0x06054b50){e=i;break}
    if(e<0)throw new Error('zip');var n=u16(b,e+10),p=u32(b,e+16),out={},dec=new TextDecoder();
    for(i=0;i<n&&u32(b,p)===0x02014b50;i++){var meth=u16(b,p+10),csz=u32(b,p+20),nl=u16(b,p+28),xl=u16(b,p+30),cl=u16(b,p+32),lo=u32(b,p+42),name=dec.decode(b.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
      if(!want(name))continue;var ds=lo+30+u16(b,lo+26)+u16(b,lo+28),data=b.subarray(ds,ds+csz);
      out[name]=meth===0?Promise.resolve(data):meth===8?inflate(data):Promise.reject(new Error('method'))}return out}
  function inflate(data){var s=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new Response(s).arrayBuffer().then(function(x){return new Uint8Array(x)})}
  function xml(u){return new TextDecoder().decode(u)}
  function ent(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#x([0-9a-f]+);/gi,function(_,n){return String.fromCodePoint(parseInt(n,16))}).replace(/&#(\d+);/g,function(_,n){return String.fromCodePoint(+n)}).replace(/&amp;/g,'&')}
  function texts(x,tag){var re=new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>','g'),m,o=[];while((m=re.exec(x)))o.push(ent(m[1]));return o}
  function num(n){var m=/(\d+)\.xml$/.exec(n);return m?+m[1]:0}
  function all(map){var ks=Object.keys(map);return Promise.all(ks.map(function(k){return map[k]})).then(function(v){var o={};ks.forEach(function(k,i){o[k]=xml(v[i])});return o})}
  function docx(buf){return all(unzip(buf,function(n){return n==='word/document.xml'})).then(function(o){var x=(o['word/document.xml']||'').replace(/<w:tab\/>/g,'<w:t>\t</w:t>').replace(/<w:(?:br|cr)(?:\s[^>]*)?\/>/g,'<w:t>\n</w:t>');
    return x.split(/<\/w:p>/).map(function(p){return texts(p,'w:t').join('')}).filter(function(t){return t.trim()}).join('\n')})}
  function pptx(buf){return all(unzip(buf,function(n){return /^ppt\/slides\/slide\d+\.xml$/.test(n)})).then(function(o){
    return Object.keys(o).sort(function(a,b){return num(a)-num(b)}).map(function(k,i){return 'شريحة '+(i+1)+':\n'+o[k].replace(/<a:br(?:\s[^>]*)?\/>/g,'<a:t>\n</a:t>').split(/<\/a:p>/).map(function(p){return texts(p,'a:t').join('')}).filter(function(t){return t.trim()}).join('\n')}).join('\n\n')})}
  function xlsx(buf){return all(unzip(buf,function(n){return n==='xl/sharedStrings.xml'||/^xl\/worksheets\/sheet\d+\.xml$/.test(n)})).then(function(o){
    var ss=(o['xl/sharedStrings.xml']||'').split(/<\/si>/).map(function(s){return texts(s,'t').join('')});
    return Object.keys(o).filter(function(k){return k.indexOf('worksheets')>-1}).sort(function(a,b){return num(a)-num(b)}).map(function(k,i){
      var rows=o[k].split(/<\/row>/).map(function(r){var re=/<c(?:\s([^>]*?))?(?:\/>|>([\s\S]*?)<\/c>)/g,m,cells=[];while((m=re.exec(r))){var at=m[1]||'',body=m[2]||'',t=/\bt="(\w+)"/.exec(at),v=texts(body,'v')[0];
        cells.push(t&&t[1]==='s'?(ss[+v]||''):t&&t[1]==='inlineStr'?texts(body,'t').join(''):(v||''))}return cells.join(' | ')}).filter(function(r){return r.replace(/[\s|]/g,'')});
      return 'ورقة '+(i+1)+':\n'+rows.join('\n')}).join('\n\n')})}
  G.YOffice={text:function(buf,ext){try{return ext==='docx'?docx(buf):ext==='pptx'?pptx(buf):xlsx(buf)}catch(e){return Promise.reject(e)}},unzip:unzip};
})(window);
