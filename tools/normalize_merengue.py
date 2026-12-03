"""One-time lossless re-framing of the approved Merengue poses.

Measure the real alpha bounds against the shared Blaugrana/Athletic source.
All poses use one vertical scale; the crop/pad translation also moves the
registered grip, tip and planted foot. No drawing or body rescaling occurs.
"""
import json
import math
from PIL import Image, ImageChops

POSES = ("ready","watch","loaded","contact","follow")
MARGIN = 4

def bbox(image):
    bounds = image.getchannel("A").point(lambda p:255 if p>=16 else 0).getbbox()
    if not bounds:
        raise ValueError("Empty approved sprite")
    return bounds

def combined_bounds(image, anchor, classic):
    w,h=image.size
    gx,gy=anchor["grip"][0]*w,anchor["grip"][1]*h
    tx,ty=anchor["tip"][0]*w,anchor["tip"][1]*h
    c,s=(tx-gx)/292,(ty-gy)/292
    den=c*c+s*s
    affine=(c/den,s/den,18-(c*gx+s*gy)/den,-s/den,c/den,58-(-s*gx+c*gy)/den)
    weapon=classic.transform(image.size,Image.Transform.AFFINE,affine,resample=Image.Resampling.BICUBIC)
    bounds=bbox(Image.alpha_composite(weapon,image))
    # Include the mathematical anchors as well as all visible pixels.
    return (min(bounds[0],math.floor(gx),math.floor(tx)),min(bounds[1],math.floor(gy),math.floor(ty)),
            max(bounds[2],math.ceil(gx),math.ceil(tx)),max(bounds[3],math.ceil(gy),math.ceil(ty)))

def normalize_merengue(root):
    folder=root/"assets/approved/outfits/futbol_blanco"
    marker=folder/"scale-normalized.json"
    if marker.is_file():
        return
    anchors_path=folder/"anchors.json"
    anchors=json.loads(anchors_path.read_text(encoding="utf-8"))
    reference=Image.open(root/"assets/approved/outfits/futbol_rojo/ready-nobat.webp").convert("RGBA")
    classic=Image.open(root/"assets/approved/bats/classic.webp").convert("RGBA")
    ref_box=bbox(reference)
    ref_height=ref_box[3]-ref_box[1]
    ref_fraction=ref_height/reference.height
    ref_preview=ref_height/max(reference.size)
    images={p:Image.open(folder/(p+"-nobat.webp")).convert("RGBA") for p in POSES}
    bounds={p:combined_bounds(images[p],anchors[p],classic) for p in POSES}
    ready=images["ready"]
    body=bbox(ready)
    body_height=body[3]-body[1]
    before=body_height/max(ready.size)
    # Equal visible body size relative to the gameplay canvas height.
    # Increase the common height if any pose (including its bat) needs room.
    height=max(round(body_height/ref_fraction),max(b[3]-b[1]+2*MARGIN for b in bounds.values()))
    min_width=round(height*reference.width/reference.height)
    normalized={}
    frames={}
    output={}
    for pose in POSES:
        im=images[pose];w,h=im.size;a=anchors[pose];b=bounds[pose]
        foot_x=a["foot"]*w;foot_y=a["footY"]*h
        width=max(min_width,b[2]-b[0]+2*MARGIN)
        # Prefer the same planted-foot baseline and horizontal centering;
        # choose a translation that never cuts the approved silhouette/bat.
        left=max(b[2]+MARGIN-width,min(b[0]-MARGIN,round((b[0]+b[2]-width)/2)))
        top=max(b[3]+MARGIN-height,min(b[1]-MARGIN,round(foot_y-.95*height)))
        crop=im.crop((left,top,left+width,top+height))
        def point(pair):
            return [(pair[0]*w-left)/width,(pair[1]*h-top)/height]
        updated={"grip":point(a["grip"]),"tip":point(a["tip"]),
                 "foot":(foot_x-left)/width,"footY":(foot_y-top)/height}
        if not all(0<v<1 for v in updated["grip"]+updated["tip"]+[updated["foot"],updated["footY"]]):
            raise ValueError(f"{pose}: registration outside normalized sprite {updated}")
        bb=bbox(crop);old=bbox(im)
        if bb!=(old[0]-left,old[1]-top,old[2]-left,old[3]-top):
            raise ValueError(f"{pose}: approved artwork clipped")
        normalized[pose]=updated
        frames[pose]={"size":[width,height],"crop":[left,top,left+width,top+height],"originalSize":[w,h]}
        output[pose]=crop
    after=body_height/max(output["ready"].size)
    if after<=before:
        raise ValueError(f"Merengue not improved: {before:.3f} -> {after:.3f}")
    print(f"Merengue preview visible ratio: {before:.3f} -> {after:.3f}; Blaugrana reference {ref_preview:.3f}",flush=True)
    for pose,im in output.items():
        im.save(folder/(pose+"-nobat.webp"),"WEBP",lossless=True,method=6,exact=True)
    anchors_path.write_text(json.dumps(normalized,indent=2)+"\n",encoding="utf-8")
    # Keep the runtime registration and the baked preview registration identical.
    js=root/"src/baked-assets.js"
    source=js.read_text(encoding="utf-8")
    prefix="futbol_blanco:"
    begin=source.index(prefix,source.index("export const OUTFIT_WEAPON_POSES"))+len(prefix)
    _,length=json.JSONDecoder().raw_decode(source[begin:])
    source=source[:begin]+json.dumps(normalized,separators=(",",":"))+source[begin+length:]
    js.write_text(source,encoding="utf-8")
    marker.write_text(json.dumps({"before":before,"after":after,"reference":ref_preview,"frames":frames},indent=2)+"\n",encoding="utf-8")
