import { fur, num, ring, sample, seeded, smooth, tube, type Pt } from './geometry'

export const RICO_CHARACTER_IDS = ['cursor', 'glo', 'kami', 'bolt', 'spike', 'lux', 'nessie', 'chupacrab', 'wendigo-whisper', 'gloomgazer', 'krakenling', 'lake-beastling', 'flatwoods-jelly'] as const
export type RicoCharacterId = (typeof RICO_CHARACTER_IDS)[number]

export const isRicoCharacter = (id: unknown): id is RicoCharacterId =>
  typeof id === 'string' && (RICO_CHARACTER_IDS as readonly string[]).includes(id)

export type EyePose = 'open' | 'wide' | 'star' | 'happy' | 'closed' | 'sleepy' | 'squint' | 'angry' | 'sad' | 'wink'
export type MouthPose = 'cat' | 'smile' | 'grin' | 'o' | 'o-small' | 'flat' | 'flat-small' | 'frown' | 'wavy' | 'side' | 'tongue' | 'small'
export type Extra = 'zzz' | 'dots' | 'sparkles' | 'sweat' | 'alert'
export type BodyMotion = 'rest' | 'breathe' | 'bounce' | 'tilt' | 'wiggle' | 'shake' | 'sleep' | 'pop'

export type Pose = {
  eyes: EyePose
  mouth: MouthPose
  motion: BodyMotion
  gaze?: Pt
  scan?: boolean
  blush?: number
  extra?: Extra
}

export type Palette = { light: string; base: string; shade: string; ink: string; belly: string; accent: string }

function mix(a: string, b: string, t: number): string {
  const pa = Number.parseInt(a.slice(1), 16)
  const pb = Number.parseInt(b.slice(1), 16)
  const ch = (s: number) => Math.round(((pa >> s) & 255) + ((((pb >> s) & 255) - ((pa >> s) & 255)) * t))
  return '#' + [ch(16), ch(8), ch(0)].map((v) => v.toString(16).padStart(2, '0')).join('')
}

export const SQUISHFOOT_FUR = '#a3795c'

export function paletteFrom(color: string, accent = '#ff9ec0'): Palette {
  const base = color
  return {
    light: mix(base, '#ffffff', 0.5),
    base,
    shade: mix(base, '#1a1220', 0.2),
    ink: mix(base, '#1f1410', 0.64),
    belly: mix(base, '#fff7ee', 0.66),
    accent,
  }
}

/** Bot colours are tuned for text on white; the mascots wear them a step softer, like a coloured flash. */
export const softBody = (hex: string) => mix(hex, '#ffffff', 0.18)

type Face = { eyes: [Pt, Pt]; r: number; mouth: Pt; mouthW: number; blush: [Pt, Pt]; lid: 'base' | 'belly'; mouthStyle?: 'fangs' | 'teeth' }

type Character = {
  face: Face
  ground: number
  scale?: number
  draw: (p: Palette, id: string) => { back: string; body: string; front: string }
}

const outline = (p: Palette, w = 3) => `stroke="${p.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
const shine = (id: string, cx: number, cy: number, rx: number, ry: number, rot = -20) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="url(#${id}-shine)"/>`

function speckles(p: Palette, seed: number, count: number, inside: (x: number, y: number) => boolean, box: [number, number, number, number]): string {
  const rnd = seeded(seed)
  let out = ''
  let placed = 0
  for (let tries = 0; placed < count && tries < count * 40; tries++) {
    const x = box[0] + rnd() * (box[2] - box[0])
    const y = box[1] + rnd() * (box[3] - box[1])
    if (!inside(x, y)) continue
    const r = 1.3 + rnd() * 1.5
    out += `<circle cx="${num(x)}" cy="${num(y)}" r="${num(r)}"/>`
    placed++
  }
  return `<g fill="${p.ink}" opacity="0.2">${out}</g>`
}

/** Little fin points along one side of a guide curve. */
function ridge(guide: Pt[], count: number, size: number, side: 1 | -1, from = 0.15, to = 0.85): string {
  const pts = sample(guide, 60)
  let d = ''
  for (let k = 0; k < count; k++) {
    const t = from + ((to - from) * k) / Math.max(1, count - 1)
    const i = Math.round(t * (pts.length - 1))
    const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)]
    const dx = b[0] - a[0], dy = b[1] - a[1]
    const l = Math.hypot(dx, dy) || 1
    const nx = (-dy / l) * side, ny = (dx / l) * side
    const s = size * (1 - Math.abs(t - 0.45) * 0.8)
    const c = pts[i]
    const base0: Pt = [c[0] - (dx / l) * s * 0.7, c[1] - (dy / l) * s * 0.7]
    const base1: Pt = [c[0] + (dx / l) * s * 0.7, c[1] + (dy / l) * s * 0.7]
    const tip: Pt = [c[0] + nx * s * 1.4 + (dx / l) * s * 0.5, c[1] + ny * s * 1.4 + (dy / l) * s * 0.5]
    d += `M${num(base0[0])} ${num(base0[1])}Q${num(c[0] + nx * s)} ${num(c[1] + ny * s)} ${num(tip[0])} ${num(tip[1])}Q${num(base1[0] + nx * s * 0.3)} ${num(base1[1] + ny * s * 0.3)} ${num(base1[0])} ${num(base1[1])}Z`
  }
  return d
}

