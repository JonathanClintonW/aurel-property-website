'use client';

import { useEffect } from 'react';
import { useAurelStore } from '@/store/useAurelStore';

export function StoreHydrator() {
  useEffect(() => {
    void useAurelStore.persist.rehydrate();
  }, []);
  return null;
}
