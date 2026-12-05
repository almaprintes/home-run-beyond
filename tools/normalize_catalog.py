"""Measure all baked characters, normalize against Athletic and bake shop art.

The source poses are never resampled or rewritten. Runtime sizes are uniform
in both axes. Preserve natural posture changes inside a +/-3% envelope
around the Athletic pose ratios; correct only excessive pose discrepancies.
This is executed for the complete catalog at every bake, including new skins.
"""
import json, math
from PIL import Image
from normalize_merengue import POSES, bbox
from normalize_twilight import replace_json

REFERENCE="futbol_rojo"
POSE_TOLERANCE=.03
PREVIEW_HEIGHT=328
MARGIN=10

def read_pose(out, ident, pose, body=True):
    path=out/"outfits"/ident/(pose+("-nobat" if body else "")+".webp")
    return Image.open(path).convert("RGBA")

def measure(im):
    x0,y0,x1,y1=bbox(im)
    w,h=im.size
    return {"size":[w,h],"bbox":[x0,y0,x1,y1],"height":(y1-y0)/h,
            "width":(x1-x0)/h,"footY":y1/h}

def normalize_catalog(root,out,outfits):
    ids=[i["id"] for i in outfits]
    assert REFERENCE in ids and len(set(ids))==len(ids)
    def poses(ident):
        return ("ready","watch","loaded","contact","sweep","follow") if ident=="cricket" else POSES
    ref={p:measure(read_pose(out,REFERENCE,p))["height"] for p in POSES}
    ref["sweep"]=(ref["contact"]+ref["follow"])/2
    factors={}
    layouts={}
    report={"reference":REFERENCE,"referenceHeights":ref,"poseTolerance":POSE_TOLERANCE,"characters":{}}
    ready_art={}
    half=top=below=0
    for ident in ids:
        metrics={p:measure(read_pose(out,ident,p)) for p in poses(ident)}
        base=ref["ready"]/metrics["ready"]["height"]
        if not .5<base<2:
            raise ValueError(f"{ident}: unexpected scale {base}")
        factors[ident]=base
        layout={}
        frames={}
        for p,m in metrics.items():
            ratio=m["height"]*base/ref[p]
            # Do not force identical postures: only remove excessive changes.
            bounded=max(1-POSE_TOLERANCE,min(1+POSE_TOLERANCE,ratio))
            factor=base*bounded/ratio
            if p=="ready":factor=base
            actual=m["height"]*factor/ref[p]
            if abs(actual-1)>POSE_TOLERANCE+1e-8 or not .5<factor<2:
                raise ValueError(f"{ident}/{p}: invalid normalized height")
            if not 0<m["footY"]<=1:
                raise ValueError(f"{ident}/{p}: invalid sole")
            layout[p]={"scale":factor,"footY":m["footY"],"bodyWidth":m["width"]}
            frames[p]={**m,"baseRatio":ratio,"finalRatio":actual,"scale":factor}
        layouts[ident]=layout
        report["characters"][ident]={"baseScale":base,"poses":frames}
        # Existing complete ready art, with its classic bat, remains the preview.
        body=read_pose(out,ident,"ready")
        art=read_pose(out,ident,"ready",False)
        if body.size!=art.size:
            raise ValueError(f"{ident}: dressed and body dimensions differ")
        x0,y0,x1,y1=bbox(body)
        ax0,ay0,ax1,ay1=art.getchannel("A").getbbox()
        s=PREVIEW_HEIGHT/(y1-y0)
        cx=(x0+x1)/2
        half=max(half,(cx-ax0)*s,(ax1-cx)*s)
        top=max(top,(y1-ay0)*s)
        below=max(below,(ay1-y1)*s)
        ready_art[ident]=(art,body,s,cx,y1)
    side=math.ceil(max(2*half,top+below,PREVIEW_HEIGHT)+2*MARGIN)
    baseline=side-MARGIN-math.ceil(below)
    for ident,(art,body,s,cx,sole) in ready_art.items():
        affine=(1/s,0,cx-side/(2*s),0,1/s,sole-baseline/s)
        preview=art.transform((side,side),Image.Transform.AFFINE,affine,resample=Image.Resampling.BICUBIC)
        body_preview=body.transform((side,side),Image.Transform.AFFINE,affine,resample=Image.Resampling.BICUBIC)
        b=bbox(body_preview)
        pb=preview.getchannel("A").getbbox()
        if abs(b[3]-b[1]-PREVIEW_HEIGHT)>2 or abs(b[3]-baseline)>2:
            raise ValueError(f"{ident}: preview body height/baseline mismatch {b}")
        if min(pb[0],pb[1],side-pb[2],side-pb[3])<2:
            raise ValueError(f"{ident}: preview clips art {pb}")
        path=out/"outfits"/ident/"preview.webp"
        preview.save(path,"WEBP",lossless=True,method=4,exact=True)
        if Image.open(path).size!=(side,side):
            raise ValueError(f"{ident}: preview dimensions mismatch")
        report["characters"][ident]["preview"]={"bodyHeight":b[3]-b[1],"sole":b[3],"bounds":list(pb)}
    report["preview"]={"count":len(ids),"size":side,"bodyHeight":PREVIEW_HEIGHT,"baseline":baseline}
    (out/"outfit-scale.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    js=root/"src/baked-assets.js"
    source=js.read_text(encoding="utf-8")
    source=replace_json(source,"export const OUTFIT_RENDER_SCALE=Object.freeze(",factors)
    source=replace_json(source,"export const OUTFIT_FRAME_LAYOUT=Object.freeze(",layouts)
    js.write_text(source,encoding="utf-8")
    changed=sum(abs(f["scale"]-v["baseScale"])>1e-8 for v in report["characters"].values() for f in v["poses"].values())
    frames=sum(len(v["poses"]) for v in report["characters"].values())
    print(f"ATHLETIC NORMALIZATION: {len(ids)} outfits, {frames} poses, {changed} pose corrections, {len(ids)} previews, {side}x{side}, body height {PREVIEW_HEIGHT}",flush=True)
    for ident in ids:
        v=report["characters"][ident]
        print(f"SCALE {ident}: base={v['baseScale']:.6f}, final="+",".join(f"{p}:{f['finalRatio']*100:.2f}%" for p,f in v["poses"].items()),flush=True)
    return report["preview"]