/** An axolotl gill frond: a tapered stem with leaflets, outlined as one silhouette. */
function frond(guide: Pt[], fill: string, ink: string): string {
  const pts = sample(guide, 40)
  const shapes: string[] = [`<path d="${tube(guide, 7, 3.5)}"/>`]
  const dirAt = (i: number): Pt => {
    const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  }
  for (let k = 0; k < 4; k++) {
    const t = 0.3 + k * 0.17
    const i = Math.round(t * (pts.length - 1))
    const [dx, dy] = dirAt(i)
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI
    for (const side of [1, -1]) {
      const off = 5.5 - t * 2
      const cx = pts[i][0] - dy * side * off + dx * 2
      const cy = pts[i][1] + dx * side * off + dy * 2
      const rx = 7.5 * (1 - t * 0.35)
      const ry = 3.8 * (1 - t * 0.25)
      shapes.push(`<ellipse cx="${num(cx)}" cy="${num(cy)}" rx="${num(rx)}" ry="${num(ry)}" transform="rotate(${num(ang + side * 48)} ${num(cx)} ${num(cy)})"/>`)
    }
  }
  const tip = pts[pts.length - 1]
  const [tx, ty] = dirAt(pts.length - 1)
  shapes.push(`<ellipse cx="${num(tip[0])}" cy="${num(tip[1])}" rx="6" ry="4" transform="rotate(${num((Math.atan2(ty, tx) * 180) / Math.PI)} ${num(tip[0])} ${num(tip[1])})"/>`)
  const all = shapes.join('')
  return `<g fill="${ink}" stroke="${ink}" stroke-width="4.6" stroke-linejoin="round">${all}</g><g fill="${fill}">${all}</g>`
}

const squishfoot: Character = {
  face: { eyes: [[79, 99], [121, 99]], r: 15, mouth: [100, 119], mouthW: 7, blush: [[62, 115], [138, 115]], lid: 'belly', mouthStyle: 'fangs' },
  ground: 188,
  draw: (p, id) => {
    const rnd = seeded(7)
    const base = ring(100, 110, 36, (th) => [67 + 9 * Math.sin(th), 74 + 2 * -Math.sin(th)])
    const body = fur(base, (_i, x, y) => {
      const crest = y < 52 ? 7 + (1 - Math.abs(x - 100) / 40) * 9 : 0
      return 4.5 + rnd() * 2.5 + Math.max(0, crest)
    }, 0.25)
    const armL = fur(ring(38, 140, 16, () => [10.5, 26]), () => 3, 0.2)
    const marks = (() => {
      const r2 = seeded(21)
      let d = ''
      for (let k = 0; k < 26; k++) {
        const th = r2() * Math.PI * 2
        const rr = 0.55 + r2() * 0.38
        const x = 100 + Math.cos(th) * 62 * rr
        const y = 112 + Math.sin(th) * 68 * rr
        if (Math.hypot((x - 100) / 50, (y - 102) / 42) < 1.05) continue
        d += `M${num(x)} ${num(y)}q${num(1.5 + r2())} ${num(3 + r2() * 2)} ${num(-0.5)} ${num(6 + r2() * 2)}`
      }
      return d
    })()
    const foot = (x: number) =>
      `<ellipse cx="${x}" cy="180" rx="19" ry="10" fill="url(#${id}-shade)" ${outline(p)}/>` +
      `<path d="M${x - 8} 186v-5M${x} 188v-6M${x + 8} 186v-5" stroke="${p.ink}" stroke-width="2" stroke-linecap="round" opacity="0.55"/>`
    return {
      back: foot(76) + foot(124),
      body:
        `<path d="${body}" fill="url(#${id}-body)" ${outline(p)}/>` +
        `<ellipse cx="100" cy="103" rx="49" ry="41" fill="url(#${id}-patch)"/>` +
        `<path d="${marks}" stroke="${p.ink}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.28"/>` +
        shine(id, 74, 54, 22, 11),
      front:
        `<g class="rm-swing" style="transform-origin:44px 118px"><path d="${armL}" transform="rotate(8 38 140)" fill="url(#${id}-body)" ${outline(p)}/></g>` +
        `<g class="rm-swing rm-delay" style="transform-origin:156px 118px"><path d="${armL}" transform="translate(200 0) scale(-1 1) rotate(8 38 140)" fill="url(#${id}-body)" ${outline(p)}/></g>`,
    }
  },
}

