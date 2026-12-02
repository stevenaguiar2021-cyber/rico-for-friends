import { f, v3, hex, faceDecal, eyeMap, eyeDecal } from './shader.mjs'

// Every Rico character shares the same eyes, light and proportions, a textured body, and one gold
// accessory that says what it does: bow tie (Chief), binoculars (Scout), brush (Designer),
// hard hat (Builder), star badge (Guard), glasses (Research).
const GOLD = hex('#e3a944')

const surfZ = (c, R, x, y) => c[2] + R[2] * Math.sqrt(Math.max(0, 1 - ((x - c[0]) / R[0]) ** 2 - ((y - c[1]) / R[1]) ** 2))

function tube(pts, r0, r1, varName = 'tb') {
  let s = ''
  for (let i = 0; i < pts.length - 1; i++) {
    const ra = r0 + (r1 - r0) * (i / (pts.length - 1))
    const rb = r0 + (r1 - r0) * ((i + 1) / (pts.length - 1))
    s += `${varName}=min(${varName},sdRC(p,${v3(pts[i])},${v3(pts[i + 1])},${f(ra)},${f(rb)}));`
  }
  return s
}

function curl(start, heading, length, turn, n = 11, dz = 0) {
  const pts = [start]
  let [x, y, z] = start
  let a = heading
  const step = length / (n - 1)
  for (let i = 1; i < n; i++) {
    const t = i / (n - 1)
    a += (turn / (n - 1)) * (0.4 + 1.6 * t)
    x += Math.cos(a) * step
    y += Math.sin(a) * step
    z += dz * step
    pts.push([x, y, z])
  }
  return pts
}

function bound(c, r, body) {
  return `if(length(p-${v3(c)})<${f(r)}){${body}}else{tb=min(tb,length(p-${v3(c)})-${f(r - 0.05)});}`
}

const decalHead = (extra) => `void decal(vec3 p,vec3 n,float m,inout vec3 base,inout float gloss,inout float plush,inout float emit){
  vec2 q=p.xy;float front=smoothstep(0.05,0.35,n.z);
  ${extra}
}`

function character({ name, ground, colors, map, face, eyeZ, bodyDecal = '', materials = '', glow = '', lid }) {
  return (frame) => {
    const eyes = frame === 'open' ? eyeMap(face, eyeZ) : ''
    const mapCode = `vec2 map(vec3 p){vec2 d=vec2(1e3,0.);float tb=1e3;${map}${eyes}return d;}`
    const decal = decalHead(`
      ${materials}
      if(m<1.5){
        ${bodyDecal}
        ${faceDecal(face, frame)}
      }
      ${frame === 'open' ? eyeDecal(face, eyeZ, lid) : ''}`)
    return { name, ground, colors, map: mapCode, decal, glow }
  }
}

const colorSwitch = (list) => list.map(([id, c], i) => `${i ? 'else ' : ''}if(m<${f(id + 0.5)})return ${c};`).join('') + 'return vec3(0.);'

/** A shaggy coat: fur that hangs in strands, plus soft clumps. */
const shag = (c, amp) => `{vec3 sq=p-${v3(c)};float a=atan(sq.x,sq.z);b+=${f(amp)}*sin(a*24.+2.6*sin(sq.y*7.))*smoothstep(0.75,-0.5,sq.y)*0.8+${f(amp * 0.6)}*fuzz(p,13.)+${f(amp * 0.25)}*fuzz(p*2.1,19.);}`
const frond = (pts) => {
  let code = tube(pts, 0.045, 0.026)
  for (let k = 0; k < 3; k++) {
    const t = 0.35 + k * 0.25
    const i = t < 0.5 ? 0 : 1, u = (t - i * 0.5) * 2
    const a = pts[i], b = pts[i + 1]
    const c = a.map((v, j) => v + (b[j] - v) * u)
    const dir = [b[0] - a[0], b[1] - a[1]]
    const L = Math.hypot(...dir)
    for (const side of [1, -1]) {
      const nx = (-dir[1] / L) * side, ny = (dir[0] / L) * side
      const tip = [c[0] + nx * 0.075 + (dir[0] / L) * 0.04, c[1] + ny * 0.075 + (dir[1] / L) * 0.04, c[2]]
      code += `tb=min(tb,sdRC(p,${v3(c)},${v3(tip)},${f(0.034 - k * 0.004)},${f(0.022 - k * 0.003)}));`
    }
  }
  return code + `tb=min(tb,sdSphere(p-${v3(pts[2])},0.04));`
}

