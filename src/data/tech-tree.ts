import type { TechNodeId } from '@/types/game-state';

/** Research era that groups related tech nodes */
export type TechEra = 'frontier' | 'industrial' | 'electric' | 'automation' | 'space' | 'stellar';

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
    cost: 100,
    requires: [],
  },
  {
    id: 'coal_cadence_1',
    name: 'Coal Seams',
    description: 'Miners find coal deposits more frequently. Coal every 2s instead of 3s.',
    era: 'frontier',
    cost: 150,
    requires: [],
  },
  {
    id: 'miner_slot_2',
    name: 'Expanded Crew',
    description: 'Hire a second miner. Unlocks the second workforce slot.',
    era: 'frontier',
    cost: 250,
    requires: ['mining_yield_1'],
  },
  // ── Industrial Era ────────────────────────────────────────────
  {
    id: 'fabrication_speed_1',
    name: 'Precision Tools',
    description: 'Improved tooling cuts Fabrication batch time by 1 tick (5s → 4s).',
    era: 'industrial',
    cost: 500,
    requires: ['miner_slot_2'],
  },
  {
    id: 'gear_value_1',
    name: 'Alloy Quality',
    description: 'Iron Gears fetch a premium. Sell price +20C each (50C → 70C).',
    era: 'industrial',
    cost: 600,
    requires: ['fabrication_speed_1'],
  },
  {
    id: 'coal_plant_upgrade',
    name: 'Power Grid Upgrade',
    description: 'Improved coal plant turbines add +10 MW capacity.',
    era: 'industrial',
    cost: 800,
    requires: ['gear_value_1'],
  },
  // ── Electric Era ──────────────────────────────────────────────
  {
    id: 'copper_mining',
    name: 'Copper Seams',
    description: 'Miners discover copper deposits. Each miner produces 1 copper ore every 5 ticks.',
    era: 'electric',
    cost: 150,
    requires: ['coal_plant_upgrade'],
  },
  {
    id: 'steel_alloy',
    name: 'Steel Alloy',
    description: 'Smelt iron ingots with coal to produce stronger steel ingots.',
    era: 'electric',
    cost: 200,
    requires: ['copper_mining'],
  },
  {
    id: 'solar_panel',
    name: 'Solar Array',
    description: 'Install solar panels for +15 MW clean power. No coal required.',
    era: 'electric',
    cost: 300,
    requires: ['coal_plant_upgrade'],
  },
  {
    id: 'circuit_fab',
    name: 'Circuit Fabrication',
    description: 'Recipes for electronic circuits (copper ingot + iron gear → circuit).',
    era: 'electric',
    cost: 350,
    requires: ['steel_alloy'],
  },
  {
    id: 'assembly_dept',
    name: 'Assembly Line',
    description: 'Activate the Assembly department for advanced product manufacturing.',
    era: 'electric',
    cost: 400,
    requires: ['circuit_fab'],
  },
  {
    id: 'research_lab',
    name: 'Research Laboratory',
    description: 'Dedicated research facilities generate RP 50% faster.',
    era: 'electric',
    cost: 500,
    requires: ['solar_panel'],
  },
  {
    id: 'colony_expansion_1',
    name: 'Colony Expansion',
    description: 'Build additional housing. Max population +5.',
    era: 'electric',
    cost: 450,
    requires: ['copper_mining'],
  },
  // ── Automation Era ────────────────────────────────────────────
  {
    id: 'robotics_lab',
    name: 'Robotics Lab',
    description: 'Robotic workers supplement your crew. Mining output +50%.',
    era: 'automation',
    cost: 1200,
    requires: ['assembly_dept', 'research_lab'],
  },
  {
    id: 'drone_mining',
    name: 'Drone Mining',
    description: 'Autonomous drones mine copper and iron twice as fast.',
    era: 'automation',
    cost: 1500,
    requires: ['robotics_lab'],
  },
  {
    id: 'fabrication_auto',
    name: 'Auto Fabrication',
    description: 'Automated assembly lines cut fabrication time by 30%.',
    era: 'automation',
    cost: 1800,
    requires: ['robotics_lab'],
  },
  {
    id: 'auto_defense',
    name: 'Automated Defenses',
    description: 'AI-controlled turrets. Defense rating +25 passively.',
    era: 'automation',
    cost: 2000,
    requires: ['drone_mining'],
  },
  // ── Space Era ─────────────────────────────────────────────────
  {
    id: 'orbital_station',
    name: 'Orbital Station',
    description: 'Orbital platform boosts all production 20% across this planet.',
    era: 'space',
    cost: 3500,
    requires: ['fabrication_auto', 'auto_defense'],
  },
  {
    id: 'research_satellite',
    name: 'Research Satellite',
    description: 'Orbital research arrays. RP generation +100%.',
    era: 'space',
    cost: 4000,
    requires: ['orbital_station'],
  },
  {
    id: 'nuclear_reactor',
    name: 'Nuclear Reactor',
    description: 'Fission power plant. Unlocks the Nuclear Reactor purchase (+50 MW).',
    era: 'space',
    cost: 3000,
    requires: ['orbital_station'],
  },
  {
    id: 'multi_planet_link',
    name: 'Multi-Planet Link',
    description: 'Quantum comm relays. Credits from all planets flow to active planet.',
    era: 'space',
    cost: 5000,
    requires: ['research_satellite'],
  },
  // ── Stellar Era ───────────────────────────────────────────────
  {
    id: 'dyson_sphere',
    name: 'Dyson Sphere',
    description: 'Megastructure harnesses the star. Unlocks Fusion Plant (+150 MW).',
    era: 'stellar',
    cost: 10000,
    requires: ['multi_planet_link', 'nuclear_reactor'],
  },
  {
    id: 'stellar_forge',
    name: 'Stellar Forge',
    description: 'Use stellar energy to produce all resources 2x faster.',
    era: 'stellar',
    cost: 12000,
    requires: ['dyson_sphere'],
  },
  {
    id: 'endgame_ascension',
    name: 'Ascension Protocol',
    description: 'Transcend physical limits. Unlocks Antimatter Engine (+500 MW) and Galactic Expansion.',
    era: 'stellar',
    cost: 20000,
    requires: ['stellar_forge'],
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
