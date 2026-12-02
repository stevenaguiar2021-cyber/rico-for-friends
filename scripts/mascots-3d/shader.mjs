// Common GLSL for the Rico 3D mascots: SDF helpers, lighting, decals and the camera.
export const f = (n) => {
  const s = (Math.round(n * 10000) / 10000).toString()
  return s.includes('.') || s.includes('e') ? s : s + '.0'
}
export const v3 = (a) => `vec3(${a.map(f).join(',')})`
export const v2 = (a) => `vec2(${a.map(f).join(',')})`
export const hex = (h) => {
  const n = parseInt(h.slice(1), 16)
  return `srgb(vec3(${f(((n >> 16) & 255) / 255)},${f(((n >> 8) & 255) / 255)},${f((n & 255) / 255)}))`
}

export const COMMON = `
float smin(float a,float b,float k){float h=clamp(0.5+0.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 SU(vec2 a,vec2 b,float k){float h=clamp(0.5+0.5*(b.x-a.x)/k,0.,1.);return vec2(mix(b.x,a.x,h)-k*h*(1.-h),h>0.5?a.y:b.y);}
float sdSphere(vec3 p,float r){return length(p)-r;}
float sdEll(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/max(k1,1e-5);}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdRC(vec3 p,vec3 a,vec3 b,float r1,float r2){
  vec3 ba=b-a;float l2=dot(ba,ba);float rr=r1-r2;float a2=l2-rr*rr;float il2=1./l2;
  vec3 pa=p-a;float y=dot(pa,ba);float z=y-l2;vec3 xv=pa*l2-ba*y;float x2=dot(xv,xv);float y2=y*y*l2;float z2=z*z*l2;
  float k=sign(rr)*rr*rr*x2;
  if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;
  if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;
  return (sqrt(x2*a2*il2)+y*rr)*il2-r1;}
float sdEll2(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
float sdTorusXY(vec3 p,float R,float r){vec2 q=vec2(length(p.xy)-R,p.z);return length(q)-r;}
float sdCylZ(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xy),p.z))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float sdStar5(vec2 p,float r,float rf){const vec2 k1=vec2(0.809016994375,-0.587785252292);const vec2 k2=vec2(-k1.x,k1.y);
  p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0.,1.);
  float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
float scales(vec3 p,vec3 c,float n){vec3 d=normalize(p-c);float th=atan(d.z,d.x)*n/3.14159;float ph=acos(clamp(d.y,-1.,1.))*n/3.14159;
  float row=floor(ph);float off=mod(row,2.)*0.5;vec2 g=vec2(fract(th+off)-0.5,fract(ph)-0.15);return length(g*vec2(1.,1.25));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float extrude(vec3 p,float d2,float h){vec2 w=vec2(d2,abs(p.z)-h);return min(max(w.x,w.y),0.)+length(max(w,0.));}
float fuzz(vec3 p,float fr){return sin(p.x*fr+sin(p.y*7.3))*sin(p.y*fr*1.07+1.7+sin(p.z*5.1))*sin(p.z*fr*0.93+sin(p.x*6.7));}
vec3 srgb(vec3 c){return pow(c,vec3(2.2));}
float hash3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float segD(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
float lowArc(vec2 q,vec2 c,float r){vec2 d=q-c;if(d.y<0.)return abs(length(d)-r);return min(length(d-vec2(-r,0.)),length(d-vec2(r,0.)));}
float upArc(vec2 q,vec2 c,float r){vec2 d=q-c;if(d.y>0.)return abs(length(d)-r);return min(length(d-vec2(-r,0.)),length(d-vec2(r,0.)));}
float triD(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c;vec2 v0=p-a,v1=p-b,v2=p-c;
  vec2 pq0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.);vec2 pq1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.);vec2 pq2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
  float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(pq0,pq0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(pq1,pq1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(pq2,pq2),s*(v2.x*e2.y-v2.y*e2.x)));
  return -sqrt(d.x)*sign(d.y);}
`

