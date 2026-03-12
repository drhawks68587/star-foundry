import Decimal from 'break_infinity.js';
import type { PlanetState } from '@/types/game-state';
import { RESOURCES } from '@/data/resources';

/**
 * Sell up to `amount` units of resourceId.
 * Uses Decimal arithmetic to future-proof for exponential scaling.
 */
export function sellResource(planet: PlanetState, resourceId: string, amount: number): PlanetState {
  const def = RESOURCES[resourceId as keyof typeof RESOURCES];
  if (!def || def.sellPrice === 0) return planet;

  const available = planet.inventory[resourceId as keyof typeof planet.inventory] ?? 0;
  if (available <= 0) return planet;

  const sellAmount = Math.min(amount, available);
  const earned = new Decimal(sellAmount).mul(def.sellPrice).toNumber();

  return {
    ...planet,
    credits: planet.credits + earned,
    inventory: { ...planet.inventory, [resourceId]: available - sellAmount },
  };
}
