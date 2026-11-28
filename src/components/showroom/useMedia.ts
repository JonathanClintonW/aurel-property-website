'use client';

import { useEffect, useState } from 'react';

export function useMedia(query: string, initial = false): boolean {
  const [match, setMatch] = useState(initial);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

export function useIsMobile(): boolean {
  return useMedia('(max-width: 767px)');
}

export function useFinePointer(): boolean {
  return useMedia('(pointer: fine)');
}