/** Builds the whole fragment shader around one character's map() and decal() code. */
export function buildShader({ map, decal, colors, ground, glow = '', cam }) {
  return `#version 300 es
precision highp float;
out vec4 frag;
uniform vec2 uRes;
${COMMON}
${map}
vec3 nrm(vec3 p){const float h=0.0012;vec2 k=vec2(1.,-1.);
  return normalize(k.xyy*map(p+k.xyy*h).x+k.yyx*map(p+k.yyx*h).x+k.yxy*map(p+k.yxy*h).x+k.xxx*map(p+k.xxx*h).x);}
float shadow(vec3 ro,vec3 rd){float res=1.;float t=0.02;for(int i=0;i<40;i++){float h=map(ro+rd*t).x;res=min(res,10.*h/t);t+=clamp(h,0.015,0.2);if(res<0.02||t>3.)break;}return clamp(res,0.,1.);}
float occl(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<=5;i++){float h=0.025*float(i);o+=(h-map(p+n*h).x)*s;s*=0.75;}return clamp(1.-2.2*o,0.,1.);}
vec3 baseColor(float m){${colors}}
${decal}
void main(){
  vec2 uv=(gl_FragCoord.xy-0.5*uRes)/uRes.y;
  vec3 ro=${cam ?? 'vec3(0.,0.5,4.8)'};vec3 ta=vec3(0.,-0.04,0.);
  vec3 cw=normalize(ta-ro),cu=normalize(cross(cw,vec3(0.,1.,0.))),cv=cross(cu,cw);
  vec3 rd=normalize(uv.x*cu+uv.y*cv+2.3*cw);
  float t=3.0;vec2 h=vec2(1.,0.);bool hit=false;
  for(int i=0;i<200;i++){h=map(ro+rd*t);if(h.x<0.0006*t){hit=true;break;}t+=h.x*0.85;if(t>7.5)break;}
  vec3 col=vec3(0.);float alpha=0.;
  vec3 L1=normalize(vec3(-0.55,0.8,0.6)),L2=normalize(vec3(0.85,0.2,0.45)),L3=normalize(vec3(0.3,0.5,-0.85));
  if(hit){
    vec3 p=ro+rd*t;vec3 n=nrm(p);float m=h.y;
    vec3 base=baseColor(m);float gloss=0.25;float plush=0.;float emit=0.;
    decal(p,n,m,base,gloss,plush,emit);
    if(plush>0.5){float fib=hash3(floor(p*180.))*0.5+hash3(floor(p*90.+3.1))*0.5;base*=0.9+0.16*fib;n=normalize(n+0.18*(vec3(hash3(floor(p*120.)),hash3(floor(p*120.+7.)),hash3(floor(p*120.+13.)))-0.5));}
    float occ=occl(p,n);float sh=shadow(p+n*0.006,L1);
    float wrap=0.4;float d1=clamp((dot(n,L1)+wrap)/(1.+wrap),0.,1.)*mix(0.42,1.,sh);
    float d2=clamp(dot(n,L2)*0.5+0.5,0.,1.);
    float sky=0.55+0.45*n.y;
    float fres=pow(clamp(1.+dot(n,rd),0.,1.),3.);
    vec3 lin=d1*vec3(1.05,0.98,0.9)*1.25+d2*vec3(0.62,0.68,0.82)*0.32+sky*vec3(0.62,0.64,0.72)*0.5*occ;
    col=base*lin;
    col+=base*base*0.35*(1.-d1)*occ;
    float rim=fres*clamp(dot(n,L3)*0.5+0.7,0.,1.);
    col+=rim*mix(base,vec3(1.),0.55)*(0.25+0.45*plush)*occ;
    vec3 hv=normalize(L1-rd);
    col+=vec3(1.,0.97,0.92)*pow(max(dot(n,hv),0.),mix(40.,160.,gloss))*gloss*1.6*sh;
    if(m>3.5&&m<4.5){vec3 r=reflect(rd,n);col+=vec3(0.95)*smoothstep(0.35,0.75,r.y)*0.35*fres+vec3(0.08)*smoothstep(0.,0.5,r.y);}
    if(m>7.5&&m<8.5){vec3 r=reflect(rd,n);vec3 env=mix(vec3(0.25,0.18,0.1),vec3(1.2,1.1,0.95),smoothstep(-0.2,0.8,r.y));
      col=base*lin*0.35+base*env*0.9+base*pow(max(dot(n,hv),0.),90.)*2.5*sh+vec3(1.,0.95,0.8)*pow(max(dot(r,L1),0.),60.)*0.8*sh;}
    col+=base*emit;
    alpha=1.;
  } else {
    float tg=(${f(ground)}-ro.y)/rd.y;
    if(tg>0.){vec3 g=ro+rd*tg;float o=occl(g,vec3(0.,1.,0.));
      float blob=smoothstep(1.,0.,length((g.xz-vec2(0.04,0.06))/vec2(0.78,0.5)));alpha=clamp(0.26*blob*blob+0.5*(1.-o),0.,0.6);col=vec3(0.06,0.04,0.03);}
  }
  ${glow}
  col=1.-exp(-col*1.08);
  col=pow(col,vec3(1./2.2));
  frag=vec4(col,alpha);
}`
}

