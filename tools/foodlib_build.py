#!/usr/bin/env python3
"""بيبني src/foodlib.js من tools/foodlib_spec.py وقاعدة USDA SR Legacy.
الاستخدام: python3 tools/foodlib_build.py <مجلد FoodData_Central_sr_legacy_food_csv_2018-04>
التحميل: https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip"""
import csv,json,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from foodlib_spec import CATS,U,R
D=sys.argv[1].rstrip('/')+'/'
N={'1003':'p','1008':'k','1005':'c','1004':'f'};V={}
for r in csv.DictReader(open(D+'food_nutrient.csv',encoding='utf-8')):
    if r['nutrient_id'] in N: V.setdefault(int(r['fdc_id']),{})[N[r['nutrient_id']]]=float(r['amount'])
def full(i):
    v=V.get(i,{});assert all(k in v for k in 'pkcf'),('ناقص قيم',i,v);return v
val={};out=[];keys=set()
for key,n,cat,al,fdc,units,t in U:
    assert key not in keys,key;keys.add(key);v=full(fdc);val[key]=v;out.append([key,n,cat,al,v,units,t,fdc])
for key,n,cat,al,ing,units,t in R:
    assert key not in keys,key;keys.add(key);tot={'p':0,'k':0,'c':0,'f':0};g=0
    for x,q in ing:
        v=val[x] if isinstance(x,str) else full(x)
        for k in tot: tot[k]+=v[k]*q/100
        g+=q
    v={k:tot[k]*100/g for k in tot};val[key]=v;out.append([key,n,cat,al,v,units,t,'r'])
cats=[c[0] for c in CATS]
rows=[]
for key,n,cat,al,v,units,t,src in out:
    assert cat in cats,(key,cat);assert t in (1,2,3),key
    us=[[a,int(b)] for a,b in (u.split(':') for u in units.split('|'))];assert all(b>0 for a,b in us),key
    rows.append([key,n,cat,al]+[round(v[k],1) for k in 'pkcf']+[us,t,src])
js='// اتولد من tools/foodlib_build.py. ما تعدّلوش بإيدك.\n// القيم لكل 100 جم: [مفتاح، اسم، قسم، أسماء تانية، بروتين، سعرات، كربوهيدرات، دهون، [[مقدار، جرام]]، السعر، المصدر (رقم USDA أو r = محسوب من وصفة)]\nwindow.YLIB={cats:'+json.dumps(CATS,ensure_ascii=False)+',items:[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]};\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','foodlib.js'),'w',encoding='utf-8').write(js)
print(len(rows),'أكلة', {c:sum(1 for r in rows if r[2]==c) for c in cats}, 'وصفات:',len(R))
