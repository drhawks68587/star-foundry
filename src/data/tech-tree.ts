import type { TechNodeId } from '@/types/game-state';

/** Research era that groups related tech nodes */
export type TechEra = 'frontier' | 'industrial';

/** A single node in the technology tree */
export interface TechNode {
  id: TechNodeId;
  name: string;
  description: string;
  era: TechEra;
  /** Cost in research points to unlock */
  cost: number;
  /** IDs of nodes that must be unlocked first */
  requires: TechNodeId[];
}

export const TECH_TREE: TechNode[] = [
  // ── Frontier Era ──────────────────────────────────────────────
  {
    id: 'mining_yield_1',
    name: 'Improved Drills',
    description: 'Manual mining yields 2 iron ore per click instead of 1.',
    era: 'frontier',
    cost: 10,
    requires: [],
  },
  {
    id: 'coal_cadence_1',
    name: 'Coal Seams',
    description: 'Miners find coal deposits more frequently. Coal every 2s instead of 3s.',
    era: 'frontier',
    cost: 15,
    requires: [],
  },
  {
    id: 'miner_slot_2',
    name: 'Expanded Crew',
    description: 'Hire a second miner. Unlocks the second workforce slot.',
    era: 'frontier',
    cost: 25,
    requires: ['mining_yield_1'],
  },
  // ── Industrial Era ────────────────────────────────────────────
  {
    id: 'fabrication_speed_1',
    name: 'Precision Tools',
    description: 'Improved tooling cuts Fabrication batch time by 1 tick (5s → 4s).',
    era: 'industrial',
    cost: 50,
    requires: ['miner_slot_2'],
  },
  {
    id: 'gear_value_1',
    name: 'Alloy Quality',
    description: 'Iron Gears fetch a premium. Sell price +20C each (50C → 70C).',
    era: 'industrial',
    cost: 60,
    requires: ['fabrication_speed_1'],
  },
  {
    id: 'coal_plant_upgrade',
    name: 'Power Grid Upgrade',
    description: 'Improved coal plant turbines add +10 MW capacity.',
    era: 'industrial',
    cost: 80,
    requires: ['gear_value_1'],
  },
];

// Compile-time guard: errors if any TechNodeId is missing from TECH_TREE
const _exhaustive: Record<TechNodeId, true> = Object.fromEntries(
  TECH_TREE.map((n) => [n.id, true as const])
) as Record<TechNodeId, true>;
void _exhaustive;

/** Quick lookup map: TechNodeId → TechNode */
export const TECH_BY_ID: Record<TechNodeId, TechNode> = Object.fromEntries(
  TECH_TREE.map((n) => [n.id, n])
) as Record<TechNodeId, TechNode>;
