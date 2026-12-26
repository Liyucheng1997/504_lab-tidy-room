import * as THREE from 'three';
import * as T from './textures.js';
import { TAU } from './util.js';

const cache = new Map();
const mk = (key, f) => { if (!cache.has(key)) { const m = f(); m.name = key; cache.set(key, m); } return cache.get(key); };
const Std = (o) => new THREE.MeshStandardMaterial(o), Phy = (o) => new THREE.MeshPhysicalMaterial(o);
const nm = (s) => new THREE.Vector2(s, s);

export const M = {
  wood: (sp = 'oak', rough = 0.55, tint = '#ffffff') => mk(`wood${sp}${rough}${tint}`, () => Std({ ...T.wood(sp), color: tint, roughness: rough, normalScale: nm(0.8) })),
  lacquer: (sp = 'walnut') => mk('lac' + sp, () => Phy({ ...T.wood(sp), roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.18, normalScale: nm(0.4) })),
  floor: (sp = 'oak', style = 'plank', rough = 0.5) => mk(`floor${sp}${style}${rough}`, () => Std({ ...T.floorWood(sp, style), roughness: rough })),
  tile: (o = {}) => mk('tile' + JSON.stringify(o), () => Std({ ...T.tile(o), roughness: 1 })),
  ptile: (a, b, c) => mk('pt' + a + b + c, () => Std({ ...T.patternTile(a, b, c), roughness: 1 })),
  wall: (c = '#e9e3d8', rough = 0.95) => mk('wall' + c + rough, () => Std({ ...T.plaster(), color: c, roughness: rough, normalScale: nm(0.6) })),
  paint: (c = '#ffffff', rough = 0.45) => mk('paint' + c + rough, () => Std({ color: c, roughness: rough })),
  gloss: (c = '#ffffff', rough = 0.35, cc = 0.8) => mk('gloss' + c + rough + cc, () => Phy({ color: c, roughness: rough, clearcoat: cc, clearcoatRoughness: 0.08 })),
  carpaint: (c) => mk('car' + c, () => Phy({ color: c, roughness: 0.38, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.03 })),
  ceramic: (c = '#fbfaf7') => mk('cer' + c, () => Phy({ color: c, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05 })),
  plastic: (c = '#dddddd', rough = 0.42) => mk('pla' + c + rough, () => Std({ color: c, roughness: rough })),
  fabric: (c = '#8a9aa8', sheen = 0.35) => mk('fab' + c + sheen, () => Phy({ ...T.fabric(), color: c, roughness: 0.95, sheen, sheenRoughness: 0.6, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), 0.5) })),
  knit: (c = '#d9cbb5') => mk('knit' + c, () => Phy({ ...T.knit(), color: c, roughness: 1, sheen: 0.4, sheenRoughness: 0.7, sheenColor: new THREE.Color(c) })),
  velvet: (c = '#40605a') => mk('vel' + c, () => Phy({ ...T.fabric(), color: c, roughness: 0.8, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), 0.45), normalScale: nm(0.25) })),
  leather: (c = '#8a5130') => mk('lea' + c, () => Std({ ...T.leather(), color: c, roughness: 0.55, normalScale: nm(0.8) })),
  steel: (c = '#c9ccd0', rough = 0.32) => mk('steel' + c + rough, () => Std({ ...T.brushed(), color: c, metalness: 1, roughness: rough, normalScale: nm(0.5) })),
  chrome: () => mk('chrome', () => Std({ color: '#f2f4f6', metalness: 1, roughness: 0.07 })),
  brass: (rough = 0.25) => mk('brass' + rough, () => Std({ color: '#d8a854', metalness: 1, roughness: rough })),
  gold: () => mk('gold', () => Std({ color: '#ffc94d', metalness: 1, roughness: 0.18, emissive: '#5a3500', emissiveIntensity: 0.35 })),
  copper: () => mk('copper', () => Std({ color: '#d98a5f', metalness: 1, roughness: 0.24 })),
  iron: (c = '#2b2c2e') => mk('iron' + c, () => Std({ color: c, metalness: 0.65, roughness: 0.55 })),
  rubber: (c = '#26272a') => mk('rub' + c, () => Std({ ...T.rubber(), color: c, roughness: 0.88 })),
  concrete: (c = '#9a9791') => mk('conc' + c, () => Std({ ...T.concrete('concrete', c), roughness: 0.95 })),
  brick: (a, b, c) => mk('brick' + a + b + c, () => Std({ ...T.brick(a, b, c), roughness: 1 })),
  marble: (a, b) => mk('mar' + a + b, () => Phy({ ...T.marble(a, b), roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.06 })),
  terrazzo: (a) => mk('ter' + a, () => Std({ ...T.terrazzo(a), roughness: 0.5 })),
  cardboard: () => mk('card', () => Std({ ...T.cardboard(), roughness: 1 })),
  paper: (c = '#ffffff') => mk('paper' + c, () => Std({ ...T.paper(), color: c, roughness: 1, side: 2 })),
  panel: (c = '#dfe3e6', rough = 0.5) => mk('panel' + c + rough, () => Std({ ...T.carbonPanel(), color: c, roughness: rough, metalness: 0.15 })),
  leaf: (c = '#3f7a42') => mk('leaf' + c, () => Phy({ color: c, roughness: 0.5, side: 2, sheen: 0.4, sheenColor: '#c8e6a0' })),
  glass: (c = '#dff0f2', op = 0.16) => mk('glass' + c + op, () => Std({ color: c, roughness: 0.04, metalness: 0.0, transparent: true, opacity: op, side: 2, depthWrite: false, envMapIntensity: 1 })),
  liquid: (c = '#7ec8e3', op = 0.6) => mk('liq' + c + op, () => Std({ color: c, roughness: 0.05, transparent: true, opacity: op, depthWrite: false })),
  mirror: () => mk('mirror', () => Std({ color: '#eef3f4', metalness: 1, roughness: 0.02 })),
  glow: (c = '#fff1cf', i = 2) => mk('glow' + c + i, () => Std({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.6 })),
  soil: () => mk('soil', () => Std({ ...T.concrete('soil', '#4a3627'), roughness: 1 })),
  vc: (rough = 0.7) => mk('vc' + rough, () => Std({ vertexColors: true, roughness: rough })),
  canvas: (key, w, h, draw, o = {}) => mk('cv' + key, () => Std({ map: T.canvasTex(w, h, draw), roughness: 0.7, ...o })),
};

