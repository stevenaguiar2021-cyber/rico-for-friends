import { forwardRef, memo, useId, useImperativeHandle, useMemo, useRef } from "react";
import { avatarMarks, type AvatarKind } from "@/lib/avatar-marks";
import { t } from "@/lib/i18n";
import { bodyName } from "@/lib/mascot-names";
import { ACTIVE_STATES } from "../mascot-motion";
import type { CursorState } from "../CursorAvatar";
import { DEFAULT_BODY_COLOR, drawMascot, extra, hasFlatDrawing, paletteFrom, type Pose, type RicoCharacterId } from "./art";
import { poseFor } from "./poses";
import "./rico-mascot.css";

export type RicoMascotHandle = {
  blink: () => void;
  spin: (durationMs?: number) => void;
  setExpression: (index: number) => void;
};

/** Characters rendered in 3D (scripts/mascots-3d); each has an open, closed and happy frame in public/mascots. */
export const RENDERED_3D: ReadonlySet<RicoCharacterId> = new Set<RicoCharacterId>(["cursor", "glo", "kami", "bolt", "spike", "lux", "wendigo-whisper", "chupacrab", "krakenling", "gloomgazer", "nessie"]);

type Frame = "open" | "closed" | "happy";

function frameFor(pose: Pose): Frame {
  if (pose.eyes === "happy" || pose.eyes === "wink") return "happy";
  if (pose.eyes === "closed" || pose.eyes === "sleepy") return "closed";
  return "open";
}

const frameUrl = (character: RicoCharacterId, frame: Frame) => `${import.meta.env.BASE_URL ?? "/"}mascots/${character}-${frame}.webp`;

export type RicoMascotProps = {
  character: RicoCharacterId;
  /** `#rrggbb` body colour. */
  color: string;
  /** A custom `#rrggbb` body colour: the 3D render is turned to its hue. */
  tint?: string;
  state?: string;
  size?: number | string;
  label?: string | null;
  animated?: boolean;
  ground?: boolean;
  kind?: AvatarKind;
  /** A chosen eye and mouth colour; left out, the eyes are glossy ink. */
  faceInk?: string;
};

function hue(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function pulse(el: HTMLElement | null, className: string, ms: number) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
  window.setTimeout(() => el.classList.remove(className), ms);
}

function RicoMascotComponent(
  { character, color, tint, state = "idle", size = 44, label, animated, ground = false, kind, faceInk }: RicoMascotProps,
  ref: React.Ref<RicoMascotHandle>,
) {
  const uid = "rm" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const host = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => ({
    blink: () => pulse(host.current, "rm-blink-now", 240),
    spin: (durationMs = 700) => pulse(host.current, "rm-spin", durationMs),
    setExpression: () => {},
  }));

  const pose = poseFor(state);
  const rendered = RENDERED_3D.has(character) && !(faceInk && hasFlatDrawing(character));
  const markup = useMemo(
    () => ({ __html: rendered ? "" : drawMascot({ character, palette: paletteFrom(color), pose: poseFor(state), id: uid, ground, faceInk }) }),
    [rendered, character, color, state, uid, ground, faceInk],
  );
  const overlay = useMemo(
    () => (rendered && pose.extra ? { __html: `<svg viewBox="0 0 200 200" class="rm-overlay" aria-hidden="true">${extra(pose.extra, paletteFrom("#5b5b60"))}</svg>` } : null),
    [rendered, pose.extra],
  );

  const h = hash(uid);
  const live = animated ?? ACTIVE_STATES.has(state as CursorState);
  const name = label === undefined ? t("mascot.label", { name: bodyName(character) }) : label;
  const dimension = typeof size === "number" ? `${size}px` : size;
  const hostProps = {
    ref: host,
    ...avatarMarks(kind, "mascot"),
    "data-bot-state": state,
    className: `rm${rendered ? " rm-3d" : ""}${live ? " rm-live" : ""}${animated === false ? " rm-still" : ""}`,
    style: {
      width: dimension,
      height: dimension,
      filter: rendered && tint ? `hue-rotate(${Math.round(hue(tint) - hue(DEFAULT_BODY_COLOR[character]))}deg)` : undefined,
      ["--rm-blink" as string]: `${(4.2 + (h % 23) / 10).toFixed(1)}s`,
      ["--rm-delay" as string]: `-${((h >>> 5) % 50) / 10}s`,
    },
    role: name ? "img" : undefined,
    "aria-label": name ?? undefined,
    "aria-hidden": name ? undefined : true,
  };
  if (!rendered) return <span {...hostProps} dangerouslySetInnerHTML={markup} />;
  const frame = frameFor(pose);
  return (
    <span {...hostProps}>
      <span className={`rm-root rm-m-${pose.motion}`}>
        <img className={frame === "open" ? "rm-frame rm-frame-open" : "rm-frame"} src={frameUrl(character, frame)} alt="" draggable={false} decoding="async" loading="lazy" />
        {frame === "open" && <img className="rm-frame rm-frame-blink" src={frameUrl(character, "closed")} alt="" draggable={false} decoding="async" loading="lazy" />}
      </span>
      {overlay && <span className="rm-extra" dangerouslySetInnerHTML={overlay} />}
    </span>
  );
}

export const RicoMascot = memo(forwardRef(RicoMascotComponent));
