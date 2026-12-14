#!/usr/bin/env node
// فحص إن كود التطبيق ES5: بيشتغل على أي WebView في أندرويد، حتى القديم.
// بيقرا ملفات www/*.js والسكريبت اللي جوه صفحات www/*.html بـ acorn على ES5 بالظبط
// (ما عدا native.js: ده متبني بـ esbuild لـ es2019 عن قصد). node tools/check_es5.js  → بيرجع 1 لو فيه حاجة مش ES5
'use strict';
var fs=require('fs'),path=require('path'),acorn=require('acorn');
var WWW=path.join(__dirname,'..','www'),SKIP={'native.js':1},bad=[],n=0;
function check(name,code,line0){n++;
  try{acorn.parse(code,{ecmaVersion:5,sourceType:'script'})}
  catch(e){var ln=e.loc?e.loc.line+line0:'?',src=code.split('\n')[(e.loc?e.loc.line:1)-1]||'',col=e.loc?e.loc.column:0;
    bad.push(name+' سطر '+ln+': '+e.message+'\n   … '+src.slice(Math.max(0,col-60),col+60))}}
fs.readdirSync(WWW).sort().forEach(function(f){var p=path.join(WWW,f);
  if(/\.js$/.test(f)&&!SKIP[f])check(f,fs.readFileSync(p,'utf8'),0);
  if(/\.html$/.test(f)){var html=fs.readFileSync(p,'utf8'),re=/<script>([\s\S]*?)<\/script>/g,m,i=0;
    while((m=re.exec(html))){i++;check(f+' (سكريبت '+i+')',m[1],html.slice(0,m.index).split('\n').length-1)}}});
bad.forEach(function(b){console.log('مش ES5: '+b)});
console.log('ES5: '+(n-bad.length)+' من '+n+' سليم');
process.exit(bad.length?1:0);
