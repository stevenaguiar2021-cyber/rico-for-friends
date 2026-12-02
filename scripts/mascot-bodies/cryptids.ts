/**
 * Five more characters from the Cryptid Kawaii flash, drawn the way Squishfoot is: one filled
 * outline the bot's gradient paints, plus translucent ink details over it. Each creature is a few
 * soft shapes (circles, ellipses, tapered tubes) blended into one silhouette, traced at half a unit
 * and smoothed into absolute cubics (M, C and Z only, the phone's path grammar), in a 200x200 stage.
 * Heads are big on purpose: every body must hold a face at least as large as Squishfoot's.
 */

type Point = [number, number]
type Field = (x: number, y: number) => number

const fmt = (n: number): string => {
  let s = n.toFixed(3)
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "")
  return s === "-0" ? "0" : s
}

const circle = (cx: number, cy: number, r: number): Field => (x, y) => Math.hypot(x - cx, y - cy) - r

const ellipse = (cx: number, cy: number, rx: number, ry: number, angle = 0): Field => {
  const c = Math.cos(angle), s = Math.sin(angle)
  return (x, y) => {
    const dx = x - cx, dy = y - cy
    const u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry
    return (Math.hypot(u, v) - 1) * Math.min(rx, ry)
  }
}

/** A tube along a polyline whose radius runs from `r0` at the start to `r1` at the end. */
function tube(points: Point[], r0: number, r1: number): Field {
  const lengths = [0]
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]))
  const total = lengths.at(-1) || 1
  return (x, y) => {
    let best = Infinity
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1]!, [bx, by] = points[i]!
      const vx = bx - ax, vy = by - ay
      const len2 = vx * vx + vy * vy || 1
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / len2))
      const along = (lengths[i - 1]! + t * (lengths[i]! - lengths[i - 1]!)) / total
      const d = Math.hypot(x - (ax + t * vx), y - (ay + t * vy)) - (r0 + (r1 - r0) * along)
      if (d < best) best = d
    }
    return best
  }
}

/** Points along a cubic Bézier. */
function bezier(p0: Point, p1: Point, p2: Point, p3: Point, steps = 24): Point[] {
  const out: Point[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ])
  }
  return out
}

/** A curl: a quarter-to-full turn of a shrinking spiral, for tentacle and tail tips. */
function curl(start: Point, heading: number, length: number, turn: number, steps = 28): Point[] {
  const out: Point[] = [start]
  let [x, y] = start
  let a = heading
  for (let i = 1; i <= steps; i++) {
    const step = (length / steps) * (1 - (0.55 * i) / steps)
    a += turn / steps
    x += Math.cos(a) * step
    y += Math.sin(a) * step
    out.push([x, y])
  }
  return out
}

/** Smooth union: shapes melt into each other over `k` units, the way a chubby drawing joins. */
function blend(k: number, ...fields: Field[]): Field {
  return (x, y) => {
    let d = fields[0]!(x, y)
    for (let i = 1; i < fields.length; i++) {
      const e = fields[i]!(x, y)
      const h = Math.max(k - Math.abs(d - e), 0) / k
      d = Math.min(d, e) - (h * h * k) / 4
    }
    return d
  }
}

const union = (...fields: Field[]): Field => (x, y) => Math.min(...fields.map((f) => f(x, y)))

