import type { PlanetState, TechNodeId } from '@/types/game-state';
import { TECH_BY_ID } from '@/data/tech-tree';
import { RP_PER_TICK, COLONY_EXPANSION_BONUS, RESEARCH_LAB_MULTIPLIER } from '@/core/constants';

/** Add RP_PER_TICK research points to the planet each tick.
 *  When research_lab is unlocked, RP gain is multiplied by RESEARCH_LAB_MULTIPLIER (1.5x). */
export function tickResearchPoints(planet: PlanetState): PlanetState {
  const labMultiplier = planet.tech.unlockedNodes.research_lab ? RESEARCH_LAB_MULTIPLIER : 1.0;
  const rpGain = RP_PER_TICK * labMultiplier;
  return {
    ...planet,
    tech: { ...planet.tech, researchPoints: planet.tech.researchPoints + rpGain },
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
export function unlockTech(planet: PlanetState, nodeId: TechNodeId, costMultiplier = 1.0): PlanetState | null {
  const node = TECH_BY_ID[nodeId];

  if (!node) return null;
  if (planet.tech.unlockedNodes[nodeId]) return null;
  if (!node.requires.every((req) => planet.tech.unlockedNodes[req])) return null;
  const effectiveCost = Math.max(1, Math.floor(node.cost * costMultiplier));
  if (planet.tech.researchPoints < effectiveCost) return null;

  let updated: PlanetState = {
    ...planet,
    tech: {
      ...planet.tech,
      researchPoints: planet.tech.researchPoints - effectiveCost,
      unlockedNodes: { ...planet.tech.unlockedNodes, [nodeId]: true },
    },
  };

  // Side-effects for nodes that change other state immediately on unlock
  if (nodeId === 'miner_slot_2') {
    updated = { ...updated, mining: { ...updated.mining, maxWorkers: 2 } };
  }
  if (nodeId === 'colony_expansion_1') {
    updated = {
      ...updated,
      colony: { ...updated.colony, maxPopulation: updated.colony.maxPopulation + COLONY_EXPANSION_BONUS },
    };
  }

  return updated;
}
