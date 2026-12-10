interface CacheEntry<T> {
  value: T;
  savedAt: string;
  expiresAt: number;
}

export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();

  constructor(private readonly ttlMs: number) {}

  getFresh(key: string): { value: T; savedAt: string } | null {
    const entry = this.store.get(key);
    if (!entry || entry.expiresAt <= Date.now()) {
      return null;
    }
    return { value: entry.value, savedAt: entry.savedAt };
  }

  // Returns expired data so partner outages degrade gracefully instead of crashing.
  getStale(key: string): { value: T; savedAt: string } | null {
    const entry = this.store.get(key);
    if (!entry) {
      return null;
    }
    return { value: entry.value, savedAt: entry.savedAt };
  }

  set(key: string, value: T): string {
    const savedAt = new Date().toISOString();
    this.store.set(key, {
      value,
      savedAt,
      expiresAt: Date.now() + this.ttlMs,
    });
    return savedAt;
  }
}
