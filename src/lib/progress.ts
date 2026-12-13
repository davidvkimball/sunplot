export interface Progress {
  solved: string[];
  current: number;
  sound: boolean;
  seenHelp: boolean;
}

const KEY = "sunplot:v1";

export function loadProgress(): Progress {
  const base: Progress = { solved: [], current: 0, sound: true, seenHelp: false };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const p = JSON.parse(raw);
    return {
      solved: Array.isArray(p.solved) ? p.solved.filter((s: unknown) => typeof s === "string") : [],
      current: Number.isInteger(p.current) && p.current >= 0 ? p.current : 0,
      sound: p.sound !== false,
      seenHelp: !!p.seenHelp,
    };
  } catch {
    return base;
  }
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Private mode or a sandboxed frame: play on without saving.
  }
}