const nessie: Character = {
  face: { eyes: [[70, 108], [111, 108]], r: 15, mouth: [90.5, 126], mouthW: 7, blush: [[54, 123], [127, 123]], lid: 'base' },
  ground: 186,
  draw: (p, id) => {
    const tailGuide: Pt[] = [[136, 156], [166, 154], [186, 134], [186, 110], [174, 102], [166, 112], [172, 120]]
    const tail = tube(tailGuide, 32, 7, 26)
    const fins = ridge(tailGuide.slice(0, 5), 4, 6, -1, 0.2, 0.95)
    const gill = mix(p.base, p.accent, 0.5)
    const gillInk = mix(gill, '#1f1410', 0.55)
    const fr = (g: Pt[], _w: number) => frond(g, gill, gillInk)
    const head = smooth(ring(90, 106, 32, (th) => [61 + 4 * Math.sin(th), 51]))
    const leg = (x: number, y: number) =>
      `<ellipse cx="${x}" cy="${y}" rx="11" ry="9" fill="url(#${id}-body)" ${outline(p)}/><path d="M${x - 5} ${y + 6}v-3M${x} ${y + 7}v-3M${x + 5} ${y + 6}v-3" stroke="${p.ink}" stroke-width="1.8" stroke-linecap="round" opacity="0.5"/>`
    const inHead = (x: number, y: number) => Math.hypot((x - 90) / 58, (y - 106) / 48) < 0.95 && Math.hypot((x - 90) / 40, (y - 118) / 22) > 1
    return {
      back:
        `<g class="rm-swish" style="transform-origin:140px 150px"><path d="${fins}" fill="${p.shade}" ${outline(p, 2.4)}/><path d="${tail}" fill="url(#${id}-body)" ${outline(p)}/></g>` +
        `<ellipse cx="128" cy="150" rx="44" ry="29" fill="url(#${id}-body)" ${outline(p)}/>` +
        leg(150, 174) +
        `<g class="rm-flutter" style="transform-origin:58px 82px">${fr([[56, 76], [38, 62], [16, 50]], 15)}${fr([[50, 92], [28, 90], [8, 86]], 14)}${fr([[64, 64], [56, 44], [46, 22]], 14)}</g>` +
        `<g class="rm-flutter rm-delay" style="transform-origin:122px 82px">${fr([[124, 76], [142, 62], [164, 50]], 15)}${fr([[130, 92], [152, 90], [172, 86]], 14)}${fr([[116, 64], [124, 44], [134, 22]], 14)}</g>`,
      body:
        `<path d="${head}" fill="url(#${id}-body)" ${outline(p)}/>` +
        speckles(p, 3, 14, inHead, [34, 58, 148, 152]) +
        shine(id, 66, 72, 24, 12),
      front: leg(66, 162) + leg(106, 164),
    }
  },
}

const lakeBeastling: Character = {
  face: { eyes: [[71, 76], [107, 76]], r: 14, mouth: [89, 96], mouthW: 8, blush: [[56, 91], [122, 91]], lid: 'base' },
  ground: 190,
  draw: (p, id) => {
    const tail = tube([[166, 160], [186, 162], [198, 150]], 26, 5)
    const neck = tube([[108, 160], [96, 132], [90, 104]], 46, 40)
    const head = smooth(ring(89, 76, 30, (th) => [50 + 3 * Math.sin(th), 43]))
    const bodyD = smooth(ring(124, 154, 30, (th) => [61, 31 + 3 * Math.sin(th)]))
    const flipper = (cx: number, cy: number, rot: number) =>
      `<path d="M0 0C10 -6 34 -2 40 10C36 18 14 16 0 8Z" transform="translate(${cx} ${cy}) rotate(${rot})" fill="url(#${id}-shade)" ${outline(p)}/>`
    const spots = [[124, 136, 7], [146, 141, 6], [104, 143, 5], [164, 152, 5], [136, 128, 4], [158, 132, 3.5]]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.light}" stroke="${p.ink}" stroke-width="1.8" opacity="0.9"/>`).join('')
    return {
      back:
        `<g class="rm-swish" style="transform-origin:170px 158px"><path d="${tail}" fill="url(#${id}-body)" ${outline(p)}/></g>` +
        flipper(150, 176, 24),
      body:
        `<clipPath id="${id}-bc"><path d="${bodyD}"/></clipPath>` +
        `<path d="${bodyD}" fill="url(#${id}-body)" ${outline(p)}/>` +
        `<g clip-path="url(#${id}-bc)"><ellipse cx="118" cy="182" rx="62" ry="15" fill="${p.belly}" opacity="0.85"/></g>` +
        spots +
        `<path d="${neck}" fill="url(#${id}-body)" ${outline(p)}/>` +
        `<path d="${head}" fill="url(#${id}-body)" ${outline(p)}/>` +
        `<path d="M76 116Q90 122 104 116" stroke="${p.ink}" stroke-width="2" fill="none" opacity="0.25" stroke-linecap="round"/>` +
        shine(id, 70, 48, 22, 10),
      front: `<g class="rm-swing" style="transform-origin:96px 168px">${flipper(96, 166, 140)}</g>`,
    }
  },
}

const flatwoodsJelly: Character = {
  face: { eyes: [[79, 104], [121, 104]], r: 16, mouth: [100, 124], mouthW: 7, blush: [[60, 121], [140, 121]], lid: 'base' },
  ground: 192,
  draw: (p, id) => {
    const tentacles: Pt[][] = [
      [[64, 128], [50, 148], [34, 158], [26, 174], [36, 184], [44, 174]],
      [[82, 134], [76, 158], [66, 176], [70, 190], [82, 186]],
      [[100, 138], [98, 164], [92, 182], [100, 192], [108, 184]],
      [[118, 134], [124, 158], [134, 176], [130, 190], [118, 186]],
      [[136, 128], [150, 148], [166, 158], [174, 174], [164, 184], [156, 174]],
    ]
    const tent = tentacles.map((g) => `<path d="${tube(g, 15, 5, 24)}" fill="url(#${id}-body)" ${outline(p)}/>`).join('')
    const head = smooth([[100, 13], [112, 22], [136, 50], [156, 84], [160, 112], [146, 134], [100, 142], [54, 134], [40, 112], [44, 84], [64, 50], [88, 22]])
    return {
      back: `<g class="rm-sway" style="transform-origin:100px 132px">${tent}</g>`,
      body:
        `<path d="${head}" fill="url(#${id}-body)" ${outline(p)}/>` +
        `<path d="M70 62Q100 52 130 62" stroke="${p.ink}" stroke-width="2" fill="none" opacity="0.18" stroke-linecap="round"/>` +
        shine(id, 78, 56, 18, 10, -35),
      front: '',
    }
  },
}