/** The face decals shared by every character, drawn on the body facing the camera. */
export function faceDecal(face, frame) {
  const { eyes, r, mouth, mw, blush, ink = '#241612', mouthKind = 'cat', fangs = false, brows = [] } = face
  const eyeStroke = frame === 'open' ? '' : eyes.map((e) =>
    frame === 'closed'
      ? `dk=min(dk,lowArc(q,${v2([e[0], e[1] + r * 0.18])},${f(r * 0.72)}));`
      : `dk=min(dk,upArc(q,${v2([e[0], e[1] - r * 0.3])},${f(r * 0.78)}));`).join('')
  const mx = mouth[0], my = mouth[1]
  const mouthCode =
    mouthKind === 'cat'
      ? `dk=min(dk,lowArc(q,${v2([mx - mw / 2, my])},${f(mw / 2)}));dk=min(dk,lowArc(q,${v2([mx + mw / 2, my])},${f(mw / 2)}));`
      : mouthKind === 'smile'
        ? `dk=min(dk,lowArc(q,${v2([mx, my + mw * 0.3])},${f(mw)}));`
        : ''
  const fangCode = fangs
    ? `float fg=min(triD(q,${v2([mx - mw * 0.95, my - 0.004])},${v2([mx - mw * 0.55, my - 0.004])},${v2([mx - mw * 0.75, my - 0.05])}),triD(q,${v2([mx + mw * 0.55, my - 0.004])},${v2([mx + mw * 0.95, my - 0.004])},${v2([mx + mw * 0.75, my - 0.05])}));
       if(fg<0.006){base=mix(${hex(ink)},srgb(vec3(1.,0.98,0.95)),smoothstep(0.006,0.,fg+0.006));}`
    : ''
  const blushCode = blush.map((b) => `bl=max(bl,smoothstep(1.,0.2,length((q-${v2(b)})/vec2(0.11,0.06))));`).join('')
  const browCode = brows.map(([a, b]) => `dk=min(dk,segD(q,${v2(a)},${v2(b)})-0.012);`).join('')
  return `
    float dk=1e3;float bl=0.;
    ${eyeStroke}
    ${mouthCode}
    ${blushCode}
    ${browCode}
    base=mix(base,base*0.55+srgb(vec3(1.,0.42,0.55))*0.55,bl*0.55*front);
    base=mix(base,${hex(ink)},smoothstep(0.016,0.009,dk)*front);
    ${fangCode}`
}

/** Glossy bead eyes with kawaii catch-lights. */
export function eyeMap(face, z) {
  return face.eyes.map((e, i) => `d=U(d,vec2(sdEll(p-${v3([e[0], e[1], z[i]])},${v3([face.r, face.r * 1.1, face.r * 0.62])}),4.));`).join('')
}
export function eyeDecal(face, _z, lid = 'vec3(0.)') {
  return face.eyes.map((e, i) => `{vec2 eq=(q-${v2(e)})/${f(face.r)};
      float hl=max(smoothstep(0.36,0.30,length((eq-vec2(-0.32,0.36))/vec2(1.,1.1))),smoothstep(0.16,0.11,length(eq-vec2(0.34,-0.36))));
      if(m>3.5&&m<4.5&&length(eq)<1.3){base=mix(base,vec3(1.),hl);gloss=mix(1.,0.,hl);emit=hl*1.4;
        base=mix(base,srgb(vec3(0.32,0.2,0.14)),smoothstep(0.2,0.95,-eq.y)*0.5*(1.-hl));
        ${face.angry ? `float inner=eq.x*${f(i === 0 ? 1 : -1)};float edge=eq.y-(0.62-0.62*inner);
        if(edge>0.){base=${lid};gloss=0.3;emit=0.;}else if(edge>-0.13){base=srgb(vec3(0.08,0.05,0.04));emit=0.;gloss=0.4;}` : ''}}}`).join('')
}
