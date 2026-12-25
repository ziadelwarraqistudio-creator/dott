export type Playback = {
  paused: boolean;
  hover: number | null;
  selection: number | null;
  holdUntil: number;
  time: number;
};

const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t*t*(3-2*t);
};

// Wide view, six individual approaches, then a connected overview.
export function sampleShowcase(time: number) {
  const phase = time % 45;
  if (phase < 4) return { index: null, focus: 0, connected: smooth(phase/3) };
  if (phase >= 40) return { index: null, focus: 0, connected: 1 };
  const local = (phase-4)/6;
  const index = Math.min(5, Math.floor(local));
  const position = local-index;
  const focus = smooth(position/.23) * smooth((1-position)/.23);
  return { index, focus, connected: .55 + .45*focus };
}
