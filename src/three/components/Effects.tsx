'use client';

import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type { ReactElement } from 'react';
import { QUALITY_PRESETS } from '@/lib/quality';
import { useAurelStore } from '@/store/useAurelStore';

export function Effects() {
  const quality = useAurelStore((s) => s.resolvedQuality);
  const intro = useAurelStore((s) => s.introPhase !== 'ready');
  const mode = useAurelStore((s) => s.nav.mode);
  const preset = QUALITY_PRESETS[quality];
  if (!preset.postprocessing) return null;
  const effects: ReactElement[] = [];
  if (preset.ao) {
    effects.push(
      <N8AO
        key="ao"
        aoRadius={mode === 'WALKTHROUGH' ? 0.9 : mode === 'BUILDING' || mode === 'EXPLODED' || mode === 'AMENITIES' ? 3.2 : 1.6}
        distanceFalloff={1.2}
        intensity={mode === 'WALKTHROUGH' ? 2.6 : 2.0}
        quality={quality === 'ultra' ? 'high' : 'medium'}
        halfRes={quality !== 'ultra'}
        depthAwareUpsampling
      />,
    );
  }
  if (preset.bloom) effects.push(<Bloom key="bloom" mipmapBlur intensity={0.5} luminanceThreshold={0.95} luminanceSmoothing={0.18} radius={0.72} />);
  if (preset.dof && intro) effects.push(<DepthOfField key="dof" worldFocusDistance={95} worldFocusRange={70} bokehScale={3.2} />);
  effects.push(<ToneMapping key="tm" mode={ToneMappingMode.ACES_FILMIC} />);
  if (!preset.multisampling) effects.push(<SMAA key="smaa" />);
  effects.push(<Vignette key="vig" offset={0.32} darkness={0.48} />);
  return (
    <EffectComposer multisampling={preset.multisampling} enableNormalPass={false}>
      {effects}
    </EffectComposer>
  );
}
