"""Five hand-registered oilskin fisherman costumes, retaining the original
hands, body positions and bat anchors. All detail is baked, not a game overlay."""
from PIL import Image, ImageDraw, ImageChops

# Source frame registration: each polygon is in its own original pose.
# Hat crown, brim (top, lower edge), and hood/earflap cut line.
FRAMES={
 "ready":((194,347),[(57,62),(64,40),(94,27),(128,25),(146,34),(156,59),(147,70),(75,76)],[(50,71),(62,62),(106,62),(151,53),(179,61),(184,68),(172,77),(128,80),(76,87),(52,82)],83,126,207,218,280),
 "watch":((177,347),[(57,62),(64,40),(94,27),(128,25),(146,34),(156,59),(147,70),(75,76)],[(50,71),(62,62),(106,62),(151,53),(174,61),(176,70),(167,78),(128,80),(76,87),(52,82)],83,126,207,218,280),
 "loaded":((207,355),[(69,80),(77,58),(112,43),(143,40),(165,51),(176,74),(166,84),(87,91)],[(62,89),(75,77),(125,77),(173,69),(194,79),(205,88),(188,99),(151,99),(91,106),(65,99)],103,142,220,232,284),
 "contact":((359,286),[(45,49),(55,22),(88,5),(123,4),(148,17),(154,47),(140,62),(62,64)],[(39,59),(50,47),(95,47),(148,39),(171,48),(178,58),(159,70),(113,70),(56,77),(41,72)],73,106,169,185,232),
 "follow":((289,306),[(93,51),(105,22),(137,7),(161,2),(179,14),(189,41),(172,57),(113,65)],[(86,57),(102,47),(144,43),(184,30),(217,29),(225,39),(208,54),(170,65),(113,74),(87,68)],71,105,173,189,238),
}
def clamp(v,a=0,b=255):return max(a,min(b,v))
def shade(c,l,extra=0):
    return tuple(round(clamp(v*(.53+.60*l/210)+extra)) for v in c)
