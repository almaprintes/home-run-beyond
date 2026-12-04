import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Renderer,MATERIAL_IDS} from '../src/engine.js';
import {drawWorld,drawLandscapeTree,urbanFacadeMaterial,buildingAt} from '../src/world.js';

function mockGL(){
 return {
  VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,COMPILE_STATUS:35713,LINK_STATUS:35714,
  ARRAY_BUFFER:34962,STATIC_DRAW:35044,DYNAMIC_DRAW:35048,FLOAT:5126,
  DEPTH_TEST:2929,LEQUAL:515,CULL_FACE:2884,BLEND:3042,
  SRC_ALPHA:770,ONE_MINUS_SRC_ALPHA:771,COLOR_BUFFER_BIT:16384,DEPTH_BUFFER_BIT:256,
  TRIANGLES:4,
  createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,
  createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,
  getUniformLocation:()=>({}),createVertexArray:()=>({}),bindVertexArray(){},
  createBuffer:()=>({}),bindBuffer(){},bufferData(){},enableVertexAttribArray(){},
  vertexAttribPointer(){},vertexAttribDivisor(){},enable(){},depthFunc(){},disable(){},
  viewport(){},clearColor(){},clear(){},useProgram(){},uniformMatrix4fv(){},
  uniform3f(){},uniform1f(){},uniform1i(){},depthMask(){},blendFunc(){},
  drawArraysInstanced(){}
 };
}

test('atlas de 12 materiales en mosaico 4×3 con capas independientes',()=>{
 const png=readFileSync(new URL('../assets/materials-atlas-v2.png',import.meta.url));
 assert.equal(png.subarray(1,4).toString('ascii'),'PNG');
 assert.equal(png.readUInt32BE(16),768);
 assert.equal(png.readUInt32BE(20),576);
 assert.ok(png.length>30000&&png.length<500000,'atlas demasiado grande');
 assert.deepEqual(Object.values(MATERIAL_IDS),Array.from({length:16},(_,i)=>i));
});

test('el motor añade un identificador de material a cada instancia',()=>{
 const old=globalThis.window;
 globalThis.window={devicePixelRatio:2};
 try{
  const canvas={clientWidth:390,clientHeight:844,width:0,height:0,getContext:mockGL};
  const renderer=new Renderer(canvas);
  renderer.begin();
  renderer.setMaterial('brick');renderer.box(0,5,0,10,10,10,'#c69778');
  renderer.setMaterial('asphalt');renderer.box(15,0,0,12,.1,10,'#48535b');
  renderer.setMaterial('plain');renderer.field(0,0,0,100,100,'#528b58');
  assert.equal(renderer.meshes.box.arr.length,40,'cada caja contiene 20 valores');
  assert.equal(renderer.meshes.box.arr[19],MATERIAL_IDS.brick);
  assert.equal(renderer.meshes.box.arr[39],MATERIAL_IDS.asphalt);
  assert.equal(renderer.meshes.field.arr[19],MATERIAL_IDS.grass);
 }finally{if(old===undefined)delete globalThis.window;else globalThis.window=old}
});

test('hierba, ladrillo, asfalto, tejas y hormigón se usan en los objetos dibujados',()=>{
 const old=globalThis.window;
 globalThis.window={devicePixelRatio:1};
 try{
  const renderer=new Renderer({clientWidth:390,clientHeight:844,width:0,height:0,getContext:mockGL});
  drawWorld(renderer,[0,24,600],{state:'ready',clock:0,pitch:0,swing:0,batColor:'#ffc55a'});
  const ids=new Set();
  for(const mesh of Object.values(renderer.meshes)){
   for(const layer of ['arr','ghost','glass','overlay']){
    const a=mesh[layer];for(let i=19;i<a.length;i+=20)ids.add(a[i]);
   }
  }
  for(const material of ['grass','brick','plaster','asphalt','roof','metal','paving','glass']){
   assert.ok(ids.has(MATERIAL_IDS[material]),'falta textura '+material);
  }
 }finally{if(old===undefined)delete globalThis.window;else globalThis.window=old}
});