const hat = (c, tilt = -0.1) => `{vec3 lp=p-${v3(c)};lp.xy=rot(${f(tilt)})*lp.xy;
  float dome=max(sdEll(lp,vec3(0.42,0.3,0.41)),-lp.y);float brim=sdEll(lp-vec3(0.,0.005,0.06),vec3(0.49,0.035,0.5));
  float ridge=max(sdEll(lp,vec3(0.07,0.33,0.41)),-lp.y);d=U(d,vec2(min(min(dome,brim),ridge),8.));}`
const star = (x, y, z, r = 0.12) => `{vec3 lp=p-vec3(${f(x)},${f(y)},${f(z)});lp.xz=rot(-0.3)*lp.xz;lp.yz=rot(0.35)*lp.yz;
  d=U(d,vec2(extrude(lp,sdStar5(lp.xy,${f(r)},0.5),0.018)-0.012,8.));}`
const speckle = (scale, amt, cond = 'true') => `if(${cond}){float c=hash3(floor(p*${f(scale)}));vec3 fp=fract(p*${f(scale)})-0.5;base*=1.-${f(amt)}*step(0.8,c)*smoothstep(0.32,0.22,length(fp));}`
const patch = (cx, cy, rx, ry, col) => `{float pt=smoothstep(1.,0.78,length((q-vec2(${f(cx)},${f(cy)}))/vec2(${f(rx)},${f(ry)})));base=mix(base,${hex(col)},pt*front);}`

/* Scout: Glo, a lantern sprite. The glowing gold bulb on its antenna finds things in the dark. */
const GLO_C = [0, -0.22, 0], GLO_R = [0.6, 0.56, 0.54]
const gloFace = { eyes: [[-0.2, -0.17], [0.2, -0.17]], r: 0.155, mouth: [0, -0.37], mw: 0.068, blush: [[-0.39, -0.32], [0.39, -0.32]] }
const gloAntenna = [[0.04, 0.44, -0.02], [0.14, 0.66, 0.04], [0.32, 0.78, 0.12], [0.44, 0.7, 0.2]]
const glo = character({
  name: 'glo', ground: -0.86,
  colors: colorSwitch([[1, hex('#47c2ab')], [2, hex('#2f9b88')], [4, hex('#120c09')], [6, hex('#ffd36a')]]),
  map: `{float b=smin(sdEll(p-${v3(GLO_C)},${v3(GLO_R)}),sdRC(p,vec3(0.,0.05,0.),vec3(0.03,0.44,-0.02),0.4,0.05),0.16);
    tb=1e3;${tube(gloAntenna, 0.05, 0.032)}b=smin(b,tb,0.03);
    for(int i=0;i<2;i++){float s=i==0?-1.:1.;b=smin(b,sdRC(p,vec3(s*0.34,0.02,-0.04),vec3(s*0.5,0.28,-0.08),0.12,0.035),0.06);}
    d=U(d,vec2(b,1.));
    d=U(d,vec2(sdSphere(p-vec3(0.45,0.6,0.22),0.1),6.));
    for(int i=0;i<2;i++){float s=i==0?-1.:1.;
      d=U(d,vec2(sdEll(p-vec3(s*0.52,-0.38,0.2),vec3(0.1,0.13,0.1)),2.));
      d=U(d,vec2(sdEll(p-vec3(s*0.2,-0.76,0.2),vec3(0.13,0.08,0.14)),2.));}}`,
  face: gloFace,
  eyeZ: gloFace.eyes.map(([x, y]) => surfZ(GLO_C, GLO_R, x, y) - 0.03),
  materials: `if(m<1.5){gloss=0.5;} if(m>1.5&&m<2.5){gloss=0.45;} if(m>5.5&&m<6.5){emit=2.6;gloss=0.9;}`,
  bodyDecal: `${patch(0, -0.38, 0.4, 0.3, '#dbf5ef')}
    if(p.y>0.0){vec3 cp=p*16.;float hh=hash3(floor(cp));vec3 fp=fract(cp)-0.5;base=mix(base,${hex('#e9fffa')},step(0.86,hh)*smoothstep(0.26,0.16,length(fp))*0.8);}`,
  glow: `{vec3 bc=vec3(0.45,0.6,0.22);float tc=dot(bc-ro,rd);float dd=length(ro+rd*max(tc,0.)-bc);
    float g=exp(-dd*dd*70.)*0.9;if(!hit||t>tc){col+=srgb(vec3(1.,0.84,0.38))*g;alpha=max(alpha,g*0.9);}}`,
})