function grinTeeth(p: Palette, cx: number, cy: number, w: number, open: number): string {
  const top = (t: number): Pt => {
    const x = cx - w + 2 * w * t
    return [x, cy + 4 * t * (1 - t) * (open * 0.25)]
  }
  const bot = (t: number): Pt => {
    const x = cx - w + 2 * w * t
    return [x, cy + 4 * t * (1 - t) * open]
  }
  const lips = `M${cx - w} ${cy}Q${cx} ${cy + open * 0.5} ${cx + w} ${cy}Q${cx} ${cy + open * 2} ${cx - w} ${cy}Z`
  let teeth = ''
  const n = 7
  for (let k = 0; k < n; k++) {
    const a = top(0.08 + (k / n) * 0.84), b = top(0.08 + ((k + 1) / n) * 0.84)
    teeth += `M${num(a[0])} ${num(a[1])}L${num((a[0] + b[0]) / 2)} ${num((a[1] + b[1]) / 2 + w * 0.2)}L${num(b[0])} ${num(b[1])}Z`
  }
  for (let k = 0; k < n - 2; k++) {
    const a = bot(0.18 + (k / (n - 2)) * 0.64), b = bot(0.18 + ((k + 1) / (n - 2)) * 0.64)
    teeth += `M${num(a[0])} ${num(a[1])}L${num((a[0] + b[0]) / 2)} ${num((a[1] + b[1]) / 2 - w * 0.17)}L${num(b[0])} ${num(b[1])}Z`
  }
  return `<path d="${lips}" fill="#2b1418" ${outline(p, 2.6)}/><path d="${teeth}" fill="#fffaf2" stroke="${p.ink}" stroke-width="1" stroke-linejoin="round"/>`
}

const gloomgazer: Character = {
  face: { eyes: [[75, 104], [117, 104]], r: 16, mouth: [96, 130], mouthW: 30, blush: [[56, 124], [136, 124]], lid: 'base', mouthStyle: 'teeth' },
  ground: 186,
  draw: (p, id) => {
    const bodyD = smooth(ring(96, 114, 34, (th) => [64, 60 - 3 * Math.max(0, Math.sin(th))]))
    const spines = ridge([[96, 54], [124, 60], [148, 78], [158, 100]], 3, 7, -1, 0.2, 0.8)
    return {
      back:
        `<g class="rm-swish" style="transform-origin:154px 112px"><path d="M150 102Q172 88 196 78Q186 112 196 146Q172 136 150 122Z" fill="url(#${id}-shade)" ${outline(p)}/>` +
        `<path d="M156 110L190 88M157 112L188 113M156 115L190 138" stroke="${p.ink}" stroke-width="1.8" opacity="0.4" stroke-linecap="round"/></g>` +
        `<path d="${spines}" fill="${p.shade}" ${outline(p, 2.4)}/>` +
        `<g class="rm-lure" style="transform-origin:92px 56px"><path d="M92 56C86 20 56 6 36 30" fill="none" stroke="${p.ink}" stroke-width="5.4" stroke-linecap="round"/>` +
        `<path d="M92 56C86 20 56 6 36 30" fill="none" stroke="${p.shade}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<circle class="rm-glow" cx="34" cy="40" r="24" fill="url(#${id}-glow)"/>` +
        `<circle cx="34" cy="40" r="9.5" fill="url(#${id}-bulb)" stroke="${mix('#ffcf5a', '#5a3a00', 0.5)}" stroke-width="2"/>` +
        `<circle cx="31" cy="37" r="3" fill="#fff" opacity="0.9"/></g>`,
      body:
        `<clipPath id="${id}-bc"><path d="${bodyD}"/></clipPath>` +
        `<path d="${bodyD}" fill="url(#${id}-body)" ${outline(p)}/>` +
        `<g clip-path="url(#${id}-bc)"><ellipse cx="96" cy="172" rx="62" ry="26" fill="${p.belly}" opacity="0.8"/></g>` +
        speckles(p, 11, 10, (x, y) => Math.hypot((x - 96) / 60, (y - 114) / 56) < 0.92 && y < 92, [36, 54, 156, 100]) +
        shine(id, 70, 72, 22, 11),
      front: `<g class="rm-swing" style="transform-origin:58px 150px"><path d="M60 146Q38 140 24 154Q40 158 36 172Q52 164 62 160Z" fill="url(#${id}-shade)" ${outline(p)}/></g>`,
    }
  },
}

