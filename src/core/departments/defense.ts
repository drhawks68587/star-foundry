import type { PlanetState, GameMode } from '@/types/game-state';
import {
  TURRET_DEFENSE_PER_LEVEL,
  WALL_DEFENSE_PER_LEVEL,
  RAID_INTERVAL_TICKS,
  BASE_RAID_STRENGTH,
  RAID_STRENGTH_GROWTH,
  TURRET_COSTS,
  WALL_COSTS,
  MAX_TURRET_LEVEL,
  MAX_WALL_LEVEL,
  RAID_RESOURCE_LOSS,
  AUTO_DEFENSE_RATING_BONUS,
  HOSTILE_PLANET_RAID_INTERVAL,
} from '@/core/constants';

export function getDefenseRating(planet: PlanetState): number {
  const autoBonus = planet.tech.unlockedNodes.auto_defense ? AUTO_DEFENSE_RATING_BONUS : 0;
  return (
    planet.defense.turretLevel * TURRET_DEFENSE_PER_LEVEL +
    planet.defense.wallLevel * WALL_DEFENSE_PER_LEVEL +
    autoBonus
  );
}

export function getRaidStrength(planet: PlanetState): number {
  return BASE_RAID_STRENGTH + planet.defense.raidsSurvived * RAID_STRENGTH_GROWTH;
}

/** Tick the defense system. Raids only occur in 'standard' mode. */
export function tickDefense(planet: PlanetState, mode: GameMode, hostileMode = false): PlanetState {
  if (mode !== 'standard') return planet;

  const raidInterval = hostileMode ? HOSTILE_PLANET_RAID_INTERVAL : RAID_INTERVAL_TICKS;
  const nextTick = planet.defense.raidTickCount + 1;

  if (nextTick < raidInterval) {
    return { ...planet, defense: { ...planet.defense, raidTickCount: nextTick } };
  }

  // Raid event!
  const survived = getDefenseRating(planet) >= getRaidStrength(planet);

  if (survived) {
    return {
      ...planet,
      defense: { ...planet.defense, raidTickCount: 0, raidsSurvived: planet.defense.raidsSurvived + 1 },
    };
  }

  // Raid wins — lose resources across all inventory slots
  const inv = { ...planet.inventory };
  for (const key of Object.keys(inv) as (keyof typeof inv)[]) {
    const val = inv[key] ?? 0;
    inv[key] = Math.max(0, val - RAID_RESOURCE_LOSS);
  }

  return {
    ...planet,
    inventory: inv,
    defense: { ...planet.defense, raidTickCount: 0, raidsLost: planet.defense.raidsLost + 1 },
  };
}

export function buyTurretUpgrade(planet: PlanetState): PlanetState | null {
  const { turretLevel } = planet.defense;
  if (turretLevel >= MAX_TURRET_LEVEL) return null;
  const cost = TURRET_COSTS[turretLevel];
  if (planet.credits < cost) return null;
  return {
    ...planet,
    credits: planet.credits - cost,
    defense: { ...planet.defense, turretLevel: turretLevel + 1 },
  };
}

export function buyWallUpgrade(planet: PlanetState): PlanetState | null {
  const { wallLevel } = planet.defense;
  if (wallLevel >= MAX_WALL_LEVEL) return null;
  const cost = WALL_COSTS[wallLevel];
  if (planet.credits < cost) return null;
  return {
    ...planet,
    credits: planet.credits - cost,
    defense: { ...planet.defense, wallLevel: wallLevel + 1 },
  };
}
