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
