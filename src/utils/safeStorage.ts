/**
 * Safe browser storage and Firestore payload helpers.
 * Prevents white-screen crashes from corrupted localStorage, QuotaExceededError,
 * invalid Firestore document IDs, or `undefined` field values in Firestore writes.
 */

const FIRESTORE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readLocalStorageJSON<T>(
  key: string,
  fallback: T,
  validator?: (parsed: unknown) => parsed is T,
  storage?: Pick<Storage, 'getItem'> | null
): T {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return fallback;
    const raw = store.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (validator) {
      return validator(parsed) ? parsed : fallback;
    }
    if (Array.isArray(fallback)) {
      return (Array.isArray(parsed) ? parsed : fallback) as T;
    }
    if (isPlainObject(fallback)) {
      return (isPlainObject(parsed) ? { ...fallback, ...parsed } : fallback) as T;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writeLocalStorageJSON(
  key: string,
  value: unknown,
  storage?: Pick<Storage, 'setItem'> | null
): boolean {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return false;
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeLocalStorageKey(
  key: string,
  storage?: Pick<Storage, 'removeItem'> | null
): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    store?.removeItem(key);
  } catch {
    // ignore storage removal errors
  }
}

export function isValidFirestoreDocId(docId: unknown): docId is string {
  return typeof docId === 'string' && FIRESTORE_ID_PATTERN.test(docId);
}

/**
 * Recursively strips `undefined` values, NaN/Infinity numbers, and functions so
 * Firestore `setDoc` never rejects with `Unsupported field value: undefined`.
 */
export function sanitizeFirestoreData<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined && typeof item !== 'function')
      .map((item) => sanitizeFirestoreData(item)) as unknown as T;
  }
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : 0) as unknown as T;
  }
  if (typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined || typeof v === 'function') continue;
      cleaned[k] = sanitizeFirestoreData(v);
    }
    return cleaned as T;
  }
  return value;
}
