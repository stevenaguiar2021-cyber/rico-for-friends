/**
 * Squishfoot, RicoBot's mascot: a tiny, fluffy Bigfoot, after the "Squishfoot" design in the
 * Cryptid Kawaii flash. Replaces MausBot's cursor artwork under the same body id, so every stored
 * bot, phone payload and test that names "cursor" keeps working.
 *
 * The outline is absolute cubic path data (M, C and Z only, fixed-point) in a 200x200 stage: fur
 * tufts all round, three long ones on the crown, arms hanging at the sides and two round-toed
 * feet. The detail markup (fur flicks, arm creases, fingers, toe creases) is drawn over the
 * bot's gradient in translucent black, low on the body so the face stays clean.
 */

const fmt = (n: number): string => {
  let s = n.toFixed(3);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" ? "0" : s;
};

const CX = 100;
const CY = 104;

// The smooth body the fur grows from, as a radius around (CX, CY) for an angle measured
// clockwise from 3 o'clock (y down). A soft egg: a little wider at the shoulders and hips
// than at the crown, sitting on two feet.
function baseRadius(a: number): number {
  const s = Math.sin(a); // -1 top, +1 bottom
  const c = Math.cos(a);
  let r = 74 + 6 * c * c - 4 * Math.max(0, -s) * Math.max(0, -s); // wide middle, rounder crown
  // Arms: soft bulges hanging just below the sides.
  const arm = (centre: number) => Math.exp(-((angleDiff(a, centre) / 0.28) ** 2));
  r += 9 * (arm(Math.PI * 0.12) + arm(Math.PI * 0.88));
  // Feet: two lobes either side of the bottom, a dip between them.
  const foot = (centre: number) => Math.exp(-((angleDiff(a, centre) / 0.2) ** 2));
  r += 19 * (foot(Math.PI * 0.385) + foot(Math.PI * 0.615));
  r -= 14 * Math.exp(-((angleDiff(a, Math.PI / 2) / 0.08) ** 2));
  return r;
}

function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

const polar = (a: number, r: number): [number, number] => [CX + r * Math.cos(a), CY + r * Math.sin(a)];

// Where the outline is a foot, toes replace the fur: three round toes per foot.
const isFoot = (a: number): boolean => Math.abs(angleDiff(a, Math.PI * 0.385)) < 0.2 || Math.abs(angleDiff(a, Math.PI * 0.615)) < 0.2;

// Tufts all the way round. Each tuft: valley -> tip -> valley. Tips lean the way fur falls
// (down the sides, out from the crown), and the crown grows three long tufts.
function buildOutline(): string {
  const tufts: number[] = [];
  const N = 28;
  const start = -Math.PI / 2 - Math.PI / N; // a valley just left of the crown, so a tuft sits dead centre on top
  for (let i = 0; i < N; i++) tufts.push(start + (i * 2 * Math.PI) / N);

  const parts: string[] = [];
  let first: [number, number] | null = null;
  let prev: [number, number] = [0, 0];
  const cubic = (_p0: [number, number], c1: [number, number], c2: [number, number], p1: [number, number]) => parts.push(`C${fmt(c1[0])} ${fmt(c1[1])} ${fmt(c2[0])} ${fmt(c2[1])} ${fmt(p1[0])} ${fmt(p1[1])}`);

  for (let i = 0; i < N; i++) {
    const a0 = tufts[i];
    const a1 = tufts[(i + 1) % N] + (i + 1 === N ? 2 * Math.PI : 0);
    const mid = (a0 + a1) / 2;
    const v0 = polar(a0, baseRadius(a0) - 3);
    const v1 = polar(a1, baseRadius(a1) - 3);
    if (!first) {
      first = v0;
      parts.push(`M${fmt(v0[0])} ${fmt(v0[1])}`);
      prev = v0;
    }
    const top = Math.max(0, -Math.sin(mid)); // 1 at the crown
    const crown = Math.abs(angleDiff(mid, -Math.PI / 2)) < 0.42; // the three crown tufts
    if (isFoot(mid)) {
      // A round toe instead of a tuft.
      const tip = polar(mid, baseRadius(mid) + 7);
      const k = 0.62;
      const out = (p: [number, number], a: number, len: number): [number, number] => [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len];
      cubic(v0, out(v0, mid - 0.1, 7 * k), out(tip, mid - Math.PI / 2, 5), tip);
      cubic(tip, out(tip, mid + Math.PI / 2, 5), out(v1, mid + 0.1, 7 * k), v1);
      prev = v1;
      continue;
    }
    const bottom = Math.max(0, Math.sin(mid));
    const len = crown ? 17 + 5 * top : 10 + 3 * top - 3 * bottom;
    // Fur falls: down the sides, splayed out from the crown, blended so no tuft kinks.
    const sideLean = 0.26 * Math.cos(mid);
    const crownLean = angleDiff(mid, -Math.PI / 2) * 0.55;
    const w = Math.min(1, Math.max(0, (top - 0.55) / 0.4));
    const lean = (1 - w) * sideLean + w * crownLean;
    const tipA = mid + lean;
    const tip = polar(tipA, baseRadius(mid) + len);
    // Valley -> tip bows out; tip -> valley comes back in tighter: a hooked, hand-inked tuft.
    const c1 = polar(a0 + (mid - a0) * 0.35, baseRadius(a0) + len * 0.45);
    const c2 = polar(tipA - 0.035, baseRadius(mid) + len * 0.8);
    const c3 = polar(tipA + 0.025, baseRadius(mid) + len * 0.6);
    const c4 = polar(a1 - (a1 - mid) * 0.3, baseRadius(a1) + len * 0.25);
    cubic(prev, c1, c2, tip);
    cubic(tip, c3, c4, v1);
    prev = v1;
  }
  parts.push("Z");
  return parts.join(" ");
}