/* Designer: Kami, a rainbow chameleon with a gold paintbrush. */
const KA_C = [-0.05, -0.12, 0.03], KA_R = [0.58, 0.54, 0.5]
const kaFace = { eyes: [[-0.24, -0.1], [0.14, -0.1]], r: 0.15, mouth: [-0.05, -0.31], mw: 0.12, blush: [[-0.43, -0.25], [0.33, -0.25]], mouthKind: 'smile' }
const kaTail = curl([0.4, -0.5, 0.02], -0.2, 0.95, 5.6, 16)
const kami = character({
  name: 'kami', ground: -0.84,
  colors: colorSwitch([[1, hex('#f4a3c6')], [2, hex('#9a86e8')], [4, hex('#120c09')], [7, hex('#4fc4e0')], [8, GOLD]]),
  map: `{float b=sdEll(p-${v3(KA_C)},${v3(KA_R)});
    b=smin(b,sdEll(p-vec3(-0.05,0.36,-0.1),vec3(0.08,0.26,0.36)),0.08);
    tb=1e3;${tube(kaTail, 0.14, 0.04)}b=smin(b,tb,0.05);
    for(int i=0;i<2;i++){float s=i==0?-1.:1.;b=smin(b,sdEll(p-vec3(-0.05+s*0.27,-0.66,0.18),vec3(0.13,0.08,0.13)),0.04);}
    d=U(d,vec2(b,1.));
    d=U(d,vec2(sdEll(p-vec3(-0.56,-0.36,0.26),vec3(0.1,0.12,0.1)),1.));
    d=U(d,vec2(sdCap(p,vec3(-0.6,-0.5,0.3),vec3(-0.76,0.0,0.26),0.026),8.));
    d=U(d,vec2(sdRC(p,vec3(-0.76,0.0,0.26),vec3(-0.81,0.14,0.25),0.036,0.012),7.));}`,
  face: kaFace,
  eyeZ: kaFace.eyes.map(([x, y]) => surfZ(KA_C, KA_R, x, y) - 0.03),
  materials: `if(m<1.5){gloss=0.45;float sc=scales(p,vec3(-0.05,-0.12,0.03),28.);base*=0.92+0.08*smoothstep(0.25,0.5,sc);}`,
  bodyDecal: `base=mix(${hex('#7fd6c8')},${hex('#a998ef')},smoothstep(-0.75,-0.25,p.y));base=mix(base,${hex('#f4a3c6')},smoothstep(-0.25,0.25,p.y));
    float sc=scales(p,vec3(-0.05,-0.12,0.03),28.);base*=0.92+0.08*smoothstep(0.25,0.5,sc);`,
})

