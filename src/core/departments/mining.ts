import type { PlanetState, Inventory, ResourceId } from '@/types/game-state';
import {
  CLICK_MINE_AMOUNT,
  MINER_ORE_PER_TICK,
  MINER_COAL_EVERY_N_TICKS,
  FIRST_MINER_COST,
} from '@/core/constants';

function add(inv: Inventory, id: ResourceId, amount: number): Inventory {
  return { ...inv, [id]: (inv[id] ?? 0) + amount };
}

export function clickMine(planet: PlanetState): PlanetState {
  return { ...planet, inventory: add(planet.inventory, 'iron_ore', CLICK_MINE_AMOUNT) };
}

export function tickMining(planet: PlanetState): PlanetState {
  if (planet.mining.workers === 0) return planet;

  const nextTick = planet.mining.tickCount + 1;
  let inv = add(planet.inventory, 'iron_ore', MINER_ORE_PER_TICK * planet.mining.workers);

  if (nextTick % MINER_COAL_EVERY_N_TICKS === 0) {
    inv = add(inv, 'coal', planet.mining.workers);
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
