import type { PlanetState, TechNodeId } from '@/types/game-state';
import { TECH_BY_ID } from '@/data/tech-tree';
import { RP_PER_TICK, COLONY_EXPANSION_BONUS, RESEARCH_LAB_MULTIPLIER, RESEARCH_SATELLITE_RP_MULT, MAX_LAB_EQUIPMENT_LEVEL, LAB_EQUIPMENT_COSTS, LAB_EQUIPMENT_RP_BONUS } from '@/core/constants';

/** Add RP_PER_TICK research points to the planet each tick.
 *  Lab equipment: +0.25/tick per level (additive to base).
 *  research_lab: 1.5x; research_satellite: 2x (stacks multiplicatively). */
export function tickResearchPoints(planet: PlanetState, influenceBoost = 1.0): PlanetState {
  const labMultiplier = planet.tech.unlockedNodes.research_lab ? RESEARCH_LAB_MULTIPLIER : 1.0;
  const satelliteMultiplier = planet.tech.unlockedNodes.research_satellite ? RESEARCH_SATELLITE_RP_MULT : 1.0;
  const equipmentBonus = (planet.tech.labEquipmentLevel ?? 0) * LAB_EQUIPMENT_RP_BONUS;
  const rpGain = (RP_PER_TICK + equipmentBonus) * labMultiplier * satelliteMultiplier * influenceBoost;
  return {
    ...planet,
    tech: { ...planet.tech, researchPoints: planet.tech.researchPoints + rpGain },
  };
}

/** Current RP generation per tick (for display). */
export function getRpPerTick(planet: PlanetState, influenceBoost = 1.0): number {
  const labMultiplier = planet.tech.unlockedNodes.research_lab ? RESEARCH_LAB_MULTIPLIER : 1.0;
  const satelliteMultiplier = planet.tech.unlockedNodes.research_satellite ? RESEARCH_SATELLITE_RP_MULT : 1.0;
  const equipmentBonus = (planet.tech.labEquipmentLevel ?? 0) * LAB_EQUIPMENT_RP_BONUS;
  return (RP_PER_TICK + equipmentBonus) * labMultiplier * satelliteMultiplier * influenceBoost;
}

/** Buy next lab equipment level. Returns updated planet or null on failure. */
export function buyLabEquipment(planet: PlanetState): PlanetState | null {
  const level = planet.tech.labEquipmentLevel ?? 0;
  if (level >= MAX_LAB_EQUIPMENT_LEVEL) return null;
  const cost = LAB_EQUIPMENT_COSTS[level];
  if (planet.credits < cost) return null;
  return {
    ...planet,
    credits: planet.credits - cost,
    tech: { ...planet.tech, labEquipmentLevel: level + 1 },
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
