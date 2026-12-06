import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BaseballGame,careerShareText,careerSharePayload,paintCareerShareCard,CAREER_SHARE_URL} from '../src/game.js';
test('sharing uses only the chosen label, value, context and public game link',()=>{
 const stat={label:'Cristales rotos',value:'42',note:'Desde la versión 0.77.223',secret:'private save'};
 const t=careerShareText(stat);assert.equal(t,'HOME RUN BEYOND\nCristales rotos: 42\nDesde la versión 0.77.223\n'+CAREER_SHARE_URL);
 const file={name:'stats.png'};
 assert.deepEqual(careerSharePayload(stat,file,{canShare:()=>true}).files,[file]);
 for(const nav of [{},{canShare:()=>false},{canShare(){throw Error('unsupported')}}])assert.deepEqual(careerSharePayload(stat,file,nav),{title:'Home Run Beyond',text:t});
});
test('card is rendered as a branded square with the selected stat and no outside images',()=>{
 const labels=[],gradient={addColorStop(){}};
 const ctx={createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,fillRect(){},strokeRect(){},beginPath(){},arc(){},fill(){},stroke(){},save(){},restore(){},translate(){},ellipse(){},moveTo(){},lineTo(){},quadraticCurveTo(){},measureText:t=>({width:t.length*18}),fillText:t=>labels.push(t)};
 const canvas={getContext:()=>ctx};
 paintCareerShareCard(canvas,{label:'Cristales rotos',value:'42',note:'Desde la versión 0.77.223'});
 assert.equal(canvas.width,1080);assert.equal(canvas.height,1080);assert.ok(labels.includes('HOME RUN'));assert.ok(labels.includes('Cristales rotos'));assert.ok(labels.includes('42'));
 paintCareerShareCard(canvas,{label:'De la Tierra a la Luna',value:'0,01 %',theme:'space'});
 assert.ok(labels.includes('0,01 %'));
});
test('each share button captures only its own stat and opening does not mutate career data',()=>{
 const old=globalThis.document;let selected;
 const row={children:[],append(x){this.children.push(x)}};
 const node=()=>({setAttribute(k,v){this[k]=v},addEventListener(k,v){this[k]=v}});
 globalThis.document={createElement:node};
 try{const g=Object.create(BaseballGame.prototype);g.openCareerShare=(s)=>{selected=s};const s={label:'Coches golpeados',value:'12'};
 g.addCareerShareButton(row,s);assert.equal(row.children.length,1);assert.equal(row.children[0]['aria-label'],'Compartir Coches golpeados');row.children[0].click();assert.deepEqual(selected,s);
 g.addCareerShareButton(row,{label:'Pelota favorita',value:'Aún sin datos'});assert.equal(row.children[1].disabled,true);
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),code=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 for(const id of ['career-share','career-share-canvas','career-share-send','career-share-save','career-share-copy'])assert.ok(html.includes('id="'+id+'"'));
 assert.match(code,/querySelectorAll\('\.career-stat,\.career-hero'\)/);
 assert.match(code,/querySelectorAll\('\.career-favorite'\)/);
 assert.match(code,/theme:'space'\}\);astro\.append\(row\)/);
 assert.match(code,/label:'Mi récord con '\+item.name/);
 assert.match(code,/label:'Batazos y strikes registrados'/);
 assert.match(html,/DESDE LA VERSIÓN 0\.77\.223/);
});

test('share card keeps every line in safe bounds, including the actual ISS screenshot',()=>{
 const drawn=[],gradient={addColorStop(){}};
 const ctx={font:'900 48px system-ui',textAlign:'center',createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,fillRect(){},strokeRect(){},beginPath(){},arc(){},fill(){},stroke(){},save(){},restore(){},translate(){},ellipse(){},moveTo(){},lineTo(){},quadraticCurveTo(){},
 measureText(t){const px=Number(this.font.match(/(\d+)px/)[1]);const w=Array.from(t).length*px*.64;return {width:w,actualBoundingBoxLeft:2,actualBoundingBoxRight:w+3}},
 fillText(t,x,y,maxWidth){const m=this.measureText(t),px=Number(this.font.match(/(\d+)px/)[1]);drawn.push({t,x,y,px,w:m.width,align:this.textAlign,maxWidth})}};
 const canvas={getContext:()=>ctx};
 const cases=[
 {label:'🛰️ Altitud de la órbita de la EEI',value:'4,708 veces',note:'1883,284 km acumulados · 400 km · Altitud aproximada, no trayectoria orbital',theme:'space'},
 {label:'Mayor distancia perdida al retroceder',value:'2.000.000.000.000 m',note:'Registrado desde la versión 0.77.223'},
 {label:'Mi récord con una pelota con un nombre extraordinariamente largo',value:'999.999.999.999 m',note:'123.456.789 golpes registrados desde la versión 0.77.223'},
 {label:'⚾ Pelota más utilizada',value:'Una pelota con un nombre muy largo y varios espacios (empate)',note:'123.456 batazos · desde la versión 0.77.223'},
 {label:'A'.repeat(160),value:'123456789012345678901234567890123456789',note:'B'.repeat(240)}
 ];
 for(const stat of cases){
  drawn.length=0;paintCareerShareCard(canvas,stat);
  for(const d of drawn){assert.equal(d.align,'left');assert.ok(d.x-3>=85,d.t);assert.ok(d.x+Math.min(d.w,d.maxWidth)+3<=995,d.t);assert.ok(d.y-d.px*.65>=70&&d.y+d.px*.65<=1015,d.t)}
  const label=drawn.filter(d=>d.y>=410&&d.y<=545),value=drawn.filter(d=>d.y>=565&&d.y<=745),note=drawn.filter(d=>d.y>=770&&d.y<=895);
  for(const [lines,original] of [[label,stat.label],[value,stat.value],[note,stat.note]])assert.equal(lines.map(d=>d.t).join('').replace(/\s/g,''),original.replace(/\s/g,''));
 }
});

test('share dialog reuses the unlock stadium, crest, ribbon and action styling; PNG contains the game link',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 const modal=html.slice(html.indexOf('id="career-share"'),html.indexOf('id="settings"'));
 for(const c of ['discovery-stadium','discovery-crest','discovery-ribbon','discovery-caption','discovery-shop','discovery-dismiss'])assert.ok(modal.includes(c),c);
 assert.ok(modal.includes('id="share-disc-sky"')&&modal.includes('url(#share-disc-sky)'));
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 assert.match(css,/#career-share \.career-share-modal\{/);
 const drawn=[],gradient={addColorStop(){}};
 const ctx={createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,fillRect(){},strokeRect(){},beginPath(){},arc(){},fill(){},stroke(){},save(){},restore(){},translate(){},ellipse(){},moveTo(){},lineTo(){},quadraticCurveTo(){},measureText:t=>({width:t.length*10}),fillText:t=>drawn.push(t)};
 paintCareerShareCard({getContext:()=>ctx},{label:'Récord personal',value:'298 m',note:'Mi trayectoria'});
 assert.ok(drawn.includes('almaprintes.github.io/home-run-beyond/'));
});
