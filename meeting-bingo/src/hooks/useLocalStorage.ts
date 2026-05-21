import { useState } from 'react';

const SCHEMA_VERSION = 'v1';

/**
 * Persists a value in `localStorage` under `key`, namespaced with a schema
 * version key. If the stored schema version does not match `SCHEMA_VERSION`,
 * the stored value is discarded and `initialValue` is used instead.
 */
export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const versionKey = `${key}__version`;
      const savedVersion = window.localStorage.getItem(versionKey);

      if (savedVersion !== SCHEMA_VERSION) {
        window.localStorage.removeItem(key);
        window.localStorage.setItem(versionKey, SCHEMA_VERSION);
        return initialValue;
      }

      const item = window.localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = (value: T | ((prev: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch {
      // ignore write errors
    }
  };

  return [storedValue, setValue];
}
