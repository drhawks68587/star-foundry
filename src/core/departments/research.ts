import type { PlanetState, TechNodeId } from '@/types/game-state';
import { TECH_BY_ID } from '@/data/tech-tree';
import { RP_PER_TICK } from '@/core/constants';

/** Add RP_PER_TICK research points to the planet each tick. */
export function tickResearchPoints(planet: PlanetState): PlanetState {
  return {
    ...planet,
    tech: { ...planet.tech, researchPoints: planet.tech.researchPoints + RP_PER_TICK },
  };
}

/**
 * Attempt to unlock a tech node.
 *
 * Returns updated PlanetState on success, null if any condition is not met:
 * - node already unlocked
 * - prerequisites not unlocked
 * - insufficient research points
 */
export function unlockTech(planet: PlanetState, nodeId: TechNodeId): PlanetState | null {
  const node = TECH_BY_ID[nodeId];

  if (!node) return null;
  if (planet.tech.unlockedNodes[nodeId]) return null;
  if (!node.requires.every((req) => planet.tech.unlockedNodes[req])) return null;
  if (planet.tech.researchPoints < node.cost) return null;

  let updated: PlanetState = {
    ...planet,
    tech: {
      ...planet.tech,
      researchPoints: planet.tech.researchPoints - node.cost,
      unlockedNodes: { ...planet.tech.unlockedNodes, [nodeId]: true },
    },
  };

  // Side-effects for nodes that change other state immediately on unlock
  if (nodeId === 'miner_slot_2') {
    updated = { ...updated, mining: { ...updated.mining, maxWorkers: 2 } };
  }

  return updated;
}
