import type { PlanetState, Inventory, ResourceId } from '@/types/game-state';
import {
  CLICK_MINE_AMOUNT,
  MINER_ORE_PER_TICK,
  MINER_COAL_EVERY_N_TICKS,
  FIRST_MINER_COST,
  COPPER_MINE_CADENCE,
  ROBOTICS_LAB_MINING_BONUS,
  DRONE_MINING_SPEED_MULT,
} from '@/core/constants';
import { PLANET_TYPES_BY_ID } from '@/data/planets';

function add(inv: Inventory, id: ResourceId, amount: number): Inventory {
  return { ...inv, [id]: (inv[id] ?? 0) + amount };
}

export function clickMine(planet: PlanetState): PlanetState {
  const amount = planet.tech.unlockedNodes.mining_yield_1 ? 2 : CLICK_MINE_AMOUNT;
  return { ...planet, inventory: add(planet.inventory, 'iron_ore', amount) };
}

export function tickMining(planet: PlanetState, prestigeSpeed = 1.0): PlanetState {
  if (planet.mining.workers === 0) return planet;

  const nextTick = planet.mining.tickCount + 1;
  const coalCadence = planet.tech.unlockedNodes.coal_cadence_1 ? 2 : MINER_COAL_EVERY_N_TICKS;
  let techMult = 1.0;
  if (planet.tech.unlockedNodes.robotics_lab) techMult += ROBOTICS_LAB_MINING_BONUS;
  if (planet.tech.unlockedNodes.drone_mining) techMult *= DRONE_MINING_SPEED_MULT;
  const miningMult = (PLANET_TYPES_BY_ID[planet.typeId]?.miningMultiplier ?? 1.0) * prestigeSpeed * techMult;
  let inv = add(planet.inventory, 'iron_ore', Math.floor(MINER_ORE_PER_TICK * planet.mining.workers * miningMult));

  if (nextTick % coalCadence === 0) {
    inv = add(inv, 'coal', planet.mining.workers);
  }

  // Copper ore when copper_mining tech is unlocked
  if (planet.tech.unlockedNodes.copper_mining && nextTick % COPPER_MINE_CADENCE === 0) {
    inv = add(inv, 'copper_ore', planet.mining.workers);
  }

  return { ...planet, inventory: inv, mining: { ...planet.mining, tickCount: nextTick } };
}

export function buyMiner(planet: PlanetState): PlanetState | null {
  if (planet.credits < FIRST_MINER_COST) return null;
  if (planet.mining.workers >= planet.mining.maxWorkers) return null;
  return {
    ...planet,
    credits: planet.credits - FIRST_MINER_COST,
    mining: { ...planet.mining, workers: planet.mining.workers + 1 },
  };
}
