import Decimal from 'break_infinity.js';

// ── Resource inventory ──────────────────────────────────────────
export type ResourceId =
  | 'iron_ore'
  | 'coal'
  | 'iron_ingot'
  | 'iron_gear'
  | 'copper_ore'
  | 'copper_ingot'
  | 'steel_ingot'
  | 'circuit'
  | 'steel_plate'
  | 'automation_unit';

/** Inventory stored as plain numbers for JSON serialization.
 *  Use Decimal only in computation, convert back to number for storage. */
export type Inventory = Partial<Record<ResourceId, number>>;

// ── Department states ───────────────────────────────────────────
export interface MiningState {
  workers: number;
  maxWorkers: number;
  /** Internal tick counter for coal cadence */
  tickCount: number;
}

export interface SmeltingState {
  activeRecipeId: string | null;
  /** Ticks elapsed in current batch (0 = not started or awaiting inputs) */
  progressTicks: number;
}

export interface FabricationState {
  activeRecipeId: string | null;
  progressTicks: number;
}

export interface AssemblyState {
  activeRecipeId: string | null;
  progressTicks: number;
}

export interface ColonyState {
  /** Total workforce available */
  population: number;
  /** Housing capacity */
  maxPopulation: number;
  /** Internal timer for growth events */
  growthTickCount: number;
}

export interface PowerState {
  /** Whether the coal plant has been purchased (150C) */
  coalPlantPurchased: boolean;
  /** Internal tick counter for coal consumption cadence */
  coalPlantTickCount: number;
}

export interface LogisticsState {
  /** Warehouse level (0 = base, max 3). Each level adds +400 storage per resource. */
  warehouseLevel: number;
  /** Conveyor level (0 = base, max 2). Each level adds +20% fabrication batch speed. */
  conveyorLevel: number;
}

export interface DefenseState {
  /** Turret level (0 = none, max 3). Each level +15 defense rating. */
  turretLevel: number;
  /** Wall level (0 = none, max 2). Each level +10 defense rating. */
  wallLevel: number;
  /** Tick counter for next raid event */
  raidTickCount: number;
  /** Total raids survived (for display) */
  raidsSurvived: number;
  /** Total raids lost (for display) */
  raidsLost: number;
}

export type DiscoveryType = 'resources' | 'research_points' | 'credits';

export interface Discovery {
  type: DiscoveryType;
  amount: number;
  /** Tick count when discovery was made */
  discoveredAt: number;
}

export interface ExplorationState {
  /** Whether an expedition is currently active */
  expeditionActive: boolean;
  /** Ticks elapsed in current expedition */
  expeditionTickCount: number;
  /** Total expeditions completed */
  expeditionsCompleted: number;
  /** Recent discoveries (last 5) */
  discoveries: Discovery[];
}

// ── Tech ────────────────────────────────────────────────────────
export type TechNodeId =
  | 'mining_yield_1'
  | 'coal_cadence_1'
  | 'miner_slot_2'
  | 'fabrication_speed_1'
  | 'gear_value_1'
  | 'coal_plant_upgrade'
  | 'copper_mining'
  | 'steel_alloy'
  | 'solar_panel'
  | 'circuit_fab'
  | 'assembly_dept'
  | 'research_lab'
  | 'colony_expansion_1';

export interface TechState {
  /** Accumulated research points */
  researchPoints: number;
  /** Nodes purchased with RP */
  unlockedNodes: Partial<Record<TechNodeId, boolean>>;
}

// ── Planet types ────────────────────────────────────────────────
export type PlanetTypeId = 'rocky' | 'mineral_rich';

export interface PlanetTypeDef {
  id: PlanetTypeId;
  name: string;
  description: string;
  /** Credits required to colonize */
  colonizeCost: number;
  /** Multiplier applied to ore outputs (1.0 = standard) */
  miningMultiplier: number;
  /** Which tech node must be unlocked before this planet is available */
  requiredTechNode: TechNodeId | null;
}

