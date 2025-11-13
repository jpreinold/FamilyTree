export type StorageListener<T> = (value: T | null) => void;

export interface StorageAdapter<T> {
  load: () => T | null;
  save: (value: T) => void;
  clear: () => void;
  subscribe: (listener: StorageListener<T>) => () => void;
}

const isBrowser = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

export const createLocalStorageAdapter = <T>(key: string): StorageAdapter<T> => {
  const listeners = new Set<StorageListener<T>>();

  const notify = (value: T | null) => {
    listeners.forEach((listener) => {
      listener(value);
    });
  };

  const load = (): T | null => {
    if (!isBrowser) {
      return null;
    }

    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as T;
    } catch (error) {
      console.error(`Failed to parse localStorage key "${key}"`, error);
      return null;
    }
  };

  const save = (value: T) => {
    if (!isBrowser) {
      return;
    }

    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      notify(value);
    } catch (error) {
      console.error(`Failed to persist localStorage key "${key}"`, error);
    }
  };

  const clear = () => {
    if (!isBrowser) {
      return;
    }

    try {
      window.localStorage.removeItem(key);
      notify(null);
    } catch (error) {
      console.error(`Failed to clear localStorage key "${key}"`, error);
    }
  };

  const subscribe = (listener: StorageListener<T>) => {
    listeners.add(listener);

    if (isBrowser) {
      const storageHandler = (event: StorageEvent) => {
        if (event.storageArea === window.localStorage && event.key === key) {
          try {
            const value = event.newValue ? (JSON.parse(event.newValue) as T) : null;
            listener(value);
          } catch (error) {
            console.error(`Failed to parse storage event for key "${key}"`, error);
          }
        }
      };

      window.addEventListener('storage', storageHandler);

      return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', storageHandler);
      };
    }

    return () => {
      listeners.delete(listener);
    };
  };

  return {
    load,
    save,
    clear,
    subscribe,
  };
};

export const FAMILY_TREE_STORAGE_KEY = 'family-tree/snapshot';

