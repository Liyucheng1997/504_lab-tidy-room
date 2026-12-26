import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = /* glsl */`uniform sampler2D tDepth;uniform mat4 uIP;uniform vec2 uRes;varying vec2 vUv;
vec3 vp(vec2 uv){float d=texture2D(tDepth,uv).r;vec4 c=uIP*vec4(vec3(uv,d)*2.-1.,1.);return c.xyz/c.w;}`;
/** HDR 渲染 → 屏幕空间环境遮蔽 → 辉光 → 电影色调 */
export class Pipeline {
  constructor(renderer) {
    this.r = renderer; this.ao = true; this.aoScale = 0.5; this.bloomOn = true; this.samples = 4;
    this.mAO = new THREE.ShaderMaterial({
      uniforms: { tDepth: { value: null }, uIP: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2() }, uR: { value: 0.42 } }, vertexShader: VS, depthTest: false, depthWrite: false,
      fragmentShader: `${DEPTH}uniform mat4 uP;uniform float uR;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){float d0=texture2D(tDepth,vUv).r;if(d0>.99999){gl_FragColor=vec4(1.);return;}vec3 p=vp(vUv);vec2 e=1./uRes;
vec3 a=vp(vUv+vec2(e.x,0.))-p,b=p-vp(vUv-vec2(e.x,0.)),c=vp(vUv+vec2(0.,e.y))-p,d=p-vp(vUv-vec2(0.,e.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 n=normalize(cross(dx,dy));
float rpx=uR*uP[1][1]*.5/max(-p.z,.15);rpx=min(rpx,.28);float rot=ign(gl_FragCoord.xy)*3.14159,jt=ign(gl_FragCoord.xy+37.);float occ=0.;const int D=4,S=6;vec3 v=normalize(-p);
for(int i=0;i<D;i++){float an=(float(i)*3.14159/float(D))+rot/float(D);vec2 dir=vec2(cos(an),sin(an));dir.x*=uRes.y/uRes.x;
 vec3 dv=vec3(cos(an),sin(an),0.);vec3 od=dv-v*dot(dv,v);vec3 ax=normalize(cross(od,v));vec3 np=n-ax*dot(n,ax);float ln=length(np);float ga=sign(dot(od,np))*acos(clamp(dot(np,v)/max(ln,1e-5),0.,1.));float hc[2];
 for(int s=0;s<2;s++){float sg=s==0?1.:-1.;float mh=cos(ga+sg*1.5708);for(int k=0;k<S;k++){float t=(float(k)+jt+.15)/float(S);t*=t;vec2 uv=vUv+dir*sg*t*rpx;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)break;vec3 q=vp(uv)-p;float l=length(q);float w=clamp(1.-l*l/(uR*uR),0.,1.);mh=max(mh,mix(cos(ga+sg*1.5708),dot(q/max(l,1e-5),v),w));}hc[s]=mh;}
 float h0=-acos(clamp(hc[1],-1.,1.)),h1=acos(clamp(hc[0],-1.,1.));h0=ga+clamp(h0-ga,-1.5708,1.5708);h1=ga+clamp(h1-ga,-1.5708,1.5708);
 occ+=ln*.25*((cos(ga)+2.*h0*sin(ga)-cos(2.*h0-ga))+(cos(ga)+2.*h1*sin(ga)-cos(2.*h1-ga)));}
float o=clamp(occ/float(D),0.,1.);gl_FragColor=vec4(o,o,o,1.);}`,
    });
    this.mBlur = new THREE.ShaderMaterial({
      uniforms: { tDepth: { value: null }, tAO: { value: null }, uIP: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2(1, 0) } }, vertexShader: VS, depthTest: false, depthWrite: false,
      fragmentShader: `${DEPTH}uniform sampler2D tAO;uniform vec2 uDir;void main(){float z=vp(vUv).z,s=0.,w=0.;for(int i=-4;i<=4;i++){vec2 u=vUv+uDir*float(i)/uRes;float q=vp(u).z,k=exp(-float(i*i)*.09)*exp(-abs(q-z)*28./max(1.,-z*.6));s+=texture2D(tAO,u).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`,
    });
    this.mComp = new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, tAO: { value: null }, uK: { value: 1 } }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: 'uniform sampler2D tC,tAO;uniform float uK;varying vec2 vUv;void main(){vec4 c=texture2D(tC,vUv);float a=mix(1.,texture2D(tAO,vUv).r,uK);vec3 al=clamp(c.rgb,0.,1.)*.75;vec3 m=max(vec3(a),((a*(2.0404*al-.3324)+(-4.7951*al+.6417))*a+(2.7552*al+.6903))*a);gl_FragColor=vec4(c.rgb*m,1.);}' });
    this.mOut = new THREE.ShaderMaterial({
      uniforms: { tC: { value: null }, uEx: { value: 0.82 }, uVig: { value: 0.32 }, uSat: { value: 1.02 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uFade: { value: 0 }, uTime: { value: 0 }, uAb: { value: 0 } }, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: `uniform sampler2D tC;uniform float uEx,uVig,uSat,uFade,uTime,uAb;uniform vec3 uTint;varying vec2 vUv;
vec3 agx(vec3 c){mat3 I=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);mat3 O=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
mat3 A=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956);mat3 B=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
c=A*c;c=I*c;c=max(c,1e-10);c=clamp((log2(c)+12.47393)/(4.026069+12.47393),0.,1.);vec3 x=c,x2=x*x,x4=x2*x2;c=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;
c=pow(max(c,0.),vec3(1.36));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.16;c=O*c;c=pow(max(c,0.),vec3(2.2));c=B*c;return clamp(c,0.,1.);}
void main(){vec2 u=vUv;vec2 q=u-.5;vec3 c;if(uAb>0.){float k=uAb*dot(q,q);c=vec3(texture2D(tC,u+q*k).r,texture2D(tC,u).g,texture2D(tC,u-q*k).b);}else c=texture2D(tC,u).rgb;
c*=uEx*uTint;c=agx(c);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,uSat),0.);c*=1.-uVig*smoothstep(.25,.95,dot(q,q)*2.);
c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+uTime,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;c*=1.-uFade;gl_FragColor=vec4(c,1.);}`,
    });
    this.q = new FullScreenQuad(this.mAO); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.16, 0.45, 2.2); this.size(2, 2);
  }
  size(w, h) {
    if (w === this.w && h === this.h && this.samples === this._s && this.aoScale === this._as) return; this.w = w; this.h = h; this._s = this.samples; this._as = this.aoScale; [this.a, this.b, this.c, this.d].forEach((t) => t && t.dispose());
    this.a = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.samples }); this.a.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.b = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); const aw = Math.max(1, Math.round(w * this.aoScale)), ah = Math.max(1, Math.round(h * this.aoScale));
    this.c = new THREE.WebGLRenderTarget(aw, ah, { depthBuffer: false }); this.d = new THREE.WebGLRenderTarget(aw, ah, { depthBuffer: false }); this.bloom.setSize(w, h);
  }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.q.render(this.r); }
  render(scene, cam, target = null) {
    const r = this.r; r.setRenderTarget(this.a); r.clear(); r.render(scene, cam); const ip = cam.projectionMatrixInverse; let src = this.a;
    if (this.ao) {
      const U = this.mAO.uniforms; U.tDepth.value = this.a.depthTexture; U.uIP.value.copy(ip); U.uP.value.copy(cam.projectionMatrix); U.uRes.value.set(this.c.width, this.c.height); this.pass(this.mAO, this.c);
      const B = this.mBlur.uniforms; B.tDepth.value = this.a.depthTexture; B.uIP.value.copy(ip); B.uRes.value.set(this.c.width, this.c.height); B.tAO.value = this.c.texture; B.uDir.value.set(1, 0); this.pass(this.mBlur, this.d); B.tAO.value = this.d.texture; B.uDir.value.set(0, 1); this.pass(this.mBlur, this.c);
      this.mComp.uniforms.tC.value = this.a.texture; this.mComp.uniforms.tAO.value = this.c.texture; this.pass(this.mComp, this.b); src = this.b;
    }
    if (this.bloomOn) this.bloom.render(r, null, src, 0, false);
    this.mOut.uniforms.tC.value = src.texture; this.pass(this.mOut, target);
  }
}