/* Builder: Bolt, a beaver in a gold hard hat. */
const BO_C = [0, -0.14, 0], BO_R = [0.6, 0.66, 0.54]
const boFace = { eyes: [[-0.2, 0.06], [0.2, 0.06]], r: 0.14, mouth: [0, -0.4], mw: 0.06, blush: [[-0.39, -0.12], [0.39, -0.12]], mouthKind: 'none' }
const boFront = (x, y) => surfZ(BO_C, BO_R, x, y)
const bolt = character({
  name: 'bolt', ground: -0.92,
  colors: colorSwitch([[1, hex('#c2875a')], [2, hex('#8b5a36')], [4, hex('#120c09')], [5, hex('#3a2418')], [7, hex('#f3e0c8')], [8, hex('#f2be45')], [9, hex('#fffaf2')]]),
  map: `{float b=sdEll(p-${v3(BO_C)},${v3(BO_R)});b+=0.006*fuzz(p,16.);d=U(d,vec2(b,1.));
    for(int i=0;i<2;i++){float s=i==0?-1.:1.;d=U(d,vec2(sdSphere(p-vec3(s*0.42,0.36,-0.04),0.1),2.));
      d=U(d,vec2(sdEll(p-vec3(s*0.5,-0.42,0.22),vec3(0.1,0.13,0.1)),2.));
      d=U(d,vec2(sdEll(p-vec3(s*0.23,-0.84,0.16),vec3(0.17,0.08,0.21)),2.));}
    d=U(d,vec2(sdEll(p-vec3(0.,-0.22,${f(boFront(0, -0.22) - 0.08)}),vec3(0.25,0.16,0.15)),7.));
    d=U(d,vec2(sdEll(p-vec3(0.,-0.15,${f(boFront(0, -0.15) + 0.05)}),vec3(0.075,0.05,0.045)),5.));
    for(int i=0;i<2;i++){float s=i==0?-1.:1.;d=U(d,vec2(sdEll(p-vec3(s*0.034,-0.37,${f(boFront(0, -0.37) + 0.01)}),vec3(0.03,0.05,0.02))-0.004,9.));}
    {vec3 lp=p-vec3(0.12,-0.72,-0.42);lp.xz=rot(0.5)*lp.xz;lp.yz=rot(-0.25)*lp.yz;d=U(d,vec2(sdEll(lp,vec3(0.27,0.05,0.36)),2.));}
    ${hat([0, 0.44, 0])}}`,
  face: boFace,
  eyeZ: boFace.eyes.map(([x, y]) => boFront(x, y) - 0.03),
  materials: `if(m<1.5){plush=0.6;gloss=0.12;} if(m>1.5&&m<2.5){gloss=0.2;if(p.z<-0.25){vec2 hq=p.xz*24.;base*=0.86+0.14*step(0.5,fract(hq.x+hq.y))*step(0.5,fract(hq.x-hq.y));}}
    if(m>6.5&&m<7.5){gloss=0.2;} if(m>8.5&&m<9.5){gloss=0.6;}`,
  bodyDecal: `${patch(0, -0.42, 0.34, 0.26, '#eccfae')}`,
})

/* Guard: Spike, a grumpy-cute hedgehog with a gold star badge. */
const SP_C = [0, -0.16, 0], SP_R = [0.6, 0.58, 0.54]
const spFace = {
  eyes: [[-0.19, -0.07], [0.19, -0.07]], r: 0.14, mouth: [0, -0.36], mw: 0.06, blush: [[-0.37, -0.24], [0.37, -0.24]], angry: true,
  brows: [[[-0.33, 0.11], [-0.1, 0.05]], [[0.1, 0.05], [0.33, 0.11]]],
}
const spFront = (x, y) => surfZ(SP_C, SP_R, x, y)
const spines = (() => {
  let s = ''
  let k = 0
  for (let i = 0; i < 9; i++) {
    const phi = 0.15 + (i / 8) * 2.3
    const ring = 5 + Math.round(Math.sin(phi) * 7)
    for (let j = 0; j < ring; j++) {
      const th = (j / ring) * Math.PI * 2 + i * 0.37
      const dir = [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)]
      if (dir[2] > 0.25 && dir[1] < 0.75) continue
      const a = dir.map((v, n) => SP_C[n] + v * SP_R[n] * 0.82)
      const b = dir.map((v, n) => SP_C[n] + v * (SP_R[n] + 0.2))
      s += `tb=min(tb,sdRC(p,${v3(a)},${v3(b)},0.075,0.012));`
      k++
    }
  }
  return s
})()
const spike = character({
  name: 'spike', ground: -0.86,
  colors: colorSwitch([[1, hex('#f2dcc0')], [2, hex('#55607a')], [4, hex('#120c09')], [5, hex('#2a1d18')], [8, GOLD]]),
  lid: hex('#f2dcc0'),
  map: `{d=U(d,vec2(sdEll(p-${v3(SP_C)},${v3(SP_R)}),1.));
    tb=1e3;${bound(SP_C, 0.95, spines)}d=SU(d,vec2(tb,2.),0.04);
    d=U(d,vec2(sdEll(p-vec3(0.,-0.22,${f(spFront(0, -0.22) + 0.01)}),vec3(0.06,0.045,0.045)),5.));
    for(int i=0;i<2;i++){float s=i==0?-1.:1.;
      d=U(d,vec2(sdEll(p-vec3(s*0.48,-0.42,0.22),vec3(0.09,0.12,0.09)),1.));
      d=U(d,vec2(sdEll(p-vec3(s*0.2,-0.78,0.18),vec3(0.13,0.08,0.14)),1.));}
    ${star(0.28, -0.5, spFront(0.28, -0.5))}}`,
  face: spFace,
  eyeZ: spFace.eyes.map(([x, y]) => spFront(x, y) - 0.03),
  materials: `if(m<1.5){gloss=0.35;} if(m>1.5&&m<2.5){gloss=0.4;base=mix(base,${hex('#c9d0de')},smoothstep(0.62,0.82,length(p-${v3(SP_C)})));}`,
  bodyDecal: `${speckle(18, 0.12, 'p.y>0.15')}`,
})

