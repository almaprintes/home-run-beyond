"""Reframe the Twilight duo against the visible Athletic ready pose.

One physical pixel scale per character for all five poses. Crop/pad only,
never stretch the art. The generated runtime factor compensates for space
needed by the interchangeable bat and protects the approved foot/hand anchors.
"""
import json
from PIL import Image, ImageChops
from normalize_merengue import POSES, MARGIN, bbox, combined_bounds

IDS=("edward_cullen","bella_swan")

def replace_json(source,prefix,value,start=0):
    i=source.index(prefix,start)+len(prefix)
    _,end=json.JSONDecoder().raw_decode(source[i:])
    return source[:i]+json.dumps(value,separators=(",",":"))+source[i+end:]

def normalize_twilight(root):
    outfits=root/"assets/approved/outfits"
    reference=Image.open(outfits/"futbol_rojo/ready-nobat.webp").convert("RGBA")
    rb=bbox(reference)
    ref_fraction=(rb[3]-rb[1])/reference.height
    classic=Image.open(root/"assets/approved/bats/classic.webp").convert("RGBA")
    js=root/"src/baked-assets.js"
    source=js.read_text(encoding="utf-8")
    factors={}
    for ident in IDS:
        folder=outfits/ident
        marker=folder/"scale-normalized.json"
        anchors_path=folder/"anchors.json"
        anchors=json.loads(anchors_path.read_text(encoding="utf-8"))
        if marker.is_file():
            report=json.loads(marker.read_text(encoding="utf-8"))
        else:
            images={p:Image.open(folder/(p+"-nobat.webp")).convert("RGBA") for p in POSES}
            ready=images["ready"]
            body=bbox(ready)
            visible=body[3]-body[1]
            bounds={p:combined_bounds(images[p],anchors[p],classic) for p in POSES}
            height=max(round(visible/ref_fraction),max(b[3]-b[1]+2*MARGIN for b in bounds.values()))
            frames={}
            updated={}
            output={}
            for pose in POSES:
                im=images[pose];w,h=im.size;a=anchors[pose];b=bounds[pose]
                fx=a.get("foot",.5)*w;fy=a.get("footY",1)*h
                width=max(round(height*reference.width/reference.height),b[2]-b[0]+2*MARGIN)
                left=max(b[2]+MARGIN-width,min(b[0]-MARGIN,round(fx-width*.5)))
                top=max(b[3]+MARGIN-height,min(b[1]-MARGIN,round(fy-height*.95)))
                crop=im.crop((left,top,left+width,top+height))
                old=bbox(im);bb=bbox(crop)
                if bb!=(old[0]-left,old[1]-top,old[2]-left,old[3]-top):
                    raise ValueError(f"{ident} {pose}: clipped artwork")
                if ImageChops.difference(crop.crop((bb[0],bb[1],bb[2],bb[3])).convert("RGB"),im.crop(old).convert("RGB")).getbbox():
                    raise ValueError(f"{ident} {pose}: original body colors changed")
                def point(pair):
                    return [(pair[0]*w-left)/width,(pair[1]*h-top)/height]
                new={"grip":point(a["grip"]),"tip":point(a["tip"]),"foot":(fx-left)/width,"footY":(fy-top)/height}
                if not all(0<v<1 for v in new["grip"]+new["tip"]+[new["foot"],new["footY"]]):
                    raise ValueError(f"{ident} {pose}: invalid registration {new}")
                updated[pose]=new
                frames[pose]={"size":[width,height],"originalSize":[w,h],"crop":[left,top,left+width,top+height],"bodyHeight":old[3]-old[1]}
                output[pose]=crop
            report={"reference":"futbol_rojo","referenceFraction":ref_fraction,"before":visible/ready.height,"after":visible/height,"factor":ref_fraction/(visible/height),"frames":frames}
            for pose,im in output.items():
                im.save(folder/(pose+"-nobat.webp"),"WEBP",lossless=True,method=6,exact=True)
            anchors=updated
            anchors_path.write_text(json.dumps(anchors,indent=2)+"\n",encoding="utf-8")
            marker.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
        if abs(report["referenceFraction"]-ref_fraction)>1e-8:
            raise ValueError("Athletic reference changed; review normalization")
        current=Image.open(folder/"ready-nobat.webp").convert("RGBA")
        cb=bbox(current)
        actual=(cb[3]-cb[1])/current.height
        factor=ref_fraction/actual
        if not .5<factor<2.5:
            raise ValueError(f"{ident}: unreasonable normalization factor {factor}")
        if abs(actual-report["after"])>1e-8 or abs(factor-report["factor"])>1e-8:
            raise ValueError(f"{ident}: stale normalization metadata")
        factors[ident]=factor
        source=replace_json(source,ident+":",anchors,source.index("export const OUTFIT_WEAPON_POSES"))
        print(f"ATHLETIC SCALE {ident}: original={report['before']:.6f}, reframed={actual:.6f}, render={factor:.6f}, final={actual*factor:.6f}, reference={ref_fraction:.6f}, visible change={(ref_fraction/report['before']-1)*100:+.2f}%",flush=True)
    source=replace_json(source,"export const OUTFIT_RENDER_SCALE=Object.freeze(",factors)
    js.write_text(source,encoding="utf-8")
