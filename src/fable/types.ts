export interface FableAct {
  id: string;
  numeral: string;
  title: string;
  start: number;
  end: number;
  caption: string;
}

export const TOTAL_DURATION = 44.0;

export const MORAL_TEXT = 'Cleverness is stronger than greed and strength.';

export const FABLE_ACTS: FableAct[] = [
  {
    id: 'encounter',
    numeral: 'I',
    title: 'The Encounter',
    start: 0.0,
    end: 9.5,
    caption: 'A calm fox carrying berries meets a proud wolf blocking the forest path.',
  },
  {
    id: 'boast',
    numeral: 'II',
    title: 'The Boast',
    start: 9.5,
    end: 18.5,
    caption: 'Thinking ahead, the fox points toward a giant boulder guarding golden berries.',
  },
  {
    id: 'path',
    numeral: 'III',
    title: 'The Quiet Path',
    start: 18.5,
    end: 29.0,
    caption: 'While the wolf strains with brute force, the fox strolls the hidden side trail.',
  },
  {
    id: 'outsmarted',
    numeral: 'IV',
    title: 'Outsmarted',
    start: 29.0,
    end: 36.5,
    caption: 'The wolf rolls the stone aside—only to find the fox waving kindly from above.',
  },
  {
    id: 'moral',
    numeral: 'V',
    title: 'The Moral',
    start: 36.5,
    end: 44.0,
    caption: 'Cleverness is stronger than greed and strength.',
  },
];

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function invLerp(a: number, b: number, v: number): number {
  if (a === b) return 0;
  return clamp((v - a) / (b - a), 0, 1);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = invLerp(edge0, edge1, x);
  return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

export function easeOutBack(t: number): number {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function getActAtTime(t: number): FableAct {
  for (let i = FABLE_ACTS.length - 1; i >= 0; i--) {
    if (t >= FABLE_ACTS[i].start) {
      return FABLE_ACTS[i];
    }
  }
  return FABLE_ACTS[0];
}
