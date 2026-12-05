import re,json,statistics
from pathlib import Path
from PIL import Image
root=Path('.')
catalog=(root/'src/cosmetic-catalog.js').read_text()
items=[l.split('|') for l in re.search(r"export const OUTFIT_CATALOG=parse\(\x60\n(.*?)\n\x60,'outfit'\)",catalog,re.S).group(1).splitlines()]
source=(root/'src/baked-assets.js').read_text()
factors=json.JSONDecoder().raw_decode(source.split('export const OUTFIT_RENDER_SCALE=Object.freeze(',1)[1])[0]
poses=['ready','watch','loaded','contact','follow']
def metrics(ident,pose):
    im=Image.open(root/'assets/baked/outfits'/ident/(pose+'-nobat.webp')).convert('RGBA')
    b=im.getchannel('A').point(lambda p:255 if p>=16 else 0).getbbox()
    w,h=im.size
    factor=factors.get(ident,1)
    return dict(height=(b[3]-b[1])/h*factor,width=(b[2]-b[0])/h*factor,canvas=[w,h],bbox=b,shop=(b[3]-b[1])/max(w,h),bottom=b[3]/h,factor=factor)
ref={p:metrics('futbol_rojo',p) for p in poses}
print('AUDIT_REFERENCE '+json.dumps(ref,separators=(',',':')),flush=True)
rows=[]
for ident,name,*_ in items:
    m={p:metrics(ident,p) for p in poses}
    h=[round(m[p]['height']/ref[p]['height']*100,2) for p in poses]
    w=[round(m[p]['width']/ref[p]['width']*100,2) for p in poses]
    recommended=100/h[0]
    adjusted=[round(x*recommended,2) for x in h]
    shop=round(m['ready']['shop']/ref['ready']['shop']*100,2)
    row=dict(id=ident,name=name,h=h,w=w,shop=shop,readyCanvas=m['ready']['canvas'],readyBBox=m['ready']['bbox'],currentFactor=m['ready']['factor'],recommended=round(recommended,4),after=adjusted,spread=round(max(adjusted)-min(adjusted),2))
    rows.append(row)
    print('AUDIT_ROW '+json.dumps(row,ensure_ascii=False,separators=(',',':')),flush=True)
if any(i[0]=='cricket' for i in items):
    print('AUDIT_SWEEP '+json.dumps(metrics('cricket','sweep'),separators=(',',':')),flush=True)
print('AUDIT_SUMMARY '+json.dumps(dict(characters=len(rows),frames=len(rows)*5+1,readyMin=min(x['h'][0] for x in rows),readyMax=max(x['h'][0] for x in rows),within5=sum(abs(x['h'][0]-100)<=5 for x in rows),small=sum(x['h'][0]<95 for x in rows),large=sum(x['h'][0]>105 for x in rows),worstPoseSpread=max(x['spread'] for x in rows)),separators=(',',':')),flush=True)