/* ---------- 脏污着色 ---------- */
export const shared = { uHi: { value: 0 }, uTime: { value: 0 }, tFoam: { value: null } };
export const initShared = () => { shared.tFoam.value = T.foamTex(); };
const NOISE = /* glsl */`
float dh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float dn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float dfbm(vec3 p){return dn(p)*.55+dn(p*2.1+3.)*.3+dn(p*4.3+9.)*.15;}
`;
/** 给材质加上“灰尘 / 污渍 / 泡沫 / 水痕 / 烘焙 AO”层 */
export function dirtMaterial(base, u, stamp) {
  const m = base.clone(); m.userData.dirt = true;
  m.defines = { ...(m.defines || {}), ...(stamp ? { DIRT_STAMP: 1 } : {}) };
  m.customProgramCacheKey = () => 'dirt' + (stamp ? 1 : 0);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 dirtUv;varying vec2 vDuv;varying vec3 vDWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvDuv=dirtUv;vDWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vDuv;varying vec3 vDWp;uniform sampler2D tDirt,tBakeAO,tFoam;
#ifdef DIRT_STAMP
uniform sampler2D tStamp;
#endif
uniform vec3 uDust,uGrA,uGrB;uniform float uCov,uGrR,uWetMode,uHi,uTime;uniform vec4 uFlash;${NOISE}
float gDust,gGr,gFoam,gWet,gBub;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec4 dm=texture2D(tDirt,vDuv);float n1=dfbm(vDWp*7.),n2=dfbm(vDWp*46.+7.);
gDust=smoothstep(.02,.8,dm.r*1.12-(1.-dm.r)*n2*.55);
#ifdef DIRT_STAMP
vec4 st=texture2D(tStamp,vDuv);gGr=st.a*smoothstep(.04,.55,dm.g-(1.-dm.g)*n2*.5);vec3 gc=st.rgb*(.82+.36*n2);
#else
gGr=smoothstep(.12,.55,dm.g*1.25-(1.-dm.g)*n2*.55-.12*n1);vec3 gc=mix(uGrA,uGrB,smoothstep(.3,.7,n1*.7+n2*.3));
#endif
float wf=dm.b;gFoam=0.;gWet=0.;gBub=1.;
if(wf>.004){if(uWetMode<.5){vec3 an=abs(normalize(cross(dFdx(vDWp),dFdy(vDWp))));vec2 fu=an.y>.6?vDWp.xz:an.x>an.z?vDWp.zy:vDWp.xy;gBub=texture2D(tFoam,fu*5.).r;float b2=texture2D(tFoam,fu*2.+.3).r;gFoam=smoothstep(.2,.6,wf*1.3-min(gBub,b2)*.45);gWet=wf;}else gWet=smoothstep(.0,.6,wf+(n1-.5)*.35*step(.01,wf));}
vec3 dcol=uDust*(.78+.44*n2);
diffuseColor.rgb=mix(diffuseColor.rgb,gc,gGr*.94);
diffuseColor.rgb*=1.-gWet*.28;
diffuseColor.rgb=mix(diffuseColor.rgb,dcol,gDust*(.7+.25*n1));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.96,.98)*(.72+.35*smoothstep(.05,.5,gBub)),gFoam*.9);
float dcov=max(max(gDust*.7,gGr*uCov),gFoam*.85);diffuseColor.a=mix(diffuseColor.a,1.,dcov);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,uGrR,gGr);roughnessFactor=mix(roughnessFactor,.96,gDust);roughnessFactor=mix(roughnessFactor,.07,gWet*(1.-gFoam)*.9);roughnessFactor=mix(roughnessFactor,.3,gFoam);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-dcov;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float hh=gGr*(.6+n2*.9)*.0022+gDust*n2*.0012+gFoam*(1.-gBub)*.006;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);vec3 nn=abs(dt)*normal-g;if(dot(nn,nn)>1e-18)normal=normalize(mix(normal,normalize(nn),.85));}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{float left=max(max(gDust,gGr),smoothstep(.03,.12,max(dm.r,dm.g))*.6);totalEmissiveRadiance+=vec3(.02,.36,1.)*uHi*left*(.55+.25*sin(uTime*5.+vDWp.x*6.+vDWp.y*6.+vDWp.z*6.));
if(uFlash.w>0.){float d=abs(distance(vDWp,uFlash.xyz)-uFlash.w);totalEmissiveRadiance+=vec3(1.,.96,.82)*exp(-d*d*26.)*.75;}}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat*=1.-dcov;
#endif`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
{float bao=texture2D(tBakeAO,vDuv).r;reflectedLight.indirectDiffuse*=bao;reflectedLight.indirectSpecular*=mix(1.,bao,.75);reflectedLight.directDiffuse*=mix(1.,bao,.25);}`);
  };
  return m;
}

/* ---------- 壳层毛发 ---------- */
/** 返回一组网格（内层 + n 层壳），geometry 需带 color 属性 */
export function furMeshes(geo, { shells = 12, length = 0.014, density = 420, rough = 0.95, skinned = false, comb = [0, -0.35, -0.3], thin = 1.0, mask = false } = {}) {
  const out = [];
  for (let i = 0; i <= shells; i++) {
    const k = i / shells, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough });
    m.customProgramCacheKey = () => 'fur' + (i ? 1 : 0) + mask;
    m.onBeforeCompile = (s) => {
      s.uniforms.uK = { value: k }; s.uniforms.uL = { value: length }; s.uniforms.uD = { value: density }; s.uniforms.uC = { value: new THREE.Vector3(...comb) }; s.uniforms.uT = { value: thin };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uK,uL;uniform vec3 uC;varying vec3 vFp;${mask ? 'attribute float furLen;varying float vFl;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFp=position;float fl=${mask ? 'furLen' : '1.'};${mask ? 'vFl=furLen;' : ''}vec3 cb=uC-normal*dot(uC,normal);transformed+=(normal+cb*uK)*uK*uL*fl;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uK,uD,uT;varying vec3 vFp;${mask ? 'varying float vFl;' : ''}${NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
${i ? `${mask ? 'if(vFl<.06)discard;' : ''}{vec3 p=vFp*uD;vec3 c=floor(p);vec3 f=fract(p)-.5;float r=dh(c+.5);float len=.35+.65*r;float lim=(1.-uK/len)*.78*uT;if(uK>len||dot(f,f)>lim*lim)discard;diffuseColor.rgb*=.9+.2*r;}` : ''}
diffuseColor.rgb*=mix(.5,1.12,uK)*(.86+.28*dfbm(vFp*30.));`);
    };
    const mesh = skinned ? new THREE.SkinnedMesh(geo, m) : new THREE.Mesh(geo, m);
    mesh.castShadow = i === 0; mesh.receiveShadow = true; out.push(mesh);
  }
  return out;
}
export const allMaterials = cache;
