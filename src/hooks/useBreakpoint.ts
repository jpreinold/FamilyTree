import { useCallback, useSyncExternalStore } from 'react';

const breakpointMap: Record<string, string> = {
  sm: '(min-width: 640px)',
  md: '(min-width: 768px)',
  lg: '(min-width: 1024px)',
  xl: '(min-width: 1280px)',
  '2xl': '(min-width: 1536px)',
};

export const useBreakpoint = (key: keyof typeof breakpointMap) => {
  const query = breakpointMap[key];

  const subscribe = useCallback(
    (callback: () => void) => {
      if (typeof window === 'undefined') {
        return () => {};
      }

      const mediaQueryList = window.matchMedia(query);
      const handler = () => callback();
      mediaQueryList.addEventListener('change', handler);

      return () => {
        mediaQueryList.removeEventListener('change', handler);
      };
    },
    [query]
  );

  const getSnapshot = useCallback(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.matchMedia(query).matches;
  }, [query]);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
};

export default useBreakpoint;

