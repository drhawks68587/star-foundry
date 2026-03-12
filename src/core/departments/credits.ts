import Decimal from 'break_infinity.js';
import type { PlanetState, ResourceId } from '@/types/game-state';
import { RESOURCES } from '@/data/resources';
import { GEAR_VALUE_BONUS } from '@/core/constants';

/**
 * Returns the effective sell price for a resource, applying any active tech bonuses.
 * gear_value_1 adds GEAR_VALUE_BONUS (20C) to iron_gear's base price.
 */
function getEffectiveSellPrice(planet: PlanetState, resourceId: ResourceId): number {
  const base = RESOURCES[resourceId as keyof typeof RESOURCES]?.sellPrice ?? 0;
  if (resourceId === 'iron_gear' && planet.tech.unlockedNodes.gear_value_1) {
    return base + GEAR_VALUE_BONUS;
  }
  return base;
}

/**
 * Sell up to `amount` units of resourceId.
 * Uses Decimal arithmetic to future-proof for exponential scaling.
 * Applies tech bonuses to sell price via getEffectiveSellPrice.
 */
export function sellResource(planet: PlanetState, resourceId: string, amount: number, sellPriceMult = 1.0): PlanetState {
  const def = RESOURCES[resourceId as keyof typeof RESOURCES];
  if (!def || def.sellPrice === 0) return planet;

  const available = planet.inventory[resourceId as keyof typeof planet.inventory] ?? 0;
  if (available <= 0) return planet;

  const sellAmount = Math.min(amount, available);
  const price = getEffectiveSellPrice(planet, resourceId as ResourceId) * sellPriceMult;
  const earned = new Decimal(sellAmount).mul(price).toNumber();

  return {
    ...planet,
    credits: planet.credits + earned,
    inventory: { ...planet.inventory, [resourceId]: available - sellAmount },
  };
}