/** Marching squares at `cell` units, the longest loop, simplified, then Catmull-Rom cubics. */
function trace(field: Field, cell = 0.5, tolerance = 0.3): string {
  // A margin round the stage, so a fin or tail that crosses its edge still closes.
  const pad = 40, n = Math.round((200 + 2 * pad) / cell) + 1
  const value = new Float64Array(n * n)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) value[j * n + i] = field(i * cell - pad, j * cell - pad)
  const at = (i: number, j: number) => value[j * n + i]!
  const key = (p: Point) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`
  const edgePoint = (i0: number, j0: number, i1: number, j1: number): Point => {
    const a = at(i0, j0), b = at(i1, j1)
    const t = a / (a - b)
    return [(i0 + (i1 - i0) * t) * cell - pad, (j0 + (j1 - j0) * t) * cell - pad]
  }
  // Every crossing point joins exactly two segments, so walking neighbours traces closed loops.
  const points = new Map<string, Point>()
  const links = new Map<string, string[]>()
  const link = (a: Point, b: Point) => {
    const ka = key(a), kb = key(b)
    points.set(ka, a)
    points.set(kb, b)
    links.set(ka, [...(links.get(ka) ?? []), kb])
    links.set(kb, [...(links.get(kb) ?? []), ka])
  }
  for (let j = 0; j < n - 1; j++) {
    for (let i = 0; i < n - 1; i++) {
      const tl = at(i, j) < 0, tr = at(i + 1, j) < 0, br = at(i + 1, j + 1) < 0, bl = at(i, j + 1) < 0
      const index = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0)
      if (index === 0 || index === 15) continue
      const top = () => edgePoint(i, j, i + 1, j), right = () => edgePoint(i + 1, j, i + 1, j + 1)
      const bottom = () => edgePoint(i, j + 1, i + 1, j + 1), left = () => edgePoint(i, j, i, j + 1)
      const segments: [Point, Point][] = ({
        1: [[left(), bottom()]], 2: [[bottom(), right()]], 3: [[left(), right()]], 4: [[right(), top()]],
        5: [[left(), top()], [right(), bottom()]], 6: [[bottom(), top()]], 7: [[left(), top()]], 8: [[top(), left()]],
        9: [[top(), bottom()]], 10: [[top(), right()], [bottom(), left()]], 11: [[top(), right()]], 12: [[right(), left()]],
        13: [[right(), bottom()]], 14: [[bottom(), left()]],
      } as Record<number, [Point, Point][]>)[index]!
      for (const [a, b] of segments) link(a, b)
    }
  }
  let longest: Point[] = []
  const seen = new Set<string>()
  for (const start of links.keys()) {
    if (seen.has(start)) continue
    const loop: Point[] = []
    let current: string | undefined = start
    while (current && !seen.has(current)) {
      seen.add(current)
      loop.push(points.get(current)!)
      current = links.get(current)!.find((k) => !seen.has(k))
    }
    if (loop.length > longest.length) longest = loop
  }
  const pts = simplify(longest, tolerance)
  const m = pts.length
  const parts = [`M${fmt(pts[0]![0])} ${fmt(pts[0]![1])}`]
  for (let i = 0; i < m; i++) {
    const p0 = pts[(i - 1 + m) % m]!, p1 = pts[i]!, p2 = pts[(i + 1) % m]!, p3 = pts[(i + 2) % m]!
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    parts.push(`C${fmt(c1[0])} ${fmt(c1[1])} ${fmt(c2[0])} ${fmt(c2[1])} ${fmt(p2[0])} ${fmt(p2[1])}`)
  }
  parts.push("Z")
  return parts.join(" ")
}

/** Ramer-Douglas-Peucker on a closed loop. */
function simplify(loop: Point[], tolerance: number): Point[] {
  const rdp = (pts: Point[]): Point[] => {
    if (pts.length < 3) return pts
    const [ax, ay] = pts[0]!, [bx, by] = pts.at(-1)!
    const len = Math.hypot(bx - ax, by - ay) || 1
    let worst = 0, index = 0
    for (let i = 1; i < pts.length - 1; i++) {
      const d = Math.abs((bx - ax) * (ay - pts[i]![1]) - (ax - pts[i]![0]) * (by - ay)) / len
      if (d > worst) { worst = d; index = i }
    }
    if (worst <= tolerance) return [pts[0]!, pts.at(-1)!]
    return [...rdp(pts.slice(0, index + 1)).slice(0, -1), ...rdp(pts.slice(index))]
  }
  const half = Math.floor(loop.length / 2)
  return [...rdp(loop.slice(0, half + 1)).slice(0, -1), ...rdp([...loop.slice(half), loop[0]!]).slice(0, -1)]
}

const ink = (d: string[], width = 2.6, opacity = 0.2) =>
  `<path fill="none" stroke="#000000" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d.join(" ")}"/>`