const krakenling: Character = {
  face: { eyes: [[80, 108], [120, 108]], r: 15, mouth: [100, 127], mouthW: 7, blush: [[63, 123], [137, 123]], lid: 'base' },
  ground: 190,
  draw: (p, id) => {
    const wing = `M56 94Q34 60 14 52Q14 76 6 96Q22 100 16 122Q32 116 38 130Q48 116 58 116Z`
    const bones = `M54 98L16 54M54 100L8 96M54 104L18 120M56 108L38 128`
    const wings = (cls: string, tf: string, origin: string) =>
      `<g class="${cls}" style="transform-origin:${origin}"><g transform="${tf}"><path d="${wing}" fill="url(#${id}-shade)" ${outline(p)}/><path d="${bones}" stroke="${p.ink}" stroke-width="2" opacity="0.4" stroke-linecap="round"/></g></g>`
    const tentacles: Pt[][] = [
      [[66, 140], [52, 156], [38, 164], [34, 178], [46, 182]],
      [[84, 148], [78, 168], [70, 182], [80, 190], [88, 182]],
      [[100, 150], [100, 172], [96, 188], [106, 192]],
      [[116, 148], [122, 168], [130, 182], [120, 190], [112, 182]],
      [[134, 140], [148, 156], [162, 164], [166, 178], [154, 182]],
    ]
    const tent = tentacles.map((g) => `<path d="${tube(g, 15, 5, 22)}" fill="url(#${id}-body)" ${outline(p)}/>`).join('')
    const head = smooth(ring(100, 96, 32, (th) => [58, 58 - 4 * Math.max(0, Math.sin(th))]))
    return {
      back:
        wings('rm-flap', '', '56px 104px') +
        wings('rm-flap rm-flap-r', 'translate(200 0) scale(-1 1)', '144px 104px') +
        `<g class="rm-sway" style="transform-origin:100px 142px">${tent}</g>`,
      body:
        `<path d="${head}" fill="url(#${id}-body)" ${outline(p)}/>` +
        speckles(p, 5, 16, (x, y) => Math.hypot((x - 100) / 56, (y - 96) / 56) < 0.92 && y < 88, [44, 38, 156, 92]) +
        shine(id, 76, 62, 22, 12),
      front: '',
    }
  },
}


/** Antlers and other bony branches: tubes outlined together as one silhouette. */
function branches(tubes: string[], fill: string, ink: string): string {
  const all = tubes.map((d) => `<path d="${d}"/>`).join('')
  return `<g fill="${ink}" stroke="${ink}" stroke-width="5.4" stroke-linejoin="round">${all}</g><g fill="${fill}">${all}</g>`
}

const wendigoWhisper: Character = {
  face: { eyes: [[79, 114], [121, 114]], r: 16, mouth: [100, 134], mouthW: 7, blush: [[60, 130], [140, 130]], lid: 'belly' },
  ground: 188,
  draw: (p, id) => {
    const rnd = seeded(47)
    const bone = '#f3e7cf'
    const boneInk = '#6b5638'
    const antler = (side: 1 | -1) => {
      const x = (v: number) => 100 + side * (v - 100)
      return [
        tube([[x(80), 70], [x(72), 46], [x(56), 22], [x(50), 10]], 9, 5),
        tube([[x(70), 44], [x(82), 30], [x(86), 18]], 6.5, 4),
        tube([[x(60), 30], [x(44), 30], [x(34), 22]], 6, 4),
      ]
    }
    const fin = (tf: string) =>
      `<g transform="${tf}"><path d="M48 128C34 118 16 118 8 126C14 134 12 146 6 154C18 158 36 152 50 142Z" fill="url(#${id}-shade)" ${outline(p)}/>` +
      `<path d="M46 132L14 126M46 136L12 142M47 139L16 152" stroke="${p.ink}" stroke-width="1.8" opacity="0.4" stroke-linecap="round"/></g>`
    const base = ring(100, 118, 38, (th) => [61 + 2 * Math.sin(th), 58])
    const body = fur(base, () => 5 + rnd() * 3.4, 0.3)
    const marks = (() => {
      const r2 = seeded(53)
      let d = ''
      for (let k = 0; k < 22; k++) {
        const th = r2() * Math.PI * 2
        const rr = 0.6 + r2() * 0.32
        const x = 100 + Math.cos(th) * 58 * rr
        const y = 118 + Math.sin(th) * 54 * rr
        if (Math.hypot((x - 100) / 47, (y - 116) / 38) < 1.05) continue
        d += `M${num(x)} ${num(y)}q${num(1.4 + r2())} ${num(2.6 + r2() * 2)} ${num(-0.5)} ${num(5 + r2() * 2)}`
      }
      return d
    })()
    return {
      back:
        branches([...antler(-1), ...antler(1)], bone, boneInk) +
        `<g class="rm-flutter" style="transform-origin:48px 134px">${fin('')}</g>` +
        `<g class="rm-flutter rm-delay" style="transform-origin:152px 134px">${fin('translate(200 0) scale(-1 1)')}</g>` +
        `<ellipse cx="82" cy="178" rx="12" ry="8" fill="url(#${id}-shade)" ${outline(p)}/><ellipse cx="118" cy="178" rx="12" ry="8" fill="url(#${id}-shade)" ${outline(p)}/>`,
      body:
        `<path d="${body}" fill="url(#${id}-body)" ${outline(p)}/>` +
        `<ellipse cx="100" cy="117" rx="49" ry="40" fill="url(#${id}-patch)"/>` +
        `<path d="${marks}" stroke="${p.ink}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.26"/>` +
        shine(id, 76, 76, 22, 11),
      front: '',
    }
  },
}

