/** Shared by the wheel and the scratch card, so both pick fairly from the same filtered list. */

/** A uniformly random index into a list of `n` items. `rand` is injectable for tests. */
export function pickIndex(n: number, rand: () => number = Math.random): number {
  if (n <= 0) throw new Error('pickIndex needs at least one option');
  return Math.min(n - 1, Math.floor(rand() * n));
}

export type PickMethod = 'wheel' | 'card';

const STORAGE_KEY = 'pickMethod';

/** The method last chosen on this phone, or the wheel if none was saved (or storage is blocked). */
export function readPickMethod(storage: Pick<Storage, 'getItem'> | null = safeStorage()): PickMethod {
  try {
    return storage?.getItem(STORAGE_KEY) === 'card' ? 'card' : 'wheel';
  } catch {
    return 'wheel';
  }
}

export function savePickMethod(method: PickMethod, storage: Pick<Storage, 'setItem'> | null = safeStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, method);
  } catch {
    // storage unavailable (private mode): the choice just won't be remembered
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}