def fisherman(original,pose):
    img=original.copy().convert("RGBA");w,h=img.size
    (rw,rh),crown,brim,hatline,neck,waist,legs,boots=FRAMES[pose]
    px=img.load();src=original.convert("RGBA").load()
    headmask=Image.new("L",img.size);hm=headmask.load()
    clothmask=Image.new("L",img.size);cm=clothmask.load()
    for y in range(h):
        yy=y*rh/h
        for x in range(w):
            r,g,b,a=src[x,y]
            if a<24:continue
            xx=x*rw/w;l=r*.32+g*.50+b*.18
            red=r>g*1.30 and r>b*1.25 and g<126 and r>70
            neutral=max(r,g,b)-min(r,g,b)<53 and l>92
            # A dark waterproof neck flap replaces the side of the red
            # baseball helmet; face, hair, hands and glove pixels stay put.
            if yy<neck-3 and red:
                hm[x,y]=a
                col=(231,174,44) if yy<hatline else (72,83,60)
                px[x,y]=(*shade(col,l,10),a)
            elif neck<=yy<=waist and (neutral or red):
                # Full oilskin jacket, with folds inherited from the real pose.
                col=(245,188,42) if neutral else (194,123,18)
                px[x,y]=(*shade(col,l,8),a);cm[x,y]=a
            elif waist<yy<legs and (neutral or red):
                px[x,y]=(*shade((153,111,28),l),a)
            elif legs<=yy<boots and (neutral or red):
                px[x,y]=(*shade((45,83,87),l,5),a)
            elif yy>=boots and (neutral or red or max(r,g,b)-min(r,g,b)<45 and l>38):
                # Olive rubber waders/boots with a darker sole.
                col=(89,104,64) if yy<rh-12 else (38,52,49)
                px[x,y]=(*shade(col,l+42),a)
    # A proper wide waterproof sou'wester brim, drawn from the actual
    # five helmet silhouettes, not a generic arc pasted over the face.
    S=3;hat=Image.new("RGBA",(w*S,h*S));d=ImageDraw.Draw(hat)
    def poly(points,c):d.polygon([(round(x*w*S/rw),round(y*h*S/rh)) for x,y in points],fill=(*c,255))
    def line(points,c,width=2):d.line([(round(x*w*S/rw),round(y*h*S/rh)) for x,y in points],fill=(*c,255),width=max(1,round(width*h*S/rh)),joint="curve")
    poly(crown,(213,148,27))
    p=crown
    poly([p[0],p[1],p[2],p[3],((p[3][0]+p[6][0])/2,(p[3][1]+p[6][1])/2),p[7]],(247,192,55))
    poly([p[3],p[4],p[5],p[6],((p[3][0]+p[6][0])/2,(p[3][1]+p[6][1])/2)],(181,114,17))
    poly([p[1],p[2],p[3],(p[3][0]-8,p[3][1]+10),(p[1][0]+12,p[1][1]+5)],(255,215,100))
    poly(brim,(157,101,21))
    b=brim
    poly(b[:5]+[b[5],b[6],(b[7][0],b[7][1]-5),(b[8][0],b[8][1]-5),b[9]],(238,178,42))
    line(b[:5],(255,218,100),2)
    line([b[5],b[6],b[7],b[8],b[9]],(120,77,22),2)
    hat=hat.resize((w,h),Image.Resampling.LANCZOS)
    # Mask with a slightly expanded head-only region so face and hands
    # retain all their pixels and the original frame registration is exact.
    from PIL import ImageFilter
    safe=headmask.filter(ImageFilter.MaxFilter(3))
    hat.putalpha(ImageChops.multiply(hat.getchannel("A"),safe))
    img=Image.alpha_composite(img,hat)
    # Reinforced storm flap and small chest pockets. Clip them to the
    # jacket fabric, never the exposed arms or bat.
    detail=Image.new("RGBA",img.size);d=ImageDraw.Draw(detail)
    box=clothmask.getbbox()
    if box:
        x0,y0,x1,y1=box;ww=x1-x0;hh=y1-y0
        # The vertical seam follows the front in side-on poses, back seam
        # in follow. Small waterproof flap pockets are actual painted cloth.
        seam=x0+ww*(.57 if pose!="follow" else .48)
        d.line((seam,y0+hh*.18,seam-ww*.06,y1),fill=(124,85,23,210),width=max(1,round(w*.012)))
        d.line((seam+2,y0+hh*.18,seam-ww*.06+2,y1),fill=(255,218,112,220),width=max(1,round(w*.008)))
        if pose!="follow":
            for frac in (.29,.76):
                cx=x0+ww*frac;cy=y0+hh*.62
                d.rounded_rectangle((cx-ww*.115,cy-hh*.07,cx+ww*.115,cy+hh*.13),radius=max(1,round(w*.012)),fill=(202,139,28,220),outline=(143,90,18,235),width=1)
                d.line((cx-ww*.12,cy-hh*.06,cx+ww*.12,cy-hh*.06),fill=(255,214,105,230),width=2)
        else:
            # Small dark blue anchor on the back of the raincoat.
            cx=x0+ww*.51;cy=y0+hh*.52;rr=max(4,ww*.10)
            d.ellipse((cx-rr*.28,cy-rr,cx+rr*.28,cy-rr*.44),outline=(40,66,72,235),width=2)
            d.line((cx,cy-rr*.44,cx,cy+rr*.65),fill=(40,66,72,235),width=3)
            d.line((cx-rr*.55,cy-rr*.22,cx+rr*.55,cy-rr*.22),fill=(40,66,72,235),width=2)
            d.arc((cx-rr,cy-rr*.30,cx+rr,cy+rr*.75),0,180,fill=(40,66,72,235),width=3)
        detail.putalpha(ImageChops.multiply(detail.getchannel("A"),clothmask))
        img=Image.alpha_composite(img,detail)
    # The silhouette and transparent holes remain identical to the source.
    img.putalpha(original.getchannel("A"))
    return img
