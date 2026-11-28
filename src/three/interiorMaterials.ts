import type { ThemeId } from '@/lib/interior/themes';
import { assets } from './assets';
import { createInteriorMaterials, type InteriorMaterials } from './materials';

const cache = new Map<ThemeId, InteriorMaterials>();

export function getInteriorMaterials(theme: ThemeId): InteriorMaterials {
  let m = cache.get(theme);
  if (!m) {
    m = createInteriorMaterials(theme, assets.textures, assets.textureSize || 512);
    cache.set(theme, m);
  }
  return m;
}
