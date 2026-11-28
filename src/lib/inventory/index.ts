import { sampleInventoryProvider } from './sample';
import type { InventoryProvider } from './types';

export * from './types';

let provider: InventoryProvider = sampleInventoryProvider;

export function getInventoryProvider(): InventoryProvider {
  return provider;
}

export function setInventoryProvider(next: InventoryProvider): void {
  provider = next;
}
