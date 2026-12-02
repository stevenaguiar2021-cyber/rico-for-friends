import type { Pose } from './art'

const idle: Pose = { eyes: 'open', mouth: 'cat', motion: 'breathe' }

const POSES: Record<string, Pose> = {
  idle,
  sleeping: { eyes: 'closed', mouth: 'flat-small', motion: 'sleep', extra: 'zzz' },
  waking: { eyes: 'sleepy', mouth: 'o-small', motion: 'breathe' },
  listening: { eyes: 'open', gaze: [0.35, -0.1], mouth: 'cat', motion: 'tilt' },
  thinking: { eyes: 'open', gaze: [0.55, -0.7], mouth: 'side', motion: 'tilt', extra: 'dots' },
  searching: { eyes: 'open', scan: true, mouth: 'small', motion: 'breathe' },
  working: { eyes: 'open', gaze: [0.1, 0.45], mouth: 'cat', motion: 'bounce' },
  excited: { eyes: 'star', mouth: 'grin', motion: 'bounce', extra: 'sparkles', blush: 0.8 },
  surprised: { eyes: 'wide', mouth: 'o', motion: 'pop' },
  suspicious: { eyes: 'squint', gaze: [0.6, 0], mouth: 'flat', motion: 'breathe' },
  angry: { eyes: 'angry', mouth: 'frown', motion: 'shake' },
  drowsy: { eyes: 'sleepy', mouth: 'flat-small', motion: 'sleep' },
  happy: { eyes: 'happy', mouth: 'smile', motion: 'breathe', blush: 0.75 },
  curious: { eyes: 'open', gaze: [0.4, -0.35], mouth: 'o-small', motion: 'tilt' },
  confused: { eyes: 'open', gaze: [-0.3, -0.4], mouth: 'wavy', motion: 'tilt', extra: 'sweat' },
  bored: { eyes: 'sleepy', gaze: [0.5, 0.2], mouth: 'flat', motion: 'breathe' },
  proud: { eyes: 'happy', mouth: 'smile', motion: 'pop', extra: 'sparkles', blush: 0.7 },
  shy: { eyes: 'open', gaze: [-0.35, 0.6], mouth: 'small', motion: 'breathe', blush: 1 },
  sad: { eyes: 'sad', gaze: [0, 0.5], mouth: 'frown', motion: 'sleep' },
  laughing: { eyes: 'happy', mouth: 'grin', motion: 'wiggle', blush: 0.8 },
  scared: { eyes: 'wide', mouth: 'wavy', motion: 'shake', extra: 'sweat' },
  playful: { eyes: 'wink', mouth: 'tongue', motion: 'wiggle', blush: 0.7 },
  celebrate: { eyes: 'happy', mouth: 'grin', motion: 'bounce', extra: 'sparkles', blush: 0.8 },
  orbit: { eyes: 'open', scan: true, mouth: 'cat', motion: 'tilt' },
  radar: { eyes: 'open', scan: true, mouth: 'small', motion: 'breathe' },
  progress: { eyes: 'open', gaze: [0.1, 0.45], mouth: 'cat', motion: 'bounce' },
  spawning: { eyes: 'star', mouth: 'smile', motion: 'pop', extra: 'sparkles' },
  humming: { eyes: 'happy', mouth: 'small', motion: 'tilt' },
  loading: { eyes: 'open', gaze: [0.55, -0.7], mouth: 'small', motion: 'breathe', extra: 'dots' },
  dictating: { eyes: 'open', gaze: [0.35, -0.1], mouth: 'o-small', motion: 'tilt' },
  writing: { eyes: 'open', gaze: [0.1, 0.55], mouth: 'cat', motion: 'bounce' },
  sending: { eyes: 'happy', mouth: 'smile', motion: 'pop' },
  receiving: { eyes: 'open', mouth: 'o-small', motion: 'pop' },
  uploading: { eyes: 'open', gaze: [0.2, -0.6], mouth: 'cat', motion: 'bounce' },
  notifying: { eyes: 'open', mouth: 'smile', motion: 'bounce', extra: 'alert' },
  alerting: { eyes: 'wide', mouth: 'wavy', motion: 'shake', extra: 'alert' },
  dragging: { eyes: 'wide', mouth: 'o-small', motion: 'tilt' },
  bouncing: { eyes: 'happy', mouth: 'smile', motion: 'bounce' },
  'powering-down': { eyes: 'sleepy', mouth: 'flat-small', motion: 'sleep' },
}

export function poseFor(state: string | undefined): Pose {
  return (state && POSES[state]) || idle
}