// ── Planet ──────────────────────────────────────────────────────
export interface PlanetState {
  id: string;
  name: string;
  typeId: PlanetTypeId;
  inventory: Inventory;
  /** Credits stored as plain number; use Decimal in math, save as number */
  credits: number;
  mining: MiningState;
  smelting: SmeltingState;
  fabrication: FabricationState;
  assembly: AssemblyState;
  colony: ColonyState;
  power: PowerState;
  logistics: LogisticsState;
  defense: DefenseState;
  exploration: ExplorationState;
  tech: TechState;
  tickCount: number;
  lastSavedAt: number; // Date.now() ms
}

// ── Prestige multipliers (computed from skills, injected into tick) ──
export interface PrestigeMultipliers {
  miningSpeed: number;           // swift_mining: 1.25, else 1.0
  smeltingSpeed: number;         // efficient_smelting: 0.9 (faster), else 1.0
  colonyGrowthInterval: number;  // expert_workers: 40, else 60
  powerCapacity: number;         // power_surplus: 1.2, else 1.0
  sellPriceMultiplier: number;   // credits_multiplier: 2.0, else 1.0
  sectorMiningBoost: number;     // sector_mining_boost perk: 1.5, else 1.0
}

export const DEFAULT_PRESTIGE_MULTIPLIERS: PrestigeMultipliers = {
  miningSpeed: 1.0,
  smeltingSpeed: 1.0,
  colonyGrowthInterval: 60,
  powerCapacity: 1.0,
  sellPriceMultiplier: 1.0,
  sectorMiningBoost: 1.0,
};

// ── Prestige ─────────────────────────────────────────────────────
export type EpSkillId =
  | 'swift_mining'         // 5 EP: +25% mining speed
  | 'efficient_smelting'   // 5 EP: -10% smelting recipe duration
  | 'expert_workers'       // 10 EP: colony grows every 40 ticks (vs 60)
  | 'power_surplus'        // 10 EP: +20% power capacity from all sources
  | 'credits_multiplier';  // 25 EP: +100% sell prices

export interface PrestigeState {
  /** How many times Solar System Expansion has been performed */
  expansionCount: number;
  /** Total Expansion Points ever earned */
  totalEp: number;
  /** EP spent on skills */
  spentEp: number;
  /** Purchased skills */
  unlockedSkills: Partial<Record<EpSkillId, boolean>>;
  /** Best single-planet total credits earned (for EP formula) */
  allTimeBestCredits: number;
}

// ── Sector Conquest (Prestige Layer 2) ──────────────────────────
export type SectorPerkId =
  | 'auto_colonize'        // 3 SP: First colonization per run is free
  | 'fast_research'        // 5 SP: Research costs -20%
  | 'sector_mining_boost'; // 10 SP: +50% mining output globally

export interface SectorConquestState {
  /** Number of sector conquests performed */
  sectorConquestCount: number;
  /** Total sector points earned (cumulative) */
  totalSectorPoints: number;
  /** Sector points spent on perks */
  spentSectorPoints: number;
  /** Purchased sector perks */
  unlockedPerks: Partial<Record<SectorPerkId, boolean>>;
}

// ── UI ──────────────────────────────────────────────────────────
export type ActivePanel = 'mining' | 'smelting' | 'fabrication' | 'inventory' | 'power' | 'research' | 'assembly' | 'colony' | 'planets' | 'prestige' | 'settings' | 'logistics' | 'defense' | 'exploration';

export interface OfflineGains {
  /** Ticks simulated during offline period */
  ticks: number;
  /** Credits delta earned while offline */
  creditsGained: number;
}

export interface UiState {
  activePanel: ActivePanel;
  loaded: boolean;
  offlineGains: OfflineGains | null;
}

// ── Game settings ────────────────────────────────────────────────
export type GameMode = 'standard' | 'peaceful' | 'sandbox';

export interface GameSettings {
  mode: GameMode;
}

// ── Root game state ─────────────────────────────────────────────
export interface GameState {
  activePlanetId: string;
  /** IDs of planets that have been colonized (in order of colonization) */
  colonizedPlanetIds: string[];
  planets: Record<string, PlanetState>;
  prestige: PrestigeState;
  sectorConquest: SectorConquestState;
  settings: GameSettings;
  ui: UiState;
}

// Re-export Decimal for convenience so callers import from here
export { Decimal };