const line = (pts: Point[]) => `M${pts.map((p) => `${fmt(p[0])} ${fmt(p[1])}`).join(" L")}`
const dot = (cx: number, cy: number, r: number, opacity = 0.16) => `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="#000000" fill-opacity="${opacity}"/>`
const glow = (cx: number, cy: number, r: number) =>
  `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r * 1.7)}" fill="#ffffff" fill-opacity="0.22"/><circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="#ffffff" fill-opacity="0.78"/>`

export interface Cryptid {
  d: string
  detail: string
  /** Face placement for the generator (see BodyDef.face). */
  face: { axisX: number; lift: number; margin: number }
}

/** Nessie Sea Bunny: a round axolotl head with three feathery gill fronds a side, a little body and a curled tail. */
function nessie(): Cryptid {
  const head = ellipse(96, 96, 68, 61)
  const fronds: Field[] = []
  const frondInk: string[] = []
  for (const side of [-1, 1]) {
    // Three fronds a side, rooted on the upper flank of the head and fanning up and out.
    for (const [rootAngle, outAngle] of [[-0.06, -0.08], [-0.4, -0.56], [-0.76, -1.06]] as Point[]) {
      const ra = side > 0 ? rootAngle : Math.PI - rootAngle
      const oa = side > 0 ? outAngle : Math.PI - outAngle
      const base: Point = [96 + Math.cos(ra) * 60, 96 + Math.sin(ra) * 53]
      const tip: Point = [base[0] + Math.cos(oa) * 27, base[1] + Math.sin(oa) * 27]
      const mid: Point = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2 + 2]
      fronds.push(tube([base, mid, tip], 6.8, 3.6))
      // Feathery gills: two little leaves off the upper edge of each frond.
      const nx = Math.cos(oa - side * Math.PI / 2), ny = Math.sin(oa - side * Math.PI / 2)
      for (const t of [0.42, 0.72]) {
        const px = base[0] + (tip[0] - base[0]) * t, py = base[1] + (tip[1] - base[1]) * t
        const leaf: Point = [px + nx * 9 + Math.cos(oa) * 5, py + ny * 9 + Math.sin(oa) * 5]
        fronds.push(tube([[px, py], leaf], 3.4, 2))
        frondInk.push(line([[px - Math.cos(oa) * 3, py - Math.sin(oa) * 3], [px + Math.cos(oa) * 4, py + Math.sin(oa) * 4]]))
      }
    }
  }
  const body = ellipse(116, 152, 50, 30, 0.06)
  const legs = [ellipse(84, 172, 11, 14), ellipse(128, 176, 11, 13)]
  const tailPts = curl([156, 158], 0.05, 58, -3.4)
  const tail = tube(tailPts, 12, 4)
  const d = trace(union(blend(10, head, body, ...legs, tail), blend(2, ...fronds)))
  const detail = ink([
    ...frondInk,
    line([[66, 146], [70, 154]]), line([[146, 146], [143, 154]]),
    line(tailPts.slice(6, 18).map(([x, y]) => [x - 2, y + 3] as Point)),
  ]) + dot(118, 158, 2.2) + dot(132, 150, 1.8) + dot(104, 164, 1.8)
  return { d, detail, face: { axisX: 96, lift: 6, margin: 8 } }
}