const CHARACTERS: Partial<Record<RicoCharacterId, Character>> = {
  cursor: squishfoot,
  nessie,
  'wendigo-whisper': wendigoWhisper,
  'lake-beastling': lakeBeastling,
  'flatwoods-jelly': flatwoodsJelly,
  gloomgazer,
  krakenling,
}

export const DEFAULT_BODY_COLOR: Record<RicoCharacterId, string> = {
  cursor: SQUISHFOOT_FUR,
  glo: '#47c2ab',
  kami: '#f4a3c6',
  bolt: '#c2875a',
  spike: '#f2dcc0',
  lux: '#ff9fc2',
  nessie: '#a98af0',
  chupacrab: '#f39ab6',
  'wendigo-whisper': '#58c4b6',
  'lake-beastling': '#4fc2b0',
  'flatwoods-jelly': '#f08ab8',
  gloomgazer: '#ef7a6e',
  krakenling: '#6aa2f2',
}

const EYE_DEFAULT = '#130c09'

function eye(c: Pt, r: number, pose: EyePose, side: 0 | 1, gaze: Pt, lid: string, ink: string, id: string, eyeInk: string | undefined): string {
  const [x0, y0] = c
  const EYE_INK = eyeInk ?? EYE_DEFAULT
  if (pose === 'happy' || (pose === 'wink' && side === 1)) {
    return `<path d="M${x0 - r * 0.85} ${y0 + r * 0.3}Q${x0} ${y0 - r * 1.05} ${x0 + r * 0.85} ${y0 + r * 0.3}" fill="none" stroke="${EYE_INK}" stroke-width="${num(r * 0.36)}" stroke-linecap="round"/>`
  }
  if (pose === 'closed') {
    return `<path d="M${x0 - r * 0.8} ${y0}Q${x0} ${y0 + r * 0.75} ${x0 + r * 0.8} ${y0}" fill="none" stroke="${EYE_INK}" stroke-width="${num(r * 0.3)}" stroke-linecap="round"/>`
  }
  const big = pose === 'wide' ? 1.14 : 1
  const rx = r * big
  const ry = r * 1.1 * big
  const x = x0 + gaze[0] * r * 0.22
  const y = y0 + gaze[1] * r * 0.2
  const hl =
    pose === 'star'
      ? `<path d="M${num(x - r * 0.3)} ${num(y - r * 0.78)}Q${num(x - r * 0.24)} ${num(y - r * 0.4)} ${num(x + r * 0.08)} ${num(y - r * 0.34)}Q${num(x - r * 0.24)} ${num(y - r * 0.28)} ${num(x - r * 0.3)} ${num(y + r * 0.1)}Q${num(x - r * 0.36)} ${num(y - r * 0.28)} ${num(x - r * 0.68)} ${num(y - r * 0.34)}Q${num(x - r * 0.36)} ${num(y - r * 0.4)} ${num(x - r * 0.3)} ${num(y - r * 0.78)}Z" fill="#fff"/>`
      : `<ellipse cx="${num(x - rx * 0.3)}" cy="${num(y - ry * 0.36)}" rx="${num(rx * (pose === 'wide' ? 0.28 : 0.36))}" ry="${num(ry * (pose === 'wide' ? 0.3 : 0.37))}" fill="#fff"/>`
  let out =
    `<ellipse cx="${num(x0)}" cy="${num(y0)}" rx="${num(rx)}" ry="${num(ry)}" fill="${eyeInk ?? `url(#${id}-eye)`}"/>` +
    `<path d="M${num(x0 - rx * 0.62)} ${num(y0 + ry * 0.55)}Q${num(x0)} ${num(y0 + ry * 0.95)} ${num(x0 + rx * 0.62)} ${num(y0 + ry * 0.55)}" fill="none" stroke="#fff" stroke-opacity="0.16" stroke-width="${num(r * 0.16)}" stroke-linecap="round"/>` +
    hl +
    `<circle cx="${num(x + rx * 0.34)}" cy="${num(y + ry * 0.36)}" r="${num(r * 0.15)}" fill="#fff" opacity="0.92"/>`
  const lidLine = (() => {
    const inner = side === 0 ? 1 : -1
    switch (pose) {
      case 'sleepy': return [[-1.2, -0.05], [1.2, -0.05], 0.18] as const
      case 'squint': return [[-1.2, -0.35], [1.2, -0.35], 0] as const
      case 'angry': return inner === 1 ? ([[-1.2, -0.8], [1.2, -0.1], 0] as const) : ([[-1.2, -0.1], [1.2, -0.8], 0] as const)
      case 'sad': return inner === 1 ? ([[-1.2, -0.15], [1.2, -0.85], 0] as const) : ([[-1.2, -0.85], [1.2, -0.15], 0] as const)
      default: return null
    }
  })()
  if (lidLine) {
    const [[ax, ay], [bx, by], sag] = lidLine
    const A: Pt = [x0 + ax * rx, y0 + ay * ry]
    const B: Pt = [x0 + bx * rx, y0 + by * ry]
    const C: Pt = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag * ry]
    const clip = `${id}-ec${side}`
    out +=
      `<clipPath id="${clip}"><ellipse cx="${num(x0)}" cy="${num(y0)}" rx="${num(rx + 0.6)}" ry="${num(ry + 0.6)}"/></clipPath>` +
      `<g clip-path="url(#${clip})"><path d="M${num(A[0])} ${num(y0 - ry * 2)}L${num(A[0])} ${num(A[1])}Q${num(C[0])} ${num(C[1])} ${num(B[0])} ${num(B[1])}L${num(B[0])} ${num(y0 - ry * 2)}Z" fill="${lid}"/>` +
      `<path d="M${num(A[0])} ${num(A[1])}Q${num(C[0])} ${num(C[1])} ${num(B[0])} ${num(B[1])}" fill="none" stroke="${ink}" stroke-width="${num(r * 0.2)}"/></g>`
  }
  return out
}

