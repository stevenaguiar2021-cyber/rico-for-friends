/** Squishfoot's face details, drawn by CursorAvatar on top of the shared expression engine. */
import type { Ring } from "./cursor-face-data"
import { put } from "./mascot-clock"

/** Writes one eye's catch-lights, sharing the eye's own transform so they blink and turn with it. */
export function drawGlint(el: SVGPathElement | null, ring: Ring, transform: string, visible: boolean) {
  if (!el) return
  put(el, 'd', glintPath(ring))
  put(el, 'transform', transform)
  put(el, 'opacity', visible ? '1' : '0')
}

/** Writes the fangs under the mouth, sharing the mouth's transform. */
export function drawFangs(el: SVGPathElement | null, frame: { x: number; y: number; angle: number }, spec: number[], stroke: number, transform: string, visible: boolean) {
  if (!el) return
  put(el, 'd', fangPath(frame, spec, stroke))
  put(el, 'transform', transform)
  put(el, 'opacity', visible ? '1' : '0')
}

/** Squishfoot's sparkle: a big catch-light up and to the left of each eye and a small one down
 * and to the right, as in the flash. Empty for an eye too squeezed to hold one (a happy arc, a
 * squint), where a highlight would float off the ink. */
export function glintPath(ring: Ring): string {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const [x, y] of ring) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  const rx = (maxX - minX) / 2
  const ry = (maxY - minY) / 2
  if (!(rx > 0) || ry < rx * 0.75) return ''
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const dot = (x: number, y: number, r: number) =>
    `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0Z`
  const r = Math.min(rx, ry)
  return dot(cx - rx * 0.3, cy - ry * 0.38, r * 0.36) + dot(cx + rx * 0.32, cy + ry * 0.36, r * 0.15)
}

/** Squishfoot's two little fangs, hanging from a smile. Empty for a flat, frowning or very small
 * mouth, and for wide-open laughs, which show no teeth in the flash either. */
export function fangPath(frame: { x: number; y: number; angle: number }, spec: number[], stroke: number): string {
  const [w, h] = spec
  if (!(w >= 10) || !(h >= 1) || h > w * 0.45) return ''
  const ca = Math.cos(frame.angle)
  const sa = Math.sin(frame.angle)
  const at = (lx: number, ly: number): string =>
    `${(frame.x + lx * ca - ly * sa).toFixed(2)} ${(frame.y + lx * sa + ly * ca).toFixed(2)}`
  const onCurve = (lx: number) => {
    const t = (lx / w + 1) / 2
    return 2 * t * (1 - t) * h
  }
  const half = Math.max(3.4, w * 0.2)
  const tall = Math.max(7, w * 0.44)
  let d = ''
  for (const side of [-1, 1]) {
    const lx = side * w * 0.4
    const top = onCurve(lx) + stroke * 0.3
    d += `M${at(lx - half, top)} L${at(lx + half, top)} Q${at(lx + half * 0.2, top + tall * 0.7)} ${at(lx, top + tall)} Q${at(lx - half * 0.2, top + tall * 0.7)} ${at(lx - half, top)}Z`
  }
  return d
}

/** Squishfoot's big kawaii eyes: the expressions drawn a third larger than MausBot wore them. The
 * face is placed with ten units of clearance (scripts/gen-mascot-bodies.ts), which this growth fits inside. */
export const SQUISHFOOT_EYE_SCALE = 1.3

/** Squishfoot's eyes when nothing else is chosen: warm ink, so the catch-lights read on every skin. */
export const SQUISHFOOT_INK = '#1b1511'

export const isDarkInk = (color: string): boolean => {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1]
  if (!hex) return color === 'black'
  const n = parseInt(hex, 16)
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 110
}