function buildDetail(): string {
  const strokes: string[] = [];
  const flick = (a: number, r: number, len: number, lean: number) => {
    const p0 = polar(a, r);
    const p1 = polar(a + lean, r + len);
    const c = polar(a + lean * 0.5, r + len * 0.6);
    return `M${fmt(p0[0])} ${fmt(p0[1])} Q${fmt(c[0])} ${fmt(c[1])} ${fmt(p1[0])} ${fmt(p1[1])}`;
  };
  // A few fur flicks inside the rim, low on the body, so the face stays clean.
  for (const a of [Math.PI * 0.22, Math.PI * 0.3, Math.PI * 0.7, Math.PI * 0.78, Math.PI * 0.5 - 0.22, Math.PI * 0.5 + 0.22]) {
    const side = Math.sign(Math.cos(a)) || 1;
    strokes.push(flick(a, baseRadius(a) - 26, 10, 0.1 * side));
  }
  // Arms: a crease from each shoulder down to the hand, and two finger lines.
  for (const side of [1, -1]) {
    const shoulder = [CX + side * 50, CY - 14] as const;
    const elbow = [CX + side * 60, CY + 12] as const;
    const hand = [CX + side * 56, CY + 38] as const;
    strokes.push(`M${fmt(shoulder[0])} ${fmt(shoulder[1])} Q${fmt(elbow[0])} ${fmt(elbow[1])} ${fmt(hand[0])} ${fmt(hand[1])}`);
    for (const dx of [6, 12]) strokes.push(`M${fmt(hand[0] + side * dx * 0.6)} ${fmt(hand[1] - 2)} L${fmt(hand[0] + side * dx)} ${fmt(hand[1] + 4)}`);
  }
  // Toe creases: two per foot.
  for (const foot of [Math.PI * 0.385, Math.PI * 0.615]) {
    for (const off of [-0.075, 0.075]) {
      const a = foot + off;
      const p0 = polar(a, baseRadius(a) - 9);
      const p1 = polar(a, baseRadius(a) + 2);
      strokes.push(`M${fmt(p0[0])} ${fmt(p0[1])} L${fmt(p1[0])} ${fmt(p1[1])}`);
    }
  }
  // A soft belly patch, lighter, where the drawing's fur parts.
  return `<path fill="none" stroke="#000000" stroke-opacity="0.18" stroke-width="2.8" stroke-linecap="round" d="${strokes.join(" ")}"/>`;
}


/** The outline the face is solved against. */
export const SQUISHFOOT_D: string = buildOutline();

/** Drawn over the body's gradient; not part of the outline, so it never moves the face. */
export const SQUISHFOOT_DETAIL: string = buildDetail();