function mouth(c: Pt, w: number, pose: MouthPose, face: Face, p: Palette, id: string, eyeInk: string | undefined): string {
  const [x, y] = c
  const EYE_INK = eyeInk ?? EYE_DEFAULT
  const s = `fill="none" stroke="${EYE_INK}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"`
  if (face.mouthStyle === 'teeth') {
    const open = pose === 'o' || pose === 'grin' ? 22 : pose === 'flat' || pose === 'flat-small' || pose === 'frown' || pose === 'wavy' ? 7 : 14
    return grinTeeth(p, x, y - 4, pose === 'o' ? w * 0.7 : w, open)
  }
  const fangs = (fy: number) =>
    face.mouthStyle === 'fangs'
      ? `<path d="M${x - w * 0.9} ${fy}l2.6 0l-1.3 4.6zM${x + w * 0.9 - 2.6} ${fy}l2.6 0l-1.3 4.6z" fill="#fffaf2" stroke="${EYE_INK}" stroke-width="1.1" stroke-linejoin="round"/>`
      : ''
  switch (pose) {
    case 'cat':
      return `<path d="M${x - w} ${y - 1}q${w / 2} ${w * 0.8} ${w} 0q${w / 2} ${w * 0.8} ${w} 0" ${s}/>` + fangs(y + 0.6)
    case 'smile':
      return `<path d="M${x - w * 1.05} ${y - 1.5}Q${x} ${y + w * 1.1} ${x + w * 1.05} ${y - 1.5}" ${s}/>` + fangs(y + 0.8)
    case 'grin':
      return `<clipPath id="${id}-mc"><path d="M${x - w * 1.2} ${y - 2}Q${x} ${y + w * 1.9} ${x + w * 1.2} ${y - 2}Z"/></clipPath>` +
        `<path d="M${x - w * 1.2} ${y - 2}Q${x} ${y + w * 1.9} ${x + w * 1.2} ${y - 2}Z" fill="#3a1a1c"/>` +
        `<ellipse cx="${x}" cy="${y + w * 0.9}" rx="${w * 0.7}" ry="${w * 0.42}" fill="#ff7f97" clip-path="url(#${id}-mc)"/>` +
        `<path d="M${x - w * 1.2} ${y - 2}Q${x} ${y + w * 1.9} ${x + w * 1.2} ${y - 2}Z" fill="none" stroke="${EYE_INK}" stroke-width="2.4" stroke-linejoin="round"/>`
    case 'o':
      return `<ellipse cx="${x}" cy="${y + 2}" rx="${w * 0.5}" ry="${w * 0.66}" fill="#3a1a1c" stroke="${EYE_INK}" stroke-width="2.2"/>`
    case 'o-small':
      return `<ellipse cx="${x}" cy="${y + 1}" rx="${w * 0.3}" ry="${w * 0.36}" fill="#3a1a1c" stroke="${EYE_INK}" stroke-width="2"/>`
    case 'flat':
      return `<path d="M${x - w * 0.6} ${y + 1}L${x + w * 0.6} ${y + 1}" ${s}/>`
    case 'flat-small':
      return `<path d="M${x - w * 0.35} ${y + 1}L${x + w * 0.35} ${y + 1}" ${s}/>`
    case 'frown':
      return `<path d="M${x - w * 0.7} ${y + w * 0.45}Q${x} ${y - w * 0.4} ${x + w * 0.7} ${y + w * 0.45}" ${s}/>`
    case 'wavy':
      return `<path d="M${x - w} ${y + 1}q${w / 4} ${-w * 0.35} ${w / 2} 0t${w / 2} 0t${w / 2} 0t${w / 2} 0" ${s}/>`
    case 'side':
      return `<path d="M${x - w * 0.3} ${y}Q${x + w * 0.25} ${y + w * 0.4} ${x + w * 0.8} ${y - w * 0.15}" ${s}/>`
    case 'tongue':
      return `<path d="M${x - w * 0.5} ${y + 1.5}q0 ${w * 0.95} ${w * 0.5} ${w * 0.95}q${w * 0.5} 0 ${w * 0.5} ${-w * 0.95}" fill="#ff7f97" stroke="${EYE_INK}" stroke-width="2" stroke-linejoin="round"/>` +
        `<path d="M${x - w} ${y - 1}q${w / 2} ${w * 0.8} ${w} 0q${w / 2} ${w * 0.8} ${w} 0" ${s}/>`
    case 'small':
      return `<path d="M${x - w * 0.5} ${y}Q${x} ${y + w * 0.55} ${x + w * 0.5} ${y}" ${s}/>`
  }
}

