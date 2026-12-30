import { createMMKV, type MMKV } from 'react-native-mmkv';

/**
 * Low-level MMKV storage wrapper (react-native-mmkv v4 / Nitro).
 * All app persistence must go through dedicated storage services.
 */
const instance: MMKV = createMMKV({
  id: 'student-attendance-app',
});

export const mmkvStorage = {
  getString(key: string): string | undefined {
    return instance.getString(key);
  },

  setString(key: string, value: string): void {
    instance.set(key, value);
  },

  getBoolean(key: string): boolean | undefined {
    return instance.getBoolean(key);
  },

  setBoolean(key: string, value: boolean): void {
    instance.set(key, value);
  },

  getObject<T>(key: string): T | null {
    const raw = instance.getString(key);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      instance.remove(key);
      return null;
    }
  },

  setObject<T>(key: string, value: T): void {
    instance.set(key, JSON.stringify(value));
  },

  getNumber(key: string): number | undefined {
    return instance.getNumber(key);
  },

  setNumber(key: string, value: number): void {
    instance.set(key, value);
  },

  contains(key: string): boolean {
    return instance.contains(key);
  },

  remove(key: string): void {
    instance.remove(key);
  },

  clearAll(): void {
    instance.clearAll();
  },
};
