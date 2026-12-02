/** Small path helpers for the Rico mascots. Pure maths, no DOM, so a preview script can use them too. */

export type Pt = [number, number]

const f = (n: number) => (Math.round(n * 100) / 100).toString()

/** A smooth closed (or open) path through the points, as Catmull-Rom curves. */
export function smooth(points: Pt[], closed = true, tension = 1): string {
  const n = points.length
  if (n < 2) return ''
  const at = (i: number): Pt => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))])
  let d = `M${f(points[0][0])} ${f(points[0][1])}`
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const c1: Pt = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension]
    const c2: Pt = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension]
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`
  }
  return closed ? d + 'Z' : d
}

/** Samples a smooth curve through the guide points into `count` evenly spread points. */
export function sample(guide: Pt[], count: number): Pt[] {
  const n = guide.length
  const at = (i: number) => guide[Math.max(0, Math.min(n - 1, i))]
  const out: Pt[] = []
  for (let k = 0; k < count; k++) {
    const u = (k / (count - 1)) * (n - 1)
    const i = Math.min(n - 2, Math.floor(u))
    const t = u - i
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2)
    const t2 = t * t, t3 = t2 * t
    const c = (a: number, b: number, cc: number, dd: number) =>
      0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - dd) * t2 + (-a + 3 * b - 3 * cc + dd) * t3)
    out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])])
  }
  return out
}

/** A tapered limb (tentacle, neck, tail) along the guide, `w0` wide at the start and `w1` at the tip, with a round tip. */
export function tube(guide: Pt[], w0: number, w1: number, steps = 18): string {
  const pts = sample(guide, steps)
  const left: Pt[] = []
  const right: Pt[] = []
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    let nx = -(b[1] - a[1])
    let ny = b[0] - a[0]
    const len = Math.hypot(nx, ny) || 1
    nx /= len
    ny /= len
    const t = i / (pts.length - 1)
    const w = (w0 + (w1 - w0) * Math.pow(t, 0.85)) / 2
    left.push([pts[i][0] + nx * w, pts[i][1] + ny * w])
    right.push([pts[i][0] - nx * w, pts[i][1] - ny * w])
  }
  const tip = pts[pts.length - 1]
  const prev = pts[pts.length - 2]
  const dx = tip[0] - prev[0], dy = tip[1] - prev[1]
  const dl = Math.hypot(dx, dy) || 1
  const cap: Pt = [tip[0] + (dx / dl) * (w1 / 2), tip[1] + (dy / dl) * (w1 / 2)]
  return smooth([...left, cap, ...right.reverse()], true, 0.9)
}

/** Points around a closed shape given by angle → radius pair, starting at the top. */
export function ring(cx: number, cy: number, count: number, radius: (theta: number) => [number, number]): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < count; i++) {
    const theta = -Math.PI / 2 + (i / count) * Math.PI * 2
    const [rx, ry] = radius(theta)
    out.push([cx + Math.cos(theta) * rx, cy + Math.sin(theta) * ry])
  }
  return out
}

/** A furry outline around a closed ring: each pair of base points becomes a soft tuft that leans with the fur. */
export function fur(base: Pt[], amp: (i: number, x: number, y: number) => number, lean = 0.35): string {
  const n = base.length
  let cx = 0, cy = 0
  for (const [x, y] of base) { cx += x; cy += y }
  cx /= n; cy /= n
  let d = `M${f(base[0][0])} ${f(base[0][1])}`
  for (let i = 0; i < n; i++) {
    const a = base[i]
    const b = base[(i + 1) % n]
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
    let ox = mx - cx, oy = my - cy
    const ol = Math.hypot(ox, oy) || 1
    ox /= ol; oy /= ol
    const h = amp(i, mx, my)
    // Fur falls downward: tips drift toward the floor as well as outward.
    const tip: Pt = [mx + ox * h + (b[0] - a[0]) * lean, my + oy * h + Math.abs(h) * 0.35]
    d += `Q${f(a[0] + ox * h * 0.55)} ${f(a[1] + oy * h * 0.55)} ${f(tip[0])} ${f(tip[1])}`
    d += `Q${f(b[0] + ox * h * 0.2)} ${f(b[1] + oy * h * 0.2)} ${f(b[0])} ${f(b[1])}`
  }
  return d + 'Z'
}

/** A seeded pseudo-random stream, so speckles land in the same place on every draw. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const num = f
