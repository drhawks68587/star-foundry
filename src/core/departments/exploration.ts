import type { PlanetState, Discovery, DiscoveryType } from '@/types/game-state';
import {
  EXPEDITION_COST,
  EXPEDITION_DURATION_TICKS,
  EXPLORATION_RESOURCE_GRANT,
  EXPLORATION_RP_GRANT,
  EXPLORATION_CREDITS_GRANT,
  MAX_DISCOVERY_HISTORY,
} from '@/core/constants';

export function canStartExpedition(planet: PlanetState): boolean {
  return !planet.exploration.expeditionActive && planet.credits >= EXPEDITION_COST;
}

export function startExpedition(planet: PlanetState): PlanetState | null {
  if (!canStartExpedition(planet)) return null;
  return {
    ...planet,
    credits: planet.credits - EXPEDITION_COST,
    exploration: { ...planet.exploration, expeditionActive: true, expeditionTickCount: 0 },
  };
}

function makeDiscovery(seed: number, tickCount: number): Discovery {
  const types: DiscoveryType[] = ['resources', 'research_points', 'credits'];
  const amounts = [EXPLORATION_RESOURCE_GRANT, EXPLORATION_RP_GRANT, EXPLORATION_CREDITS_GRANT];
  const roll = seed % 3;
  return { type: types[roll], amount: amounts[roll], discoveredAt: tickCount };
}

export function tickExploration(planet: PlanetState, tickSeed: number): PlanetState {
  const { expeditionActive, expeditionTickCount, expeditionsCompleted, discoveries } = planet.exploration;
  if (!expeditionActive) return planet;

  const nextTick = expeditionTickCount + 1;

  if (nextTick < EXPEDITION_DURATION_TICKS) {
    return { ...planet, exploration: { ...planet.exploration, expeditionTickCount: nextTick } };
  }

  // Expedition complete — add discovery and apply effect
  const discovery = makeDiscovery(tickSeed, planet.tickCount);
  const newDiscoveries = [discovery, ...discoveries].slice(0, MAX_DISCOVERY_HISTORY);

  let p: PlanetState = {
    ...planet,
    exploration: {
      expeditionActive: false,
      expeditionTickCount: 0,
      expeditionsCompleted: expeditionsCompleted + 1,
      discoveries: newDiscoveries,
    },
  };

  if (discovery.type === 'resources') {
    p = { ...p, inventory: { ...p.inventory, iron_ore: (p.inventory.iron_ore ?? 0) + discovery.amount } };
  } else if (discovery.type === 'research_points') {
    p = { ...p, tech: { ...p.tech, researchPoints: p.tech.researchPoints + discovery.amount } };
  } else {
    p = { ...p, credits: p.credits + discovery.amount };
  }

  return p;
}
