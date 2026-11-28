'use client';

import { useEffect } from 'react';
import { RESIDENTIAL_FLOORS } from '@/lib/architecture/constants';
import { sceneBus } from '@/lib/sceneBus';
import { useAurelStore } from '@/store/useAurelStore';

export function useShowroomKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const s = useAurelStore.getState();
      if (s.form || (s.panel && s.panel !== 'search')) return;
      if (s.introPhase !== 'ready') {
        if (e.key === 'Escape' || e.key === ' ') sceneBus.emit({ type: 'skipIntro' });
        return;
      }
      const walk = s.nav.mode === 'WALKTHROUGH';
      const step = (dir: 1 | -1) => {
        if (s.nav.mode === 'FLOOR' || s.nav.mode === 'APARTMENT') {
          const next = Math.max(1, Math.min(RESIDENTIAL_FLOORS, (s.nav.level ?? 1) + dir));
          s.navigate({ mode: 'FLOOR', level: next });
        } else if (s.nav.mode === 'BUILDING' || s.nav.mode === 'EXPLODED') {
          const cur = s.hoveredLevel ?? (dir > 0 ? 0 : RESIDENTIAL_FLOORS + 1);
          s.setHoveredLevel(Math.max(1, Math.min(RESIDENTIAL_FLOORS, cur + dir)));
          s.setPointer(window.innerWidth * 0.62, window.innerHeight * 0.42, false);
        }
      };
      switch (e.key) {
        case 'Escape':
          if (document.pointerLockElement) return;
          if (s.panel === 'search') s.setPanel(null);
          else s.back();
          break;
        case 'Enter':
          if (s.nav.mode === 'BUILDING' && s.hoveredLevel !== null && document.activeElement === document.body) s.navigate({ mode: 'FLOOR', level: s.hoveredLevel });
          break;
        case 'ArrowLeft':
          if (walk) return;
          e.preventDefault();
          sceneBus.emit({ type: 'rotate', delta: Math.PI / 10 });
          break;
        case 'ArrowRight':
          if (walk) return;
          e.preventDefault();
          sceneBus.emit({ type: 'rotate', delta: -Math.PI / 10 });
          break;
        case 'ArrowUp':
          if (walk) return;
          e.preventDefault();
          step(1);
          break;
        case 'ArrowDown':
          if (walk) return;
          e.preventDefault();
          step(-1);
          break;
        case '+':
        case '=':
          if (!walk) sceneBus.emit({ type: 'zoom', factor: 1.25 });
          break;
        case '-':
        case '_':
          if (!walk) sceneBus.emit({ type: 'zoom', factor: 0.8 });
          break;
        case 'r':
        case 'R':
          if (!walk) sceneBus.emit({ type: 'reset' });
          break;
        case 'e':
        case 'E':
          if (!walk) s.navigate(s.nav.mode === 'EXPLODED' ? { mode: 'BUILDING' } : { mode: 'EXPLODED' });
          break;
        case 'n':
        case 'N':
          s.setCycle(false);
          s.setTime(s.time < 6 || s.time > 19.2 ? 14.5 : 21.6);
          break;
        case 'f':
        case 'F':
          if (document.fullscreenElement) void document.exitFullscreen();
          else void document.documentElement.requestFullscreen?.().catch(() => {});
          break;
        case '/':
          e.preventDefault();
          s.setPanel('search');
          break;
        case '?':
          s.setPanel('help');
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
