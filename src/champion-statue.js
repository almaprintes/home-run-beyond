// Champion: volumetric, fixed bronze sculpture inspired by the approved reference.
export const CHAMPION_SCALE=2;
export const CHAMPION_STATUE=Object.freeze({x:120,z:1110,height:16.2*CHAMPION_SCALE,halfWidth:6*CHAMPION_SCALE,halfDepth:6*CHAMPION_SCALE});
const forms=[];
const bronze='#a47749',light='#c3925b',dark='#75503a',gold='#d3a350',marble='#393238';
function form(shape,x,y,z,w,h,d,color,material='metal',solid=false,rz=0,rx=0){
 forms.push(Object.freeze({shape,x:120+x*CHAMPION_SCALE,y:y*CHAMPION_SCALE,z:1110+z*CHAMPION_SCALE,w:w*CHAMPION_SCALE,h:h*CHAMPION_SCALE,d:d*CHAMPION_SCALE,color,material,solid,rz,rx}));
}
const S=(x,y,z,w,h,d,c=bronze,solid=false,rz=0,rx=0)=>form('baseball',x,y,z,w,h,d,c,'metal',solid,rz,rx);
const B=(x,y,z,w,h,d,c=dark,solid=false,rz=0)=>form('box',x,y,z,w,h,d,c,'metal',solid,rz);
const P=(y,w,h,c,material='metal',solid=false)=>form('monumentRing',0,y,0,w,h,w,c,material,solid);
// Extend the bottom into the rendered paving (-.18) and overlap the tiers.
P(.12,11,.64,marble,'concrete',true);P(.51,10.7,.20,gold,'metal',true);P(1.12,10.1,1.14,marble,'concrete',true);P(1.76,10.4,.18,gold,'metal',true);P(2.01,8.9,.34,marble,'concrete',true);P(2.20,8.9,.12,gold,'metal',true);
B(0,1.22,-5.02,4.6,.77,.18,gold);B(0,1.22,-5.13,4.35,.60,.06,'#946535');
const glyphs={C:['111','100','100','100','111'],H:['101','101','111','101','101'],A:['010','101','111','101','101'],M:['101','111','111','101','101'],P:['110','101','110','100','100'],I:['111','010','010','010','111'],O:['111','101','101','101','111'],N:['101','111','111','111','101']};
for(let j=0;j<8;j++){const rows=glyphs['CHAMPION'[j]];for(let y=0;y<5;y++)for(let x=0;x<3;x++)if(rows[y][x]==='1')B(-1.91+j*.54+x*.13,1.47-y*.105,-5.18,.105,.086,.035,'#382921');}
for(const side of [-1,1]){
 const x=side*1.44;
 S(x,2.66,-.42,1.48,.86,2.28,dark,true);S(x,3.41,.03,1.17,1.63,1.28,bronze,true);
 for(let i=0;i<5;i++)B(x,3+i*.17,-.67,.65,.058,.055,gold);
 S(x,5.22,.07,1.22,2.85,1.28,bronze,true,side*.07);
 S(side*1.25,6.72,0,1.43,1.05,1.4,light,true);
 S(side*1.12,7.76,.03,1.80,2.35,1.62,dark,true);
 S(side*1.13,8.61,.12,2.17,2.17,2.23,bronze,true);
 for(let i=0;i<4;i++)S(side*(.65+i*.30),8.16,-.95,.19,1.25,.16,i%2?light:dark,false,side*.08);
 B(side*1.16,7.61,-.76,1.60,.14,.11,gold,false,side*.04);
}
S(0,9.30,0,3.9,2.20,2.25,bronze,true);S(0,10.83,.04,4.25,2.80,2.08,bronze,true);
for(const side of [-1,1]){
 S(side*.95,11.45,-.82,1.84,1.05,.79,light);
 for(let k=0;k<3;k++)S(side*.48,10.71-k*.40,-.99,.79,.39,.28,k%2?bronze:light);
}
B(0,9.13,-1.08,3.86,.90,.33,dark,true);S(0,9.16,-1.38,1.78,1.32,.36,gold,true);
S(0,9.16,-1.59,1.24,.91,.14,dark);S(0,9.16,-1.69,.87,.63,.11,gold);
for(let i=0;i<12;i++){const a=i*Math.PI/6;S(.67*Math.cos(a),9.16+.48*Math.sin(a),-1.60,.10,.10,.08,light);}
S(0,10.27,1.02,4.90,5.75,1.42,dark,true);
for(const side of [-1,1]){
 S(side*2,10.81,.40,1.56,4.62,2.62,dark,true,side*.12);
 S(side*2.47,8.36,.52,1.45,3.50,2.47,bronze,true,side*.23);
 S(side*2.52,7.04,.27,1.55,.48,2.30,gold,false,side*.16);
 for(let k=0;k<5;k++)S(side*(1.86+k*.24),9,.98+k*.08,.22,4.27,.35,k%2?light:dark,false,side*.18);
 S(side*1.83,10.09,-.82,.23,5.40,.24,gold,false,side*.15);
 S(side*2.02,12.12,.02,1.60,1.52,1.92,bronze,true);
 S(side*2.16,11.36,-.24,1.41,2.25,1.48,bronze,true,side*.31,-.28);
 S(side*2.02,11.25,-.82,1.40,1.51,1.54,light,true);
 S(side*1.66,12.36,-1.37,1.22,2.22,1.30,bronze,true,-side*.26,-.40);
 S(side*1.45,12.94,-1.57,1.32,.90,1.45,'#c6a17a',true,-side*.25);
 for(let k=0;k<4;k++)B(side*(1.51-.045*k),12.63+k*.19,-2.13,.96,.105,.075,k%2?'#9c7755':'#d0ac83',false,-side*.23);
 S(side*1.22,13.68,-1.62,1.75,1.72,1.86,dark,true,-side*.18);
 S(side*.82,13.34,-2,.70,.93,.71,bronze);S(side*1.22,13.95,-2.24,1.44,.62,.46,light);
}
S(0,12.79,.04,1.15,1.42,1.18,bronze,true);S(0,14.20,-.02,1.83,2.51,1.75,bronze,true);S(0,13.54,-.24,1.50,1.16,1.47,light);
for(const side of [-1,1]){
 S(side*.89,14.22,0,.43,.66,.42,bronze);S(side*.48,14,-.68,.66,.55,.33,light);
 S(side*.38,14.40,-.83,.46,.19,.13,'#5b402e');S(side*.38,14.42,-.91,.18,.14,.08,'#302923');
 S(side*.38,14.57,-.84,.58,.15,.17,dark,false,side*.09);
}
S(0,14.16,-.96,.34,.67,.44,light);S(0,13.92,-1.02,.52,.23,.29,bronze);S(0,13.69,-.86,.56,.14,.14,dark);
S(0,15.17,.02,1.94,1.13,1.87,dark,true);
for(let i=0;i<34;i++){const a=i*2.399963229728653,dy=(i%5)/5,r=.74*Math.sqrt(1-dy*dy);S(r*Math.cos(a),15.13+dy*.75,.02+r*Math.sin(a),.40,.37,.40,i%3===0?light:dark);}
export const CHAMPION_FORMS=Object.freeze(forms);
export const CHAMPION_COLLIDERS=Object.freeze(forms.filter(p=>p.solid).map(p=>Object.freeze({kind:'champion-statue',material:p.material,min:[p.x-p.w/2,p.y-p.h/2,p.z-p.d/2],max:[p.x+p.w/2,p.y+p.h/2,p.z+p.d/2]})));
export function drawChampionStatue(r){
 r.setLayer?.('solid');
 for(const p of CHAMPION_FORMS){if(p.y>2.23*CHAMPION_SCALE)continue;r.setMaterial?.(p.material);r.add(p.shape,p.x,p.y,p.z,p.w,p.h,p.d,p.color,0,p.rx,p.rz);}
 r.setMaterial?.('champion');r.add('championFigure',CHAMPION_STATUE.x,-.10*CHAMPION_SCALE,CHAMPION_STATUE.z,CHAMPION_SCALE,CHAMPION_SCALE,CHAMPION_SCALE,'#a47749');
 r.setMaterial?.('plain');r.setLayer?.('opaque');
}