test('mipmaps por capa, anisotropía y filtrado de distancia evitan shimmering',()=>{
 const code=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');
 assert.match(code,/layout\(location=7\) in float aMaterial/);
 assert.match(code,/uniform highp sampler2DArray uMaterialArray/);
 assert.match(code,/textureGrad\(uMaterialArray/);
 assert.match(code,/vWorld\.xz/);
 assert.match(code,/gl\.uniform1f\(this\.uniforms\.uOpacity,\.18\)/);
 assert.match(code,/vertices\.length\/20/);
 assert.match(code,/gl\.texImage3D\(gl\.TEXTURE_2D_ARRAY/);
 assert.match(code,/gl\.texSubImage3D\(gl\.TEXTURE_2D_ARRAY/);
 assert.match(code,/gl\.generateMipmap\(gl\.TEXTURE_2D_ARRAY\)/);
 assert.match(code,/gl\.LINEAR_MIPMAP_LINEAR/);
 assert.match(code,/EXT_texture_filter_anisotropic/);
 assert.match(code,/gl\.texParameterf\(gl\.TEXTURE_2D_ARRAY/);
 assert.match(code,/1\.-\.68\*smoothstep\(185\.,650\.,vFog\)/);
 assert.match(code,/atlas\.src='\.\/assets\/materials-atlas-v2\.png\?v=0\.77\.0'/);
});

test('carga GPU sube 12 capas y genera los mipmaps una sola vez',()=>{
 const oldWindow=globalThis.window,oldDocument=globalThis.document,oldImage=globalThis.Image;
 const calls={image:[],sub:[],param:[],draw:[],mips:0,aniso:0};
 const gl=mockGL();
 Object.assign(gl,{
  TEXTURE_2D_ARRAY:35866,TEXTURE_MIN_FILTER:10241,TEXTURE_MAG_FILTER:10240,
  TEXTURE_WRAP_S:10242,TEXTURE_WRAP_T:10243,LINEAR_MIPMAP_LINEAR:9987,
  LINEAR:9729,REPEAT:10497,RGBA8:32856,RGBA:6408,UNSIGNED_BYTE:5121,UNPACK_FLIP_Y_WEBGL:37440,
  createTexture:()=>({}),bindTexture(){},texParameteri:(...a)=>calls.param.push(a),
  texImage3D:(...a)=>calls.image.push(a),texSubImage3D:(...a)=>calls.sub.push(a),
  pixelStorei(){},generateMipmap(){calls.mips++},
  getExtension:()=>({TEXTURE_MAX_ANISOTROPY_EXT:34046,MAX_TEXTURE_MAX_ANISOTROPY_EXT:34047}),
  getParameter:()=>8,texParameterf:(...a)=>{calls.aniso=a[2]}
 });
 globalThis.window={devicePixelRatio:1};
 globalThis.document={createElement:()=>({getContext:()=>({clearRect(){},drawImage(img){calls.draw.push(img.path)}})})};
 globalThis.Image=class {set src(v) {this.path=v;this.onload()}}
 try{
  const canvas={clientWidth:390,clientHeight:844,width:0,height:0,getContext:()=>gl};
  const r=new Renderer(canvas);
  assert.equal(r.textureReady,true);
  assert.equal(calls.image.length,1);
  assert.equal(calls.image[0][5],12);
  assert.equal(calls.sub.length,12);
  assert.match(calls.draw[0],/grass-original-v1\.png/);
  assert.match(calls.draw[5],/stone-original-v1\.png/);
  assert.match(calls.draw[7],/dirt-original-v1\.png/);
  assert.match(calls.draw[2],/asphalt-original-v1\.png/);
  assert.match(calls.draw[3],/roof-original-v1\.png/);
  assert.match(calls.draw[4],/wood-original-v1\.png/);
  assert.match(calls.draw[1],/brick-original-v1\.png/);
  assert.match(calls.draw[8],/plaster-original-v1\.png/);
  assert.match(calls.draw[10],/paving-original-v1\.png/);
  assert.ok(calls.draw.every((p,i)=>[0,1,2,3,4,5,7,8,10].includes(i)||p.includes('materials-atlas-v2.png')));
  assert.equal(calls.mips,1);
  assert.equal(r.anisotropy,4);
 }finally{
  if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;
  if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;
  if(oldImage===undefined)delete globalThis.Image;else globalThis.Image=oldImage;
 }
});


test('glass uses local pane coordinates, view reflection and an analytic frame without atlas access',()=>{
 const code=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');
 assert.equal(MATERIAL_IDS.glass,13);assert.equal(MATERIAL_IDS.champion,14);assert.match(code,/if\(vMaterial==13\)/);
 assert.match(code,/vLocal=aPos/);assert.match(code,/fresnel/);assert.match(code,/fwidth\(border\)/);
 assert.match(code,/vMaterial<=12/);
});

test('original grass tile is an offline-cached 192px PNG',()=>{
 const png=readFileSync(new URL('../assets/environment/grass-original-v1.png',import.meta.url));
 assert.equal(png.subarray(1,4).toString('ascii'),'PNG');
 assert.equal(png.readUInt32BE(16),192);assert.equal(png.readUInt32BE(20),192);
 assert.ok(png.length<120000);
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
 assert.ok(sw.includes('grass-original-v1.png?v='+version));
 const shader=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');
 assert.match(shader,/groundTint=mix\(vCol,mix\(meadow,pine,pineBlend\),transitionWindow\*smoothstep/);
 assert.match(shader,/base=groundTint\*modulation/);
});

test('original surface textures are independently cached, 192px and small',()=>{
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8'),version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
 for(const name of ['dirt','stone','asphalt','wood','roof','brick','plaster','paving']){
  const path='assets/environment/'+name+'-original-v1.png',png=readFileSync(new URL('../'+path,import.meta.url));
  assert.equal(png.subarray(1,4).toString('ascii'),'PNG');assert.equal(png.readUInt32BE(16),192);assert.equal(png.readUInt32BE(20),192);assert.ok(png.length<120000);
  assert.ok(sw.includes(path+'?v='+version));
 }
});
test('tree silhouettes are deterministic, distant trees stay at three instances and near trees add bounded detail',()=>{
 function capture(seed,detail,z=2400){
  const calls=[],r={setMaterial(){},pole(...a){calls.push(['pole',...a])},cone(...a){calls.push(['cone',...a])},add(...a){calls.push(a)}};
  drawLandscapeTree(r,20,z,12,seed,detail);return calls;
 }
 const shapes=new Set();
 for(let seed=0;seed<20;seed++){
  const far=capture(seed,false),near=capture(seed,true);
  assert.equal(far.length,3);assert.ok(near.length>far.length&&near.length<=6);
  assert.deepEqual(near,capture(seed,true));shapes.add(far[1][0]);
  assert.ok(near.flat().filter(x=>typeof x==='number').every(Number.isFinite));
 }
 assert.ok(shapes.has('cone')&&shapes.has('ball'));
 assert.equal(capture(1,false,5500)[1][0],'cone');
});

test('urban facade finish is deterministic, varied and independent of physical geometry',()=>{
 const finishes=new Set(),families=new Set();
 for(let j=1;j<=24;j++)for(let i=-5;i<=5;i++){
  const b=buildingAt(i,j);if(!b)continue;
  const finish=urbanFacadeMaterial(b);assert.ok(['brick','plaster'].includes(finish));assert.equal(urbanFacadeMaterial({...b}),finish);finishes.add(finish);families.add(b.family);
 }
 assert.equal(finishes.size,2);assert.ok(families.size>=3);
});

test('rural road weathering is continuous and samples independent material mip chains',()=>{
 const code=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');
 assert.equal(MATERIAL_IDS.wornRoad,15);
 assert.match(code,/if\(vMaterial==15\)/);
 assert.match(code,/smoothstep\(3110\.,3180\./);
 assert.match(code,/smoothstep\(3170\.,3207\./);
 assert.match(code,/base=mix\(mix\(asphalt,earth,dirtMix\),grass,grassMix\)/);
});