/** Lake Beastling: Lake Champlain's plesiosaur, chibi, with a big head on a short neck, a spotted body, flippers and a tail. */
function lakeBeastling(): Cryptid {
  const head = ellipse(84, 74, 66, 60, -0.08)
  const neck = tube([[92, 110], [104, 132], [116, 146]], 30, 34)
  const body = ellipse(122, 152, 66, 36, -0.04)
  const front = tube([[80, 166], [64, 180], [54, 184]], 13, 6)
  const back = tube([[158, 172], [170, 184], [180, 186]], 11, 5)
  const tail = tube([[172, 146], [182, 140], [188, 130]], 14, 3)
  const d = trace(blend(12, head, neck, body, front, back, tail))
  const detail = ink([
    line([[62, 176], [50, 184]]), line([[168, 180], [180, 186]]),
    line([[150, 128], [164, 126]]),
  ]) + dot(130, 152, 5) + dot(150, 146, 4) + dot(146, 164, 3.4) + dot(166, 156, 3.2) + dot(116, 166, 3)
  return { d, detail, face: { axisX: 82, lift: 8, margin: 8 } }
}

/** Flatwoods Jelly: the Flatwoods Monster as a little squid, with a pointed bulb head and curly tentacles. */
function flatwoodsJelly(): Cryptid {
  const head = ellipse(100, 92, 62, 60)
  const point = tube([[100, 40], [100, 22], [101, 10]], 26, 3)
  const tentacles: Field[] = []
  const tips: string[] = []
  const roots = [56, 76, 92, 108, 124, 144]
  roots.forEach((x, i) => {
    const side = x < 100 ? -1 : 1
    const spread = (x - 100) / 44
    const start: Point = [x, 138]
    const stem = bezier(start, [x + spread * 6, 156], [x + spread * 16, 168], [x + spread * 22, 176], 14)
    const end = stem.at(-1)!
    const tip = curl(end, Math.atan2(end[1] - stem.at(-3)![1], end[0] - stem.at(-3)![0]), 18, side * 3.4)
    tentacles.push(tube([...stem, ...tip.slice(1)], 9.5 - Math.abs(spread) * 1.5, 2.2))
    if (i % 2 === 0) tips.push(line(tip.slice(4, 14)))
  })
  const d = trace(blend(9, head, point, ...tentacles))
  const detail = ink(tips, 2.2, 0.18) + dot(70, 150, 1.8) + dot(130, 150, 1.8) + dot(100, 152, 1.8)
  return { d, detail, face: { axisX: 100, lift: 4, margin: 8 } }
}

/** Gloomgazer: a deep-sea anglerfish with a glowing lure, a fan tail and little fins. */
function gloomgazer(): Cryptid {
  const body = ellipse(96, 108, 70, 64)
  const stalk = tube(bezier([84, 50], [76, 22], [52, 14], [36, 24], 18), 4.2, 3.4)
  const lure = circle(34, 30, 11)
  const tail = union(
    tube([[160, 110], [184, 92]], 9, 6),
    tube([[160, 110], [186, 128]], 9, 6),
    tube([[164, 110], [192, 110]], 8, 5),
  )
  const fin = tube([[96, 168], [110, 184], [124, 186]], 9, 4)
  const side = tube([[150, 132], [164, 146]], 8, 4)
  const d = trace(blend(10, body, stalk, lure, tail, fin, side))
  const detail = ink([
    line([[172, 104], [186, 94]]), line([[174, 110], [190, 110]]), line([[172, 116], [186, 126]]),
    line([[104, 176], [114, 184]]),
    line([[152, 134], [160, 142]]),
  ], 2.2) + glow(34, 30, 6.5) + dot(70, 150, 2) + dot(120, 154, 2) + dot(96, 160, 1.8)
  return { d, detail, face: { axisX: 96, lift: 6, margin: 8 } }
}