/* Research: Lux, an axolotl in gold glasses. */
const LU_C = [0, -0.12, 0.03], LU_R = [0.62, 0.5, 0.5]
const luFace = { eyes: [[-0.2, -0.12], [0.2, -0.12]], r: 0.14, mouth: [0, -0.31], mw: 0.16, blush: [[-0.42, -0.26], [0.42, -0.26]], mouthKind: 'smile' }
const luFront = (x, y) => surfZ(LU_C, LU_R, x, y)
const luFronds = []
for (const s of [-1, 1]) {
  const X = (x) => s * x
  luFronds.push(
    [[X(0.42), 0.16, -0.02], [X(0.6), 0.34, -0.06], [X(0.8), 0.44, -0.08]],
    [[X(0.5), -0.02, -0.02], [X(0.7), 0.02, -0.06], [X(0.9), 0.06, -0.08]],
    [[X(0.28), 0.3, -0.04], [X(0.36), 0.5, -0.08], [X(0.46), 0.68, -0.1]],
  )
}
const luGlassZ = luFace.eyes.map(([x, y]) => luFront(x, y) + 0.035)
const luGlasses = luFace.eyes.map(([x, y], i) => `g=min(g,sdTorusXY(p-vec3(${f(x)},${f(y)},${f(luGlassZ[i])}),0.19,0.021));`).join('') +
  `g=min(g,sdCap(p,vec3(-0.01,-0.08,${f(luGlassZ[0] + 0.012)}),vec3(0.01,-0.08,${f(luGlassZ[1] + 0.012)}),0.018));` +
  `g=min(g,sdCap(p,vec3(-0.39,-0.09,${f(luGlassZ[0] - 0.02)}),vec3(-0.6,-0.06,-0.06),0.016));` +
  `g=min(g,sdCap(p,vec3(0.39,-0.09,${f(luGlassZ[1] - 0.02)}),vec3(0.6,-0.06,-0.06),0.016));`
const lux = character({
  name: 'lux', ground: -0.84,
  colors: colorSwitch([[1, hex('#ff9fc2')], [2, hex('#ea5d8a')], [4, hex('#120c09')], [8, GOLD]]),
  map: `{float hd=sdEll(p-${v3(LU_C)},${v3(LU_R)});float bd=sdEll(p-vec3(0.12,-0.5,-0.2),vec3(0.36,0.25,0.27));
    tb=1e3;${tube([[0.4, -0.55, -0.25], [0.62, -0.5, -0.3], [0.78, -0.38, -0.3]], 0.12, 0.03)}
    float lg=min(min(sdEll(p-vec3(-0.28,-0.58,0.22),vec3(0.1,0.08,0.1)),sdEll(p-vec3(0.28,-0.58,0.22),vec3(0.1,0.08,0.1))),sdEll(p-vec3(0.36,-0.7,-0.1),vec3(0.1,0.07,0.1)));
    d=U(d,vec2(smin(smin(smin(hd,bd,0.08),tb,0.05),lg,0.04),1.));
    tb=1e3;${bound([0, 0.3, -0.05], 1.0, luFronds.map(frond).join(''))}d=SU(d,vec2(tb,2.),0.025);
    float g=1e3;${luGlasses}d=U(d,vec2(g,8.));}`,
  face: luFace,
  eyeZ: luFace.eyes.map(([x, y]) => luFront(x, y) - 0.03),
  materials: `if(m<1.5){gloss=0.5;} if(m>1.5&&m<2.5){gloss=0.35;}`,
  bodyDecal: `${speckle(15, 0.14, 'p.y>0.05')}
    {vec2 fq=q*30.;float fr=hash3(vec3(floor(fq),5.));vec2 ff=fract(fq)-0.5;
     float zone=max(smoothstep(0.13,0.05,length(q-vec2(-0.42,-0.2))),smoothstep(0.13,0.05,length(q-vec2(0.42,-0.2))));
     base=mix(base,${hex('#d9577f')},step(0.68,fr)*smoothstep(0.32,0.2,length(ff))*zone*0.7);}`,
})

