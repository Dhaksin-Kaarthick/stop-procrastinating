/** All visitors together may use this many times one visitor's daily limit. */
export const EVERYONE = 10;

/**
 * Counts uses per day, for each visitor and for everyone together.
 * Counts live in memory, so with several servers, or after a restart, this
 * slows abuse down but is not an exact cap.
 */
export function createLimiter() {
  let day = "";
  let used = new Map<string, number>();
  return function allow(visitor: string, kind: string, limit: number, today: string): boolean {
    if (today !== day) {
      day = today;
      used = new Map();
    }
    const mine = `${kind}|visitor|${visitor}`;
    const all = `${kind}|everyone`;
    if ((used.get(mine) ?? 0) >= limit || (used.get(all) ?? 0) >= limit * EVERYONE) return false;
    used.set(mine, (used.get(mine) ?? 0) + 1);
    used.set(all, (used.get(all) ?? 0) + 1);
    return true;
  };
}