export function extra(kind: Extra, p: Palette): string {
  switch (kind) {
    case 'zzz':
      return `<g class="rm-zzz" fill="none" stroke="${p.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M150 46h10l-10 11h10"/><path d="M166 26h8l-8 9h8" opacity="0.7"/><path d="M180 10h6l-6 7h6" opacity="0.45"/></g>`
    case 'dots':
      return `<g class="rm-dots" fill="${p.ink}"><circle cx="152" cy="30" r="5"/><circle cx="168" cy="30" r="5"/><circle cx="184" cy="30" r="5"/></g>`
    case 'sparkles': {
      const star = (x: number, y: number, s: number) => `<path d="M${x} ${y - s}Q${x + s * 0.2} ${y - s * 0.2} ${x + s} ${y}Q${x + s * 0.2} ${y + s * 0.2} ${x} ${y + s}Q${x - s * 0.2} ${y + s * 0.2} ${x - s} ${y}Q${x - s * 0.2} ${y - s * 0.2} ${x} ${y - s}Z"/>`
      return `<g class="rm-twinkle" fill="#ffc94d" stroke="#b07a00" stroke-width="1.2">${star(28, 34, 10)}${star(176, 28, 12)}${star(184, 78, 7)}</g>`
    }
    case 'sweat':
      return `<path class="rm-drip" d="M160 48Q152 62 160 68Q168 62 160 48Z" fill="#9fd8ff" stroke="#3d8ac0" stroke-width="2"/>`
    case 'alert':
      return `<g class="rm-pulse" style="transform-origin:170px 30px"><circle cx="170" cy="30" r="16" fill="#ff5a5f" stroke="#fff" stroke-width="3"/><path d="M170 21v11" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="170" cy="38" r="2.4" fill="#fff"/></g>`
  }
}

function defs(p: Palette, id: string): string {
  return (
    `<defs>` +
    `<radialGradient id="${id}-body" cx="0.36" cy="0.28" r="0.85"><stop offset="0" stop-color="${p.light}"/><stop offset="0.5" stop-color="${p.base}"/><stop offset="1" stop-color="${p.shade}"/></radialGradient>` +
    `<radialGradient id="${id}-shade" cx="0.4" cy="0.3" r="0.9"><stop offset="0" stop-color="${p.base}"/><stop offset="1" stop-color="${p.shade}"/></radialGradient>` +
    `<radialGradient id="${id}-patch" cx="0.5" cy="0.45" r="0.5"><stop offset="0.72" stop-color="${p.belly}"/><stop offset="1" stop-color="${p.belly}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}-shine" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff" stop-opacity="0.75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}-eye" cx="0.5" cy="0.72" r="0.65"><stop offset="0" stop-color="#4b3326"/><stop offset="0.55" stop-color="#1c120d"/><stop offset="1" stop-color="${EYE_DEFAULT}"/></radialGradient>` +
    `<radialGradient id="${id}-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe27a" stop-opacity="0.85"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}-bulb" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#fffbe0"/><stop offset="0.6" stop-color="#ffd84f"/><stop offset="1" stop-color="#f2a71b"/></radialGradient>` +
    `<radialGradient id="${id}-ground" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#000" stop-opacity="0.2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>` +
    `</defs>`
  )
}

export type DrawOptions = { character: RicoCharacterId; palette: Palette; pose: Pose; id: string; ground?: boolean; faceInk?: string }

/** The whole mascot as SVG markup. Every id inside is prefixed with `id`, so many can share a page. */
export const hasFlatDrawing = (character: RicoCharacterId) => Boolean(CHARACTERS[character])

export function drawMascot({ character, palette: p, pose, id, ground = true, faceInk }: DrawOptions): string {
  const c = CHARACTERS[character] ?? squishfoot
  const { back, body, front } = c.draw(p, id)
  const f = c.face
  const gaze = pose.gaze ?? [0, 0]
  const lid = f.lid === 'belly' ? p.belly : p.base
  const blinks = pose.eyes === 'open' || pose.eyes === 'wide' || pose.eyes === 'star' || pose.eyes === 'sleepy' || pose.eyes === 'squint'
  const ex = (f.eyes[0][0] + f.eyes[1][0]) / 2
  const ey = (f.eyes[0][1] + f.eyes[1][1]) / 2
  const blush = pose.blush ?? 0.5
  const eyes =
    `<g class="rm-eyes${blinks ? ' rm-blinks' : ''}${pose.scan ? ' rm-scan' : ''}" style="transform-origin:${ex}px ${ey}px">` +
    eye(f.eyes[0], f.r, pose.eyes, 0, gaze, lid, p.ink, id, faceInk) +
    eye(f.eyes[1], f.r, pose.eyes, 1, gaze, lid, p.ink, id, faceInk) +
    `</g>`
  const cheeks = f.blush.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="5.6" fill="#ff7aa2" opacity="${num(0.22 + blush * 0.5)}"/>`).join('')
  return (
    `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" overflow="visible">` +
    defs(p, id) +
    (ground ? `<ellipse cx="100" cy="${c.ground}" rx="58" ry="7" fill="url(#${id}-ground)" class="rm-ground"/>` : '') +
    `<g class="rm-root rm-m-${pose.motion}">` +
    (c.scale ? `<g transform="translate(100 ${c.ground}) scale(${c.scale}) translate(-100 -${c.ground})">` : '<g>') +
    back + body + front +
    `<g class="rm-face">${cheeks}${eyes}${mouth(f.mouth, f.mouthW, pose.mouth, f, p, id, faceInk)}</g>` +
    `</g>` +
    (pose.extra ? extra(pose.extra, p) : '') +
    `</g></svg>`
  )
}