const CREW = { glo, kami, bolt, spike, lux }

/* Chief: Rico, a friendly grown-up Bigfoot with Rico's brows and beard. */
const RI_H = [0, 0.24, 0.02], RI_HR = [0.44, 0.4, 0.4]
const riFace = { eyes: [[-0.16, 0.27], [0.16, 0.27]], r: 0.115, mouth: [0, 0.07], mw: 0.05, blush: [[-0.3, 0.14], [0.3, 0.14]], mouthKind: 'none' }
const riFront = (x, y) => surfZ(RI_H, RI_HR, x, y)
const rico = character({
  name: 'rico', ground: -0.9,
  colors: colorSwitch([[1, hex('#a3795c')], [2, hex('#7b5640')], [4, hex('#120c09')], [5, hex('#3a2418')], [8, GOLD]]),
  map: `{float b=smin(sdEll(p-${v3(RI_H)},${v3(RI_HR)}),sdEll(p-vec3(0.,-0.36,-0.02),vec3(0.46,0.46,0.38)),0.14);
    b=smin(b,sdRC(p,vec3(-0.38,-0.1,0.02),vec3(-0.52,-0.5,0.12),0.12,0.1),0.05);
    b=smin(b,sdRC(p,vec3(0.38,-0.1,0.02),vec3(0.64,0.22,0.1),0.12,0.1),0.05);
    b=smin(b,sdSphere(p-vec3(0.68,0.3,0.12),0.11),0.04);
    for(int i=0;i<2;i++){float s=i==0?-1.:1.;b=smin(b,sdSphere(p-vec3(s*0.45,0.24,-0.02),0.075),0.03);}
    ${shag([0, -0.2, 0], 0.01)}d=U(d,vec2(b,1.));
    float br=min(sdCap(p,vec3(-0.27,0.39,${f(riFront(-0.27, 0.39) - 0.02)}),vec3(-0.07,0.42,${f(riFront(-0.07, 0.42) - 0.015)}),0.032),
                 sdCap(p,vec3(0.27,0.39,${f(riFront(0.27, 0.39) - 0.02)}),vec3(0.07,0.42,${f(riFront(0.07, 0.42) - 0.015)}),0.032));
    d=U(d,vec2(br,2.));
    {float bd=sdEll(p-vec3(0.,-0.06,${f(riFront(0, -0.02) - 0.08)}),vec3(0.24,0.15,0.13))+0.008*fuzz(p,26.);d=U(d,vec2(bd,2.));}
    d=U(d,vec2(sdEll(p-vec3(0.,0.15,${f(riFront(0, 0.15) + 0.005)}),vec3(0.05,0.036,0.035)),5.));
    for(int i=0;i<2;i++){float s=i==0?-1.:1.;d=U(d,vec2(sdEll(p-vec3(s*0.22,-0.86,0.12),vec3(0.17,0.08,0.21)),2.));}}`,
  face: riFace,
  eyeZ: riFace.eyes.map(([x, y]) => riFront(x, y) - 0.025),
  materials: `if(m<2.5){plush=0.75;gloss=0.08;}`,
  bodyDecal: `float mk=min(min(length((q-vec2(-0.155,0.27))/vec2(0.17,0.16)),length((q-vec2(0.155,0.27))/vec2(0.17,0.16))),length((q-vec2(0.,0.12))/vec2(0.2,0.12)));
    base=mix(base,${hex('#f0d8c2')},smoothstep(1.,0.86,mk)*front);
    {vec2 mq=q-vec2(0.,0.075);float din=length(mq/vec2(0.1,0.065));
     if(mq.y<0.008&&din<1.&&front>0.5){base=${hex('#3a1517')};if(mq.y>-0.02)base=srgb(vec3(1.,0.98,0.95));if(length((mq-vec2(0.,-0.05))/vec2(0.06,0.03))<1.)base=${hex('#ff7f97')};gloss=0.5;}}`,
})

export const CHARACTERS = { rico, ...CREW }
