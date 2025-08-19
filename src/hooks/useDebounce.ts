import { useRef, useEffect, useState } from 'react';

export const useDebounce = <T>(value: T, delay: number): T => {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, delay]);

  return debouncedValue;
};