/** Krakenling: a baby kraken with a round dome head, little bat wings and curled tentacles. */
function krakenling(): Cryptid {
  const head = ellipse(100, 90, 67, 63)
  const wing = (side: number): Field => {
    const root: Point = [100 + side * 58, 90]
    const ribs: Field[] = []
    for (const [dx, dy] of [[28, -28], [33, -6], [25, 14]] as Point[]) {
      ribs.push(tube([root, [root[0] + side * dx, root[1] + dy]], 9, 4.5))
    }
    return blend(14, ...ribs)
  }
  const tentacles: Field[] = []
  const tips: string[] = []
  ;[60, 80, 100, 120, 140].forEach((x, i) => {
    const spread = (x - 100) / 40
    const stem = bezier([x, 136], [x + spread * 4, 152], [x + spread * 12, 164], [x + spread * 18, 172], 12)
    const end = stem.at(-1)!
    const side = spread === 0 ? (i % 2 ? 1 : -1) : Math.sign(spread)
    const tip = curl(end, Math.atan2(end[1] - stem.at(-3)![1], end[0] - stem.at(-3)![0]), 16, side * 3.2)
    tentacles.push(tube([...stem, ...tip.slice(1)], 10, 2.4))
    tips.push(line(tip.slice(5, 13)))
  })
  const d = trace(blend(10, head, wing(-1), wing(1), ...tentacles))
  const wingInk: string[] = []
  for (const side of [-1, 1]) {
    const root: Point = [100 + side * 60, 90]
    for (const [dx, dy] of [[24, -24], [28, -5], [20, 11]] as Point[]) wingInk.push(line([root, [root[0] + side * dx, root[1] + dy]]))
  }
  const detail = ink([...wingInk, ...tips], 2.2, 0.18) + dot(76, 52, 2) + dot(126, 48, 2.4) + dot(140, 66, 1.6)
  return { d, detail, face: { axisX: 100, lift: 4, margin: 8 } }
}


/** Chupacrab: a baby chupacabra, a big round head on a small body, fin frills, back spikes and a curled tail. */
function chupacrab(): Cryptid {
  const head = ellipse(94, 98, 66, 60)
  const body = ellipse(124, 150, 48, 32)
  const frills = [ellipse(36, 70, 26, 14, -0.6), ellipse(152, 70, 26, 14, 0.6)]
  const tail = tube(curl([160, 156], -0.05, 50, -3), 10, 3)
  const legs = [ellipse(70, 172, 12, 12), ellipse(110, 176, 12, 11)]
  const d = trace(union(blend(8, head, body, tail, ...legs), blend(3, head, ...frills)))
  return { d, detail: "", face: { axisX: 94, lift: 4, margin: 8 } }
}

/** Wendigo Whisper: a fluffy puffball with antlers and two little fish fins. */
function wendigoWhisper(): Cryptid {
  const body = circle(100, 118, 62)
  const antlers: Field[] = []
  for (const side of [-1, 1]) {
    const x = (v: number) => 100 + side * (v - 100)
    antlers.push(tube([[x(80), 70], [x(72), 46], [x(56), 22]], 5, 3), tube([[x(70), 44], [x(84), 24]], 3.5, 2.4))
  }
  const fins = [ellipse(34, 136, 24, 13, 0.1), ellipse(166, 136, 24, 13, -0.1)]
  const d = trace(union(blend(8, body, ...fins), blend(3, body, ...antlers)))
  return { d, detail: "", face: { axisX: 100, lift: 2, margin: 8 } }
}

/** The Rico Crew are drawn in 3D; their catalog outline is a plain rounded body. */
function crewBody(rx: number, ry: number): Cryptid {
  return { d: trace(ellipse(100, 108, rx, ry)), detail: "", face: { axisX: 100, lift: 2, margin: 8 } }
}

export const NESSIE: Cryptid = nessie()
export const LAKE_BEASTLING: Cryptid = lakeBeastling()
export const FLATWOODS_JELLY: Cryptid = flatwoodsJelly()
export const GLOOMGAZER: Cryptid = gloomgazer()
export const KRAKENLING: Cryptid = krakenling()
export const CREW_GLO: Cryptid = crewBody(62, 64)
export const CREW_KAMI: Cryptid = crewBody(62, 64)
export const CREW_BOLT: Cryptid = crewBody(62, 64)
export const CREW_SPIKE: Cryptid = crewBody(62, 64)
export const CREW_LUX: Cryptid = crewBody(62, 64)

export const CHUPACRAB: Cryptid = chupacrab()
export const WENDIGO_WHISPER: Cryptid = wendigoWhisper()
