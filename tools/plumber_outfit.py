"""Original retro plumber costume, baked on the five registered batting poses.
No changes to stance, hand anchors, silhouette, or the weapon removal mask."""
import math
from PIL import Image, ImageDraw, ImageChops
from fisher_outfit import FRAMES

def tint(c,l):
    t=.48+.68*l/230
    return tuple(max(0,min(255,round(v*t))) for v in c)

def plumber(original,pose,shirt,helmet,bat_mask):
    img=original.copy().convert("RGBA")
    w,h=img.size
    src=original.convert("RGBA").load();px=img.load();bat=bat_mask.load()
    (rw,rh),crown,brim,hatline,neck,waist,legs,boots=FRAMES[pose]
    cloth=Image.new("L",img.size);cm=cloth.load()
    face=Image.new("L",img.size);fm=face.load()
    x0,y0,x1,y1=shirt
    for y in range(h):
        v=y/h;yy=v*rh
        for x in range(w):
            r,g,b,a=src[x,y]
            if a<24 or bat[x,y]:continue
            u=x/w;l=.32*r+.50*g+.18*b
            red=r>g*1.30 and r>b*1.25 and g<126 and r>70
            neutral=max(r,g,b)-min(r,g,b)<53 and l>92
            skin=r>g*1.12 and g>b*1.10 and r>115 and g>68 and not red
            inhat=helmet[0]<=u<=helmet[2] and helmet[1]<=v<=helmet[3]
            intorso=x0<=u<=x1 and y0<=v<=y1
            color=None
            if yy<neck+2 and inhat and red:
                # Deep crimson work cap, with a warmer crown and dark peak.
                color=tint((173,40,43) if yy<hatline else (119,32,36),l+25)
            elif yy<neck+2 and inhat and skin:
                fm[x,y]=a
            elif intorso and (neutral or red):
                tx=(u-x0)/(x1-x0);ty=(v-y0)/(y1-y0)
                # Indigo bib with narrow shoulder straps, brick red sleeves.
                bib=ty>.38 and (.18<tx<.88)
                strap=ty<=.48 and (abs(tx-.28)<.085 or abs(tx-.72)<.085)
                if bib or strap:
                    color=tint((43,85,145),l+16);cm[x,y]=a
                else:color=tint((188,51,48),l+12)
            elif yy>waist and yy<boots and (neutral or red):
                color=tint((43,82,140),l+18);cm[x,y]=a
            elif yy>=boots and (neutral or red or max(r,g,b)-min(r,g,b)<45 and l>36):
                color=tint((111,71,41) if yy<rh-9 else (48,37,29),l+34)
            if color:px[x,y]=(*color,a)
    # Workwear details clipped to the actual denim, not floating over hands.
    detail=Image.new("RGBA",img.size);d=ImageDraw.Draw(detail)
    ww=(x1-x0)*w;hh=(y1-y0)*h
    bx=x0*w;by=y0*h
    for frac in (.28,.72):
        cx=bx+ww*frac;cy=by+hh*.44;rr=max(2,w*.014)
        d.ellipse((cx-rr,cy-rr,cx+rr,cy+rr),fill=(214,171,84,255),outline=(93,63,33,255),width=1)
        d.ellipse((cx-rr*.5,cy-rr*.6,cx,cy-rr*.1),fill=(255,225,147,255))
        d.line((cx,by+hh*.49,cx,by+hh*.76),fill=(117,155,185,210),width=max(1,round(w*.006)))
    cx=bx+ww*.51;cy=by+hh*.66
    d.rounded_rectangle((cx-ww*.17,cy-hh*.085,cx+ww*.17,cy+hh*.115),radius=3,fill=(48,88,146,255),outline=(116,151,181,255),width=1)
    d.line((cx-ww*.14,cy-hh*.055,cx+ww*.14,cy-hh*.055),fill=(162,182,193,240),width=1)
    detail.putalpha(ImageChops.multiply(detail.getchannel("A"),cloth))
    img=Image.alpha_composite(img,detail)
    # A thick, slightly curled brown moustache registered to visible skin.
    # No moustache is painted on the back of the head in the follow pose.
    box=face.getbbox()
    if box and pose!="follow":
        a,b,c,e=box;fw=c-a;fh=e-b
        if fw>=8 and fh>=9:
            S=3;hair=Image.new("RGBA",(w*S,h*S));dr=ImageDraw.Draw(hair)
            cx=a+fw*.65;cy=b+fh*.76;rx=max(3,fw*.28);ry=max(2,fh*.095)
            def ell(q,col):dr.ellipse(tuple(round(v*S) for v in q),fill=col)
            ell((cx-rx,cy-ry,cx+rx*.16,cy+ry),(61,37,26,255))
            ell((cx-rx*.16,cy-ry,cx+rx,cy+ry),(61,37,26,255))
            ell((cx-rx*.78,cy-ry*.63,cx+rx*.52,cy-ry*.04),(106,62,38,255))
            hair=hair.resize((w,h),Image.Resampling.LANCZOS)
            hair.putalpha(ImageChops.multiply(hair.getchannel("A"),face))
            img=Image.alpha_composite(img,hair)
    img.putalpha(original.getchannel("A"))
    return img
