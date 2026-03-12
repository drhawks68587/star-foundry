import Decimal from 'break_infinity.js';

// ── Resource inventory ──────────────────────────────────────────
export type ResourceId = 'iron_ore' | 'coal' | 'iron_ingot' | 'iron_gear';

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

export interface PowerState {
  /** Whether the coal plant has been purchased (150C) */
  coalPlantPurchased: boolean;
  /** Internal tick counter for coal consumption cadence */
  coalPlantTickCount: number;
}

// ── Tech (temporary stub — will be replaced in Task 7 with full TechState) ──
export interface TechState {
  researchPoints: number;
  unlockedNodes: Record<string, boolean>;
}

// ── Planet ──────────────────────────────────────────────────────
export interface PlanetState {
  id: string;
  name: string;
  inventory: Inventory;
  /** Credits stored as plain number; use Decimal in math, save as number */
  credits: number;
  mining: MiningState;
  smelting: SmeltingState;
  fabrication: FabricationState;
  power: PowerState;
  /** Optional until Task 7 adds full tech system */
  tech?: TechState;
  tickCount: number;
  lastSavedAt: number; // Date.now() ms
}

// ── UI ──────────────────────────────────────────────────────────
export type ActivePanel = 'mining' | 'smelting' | 'fabrication' | 'inventory' | 'power';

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

// ── Root game state ─────────────────────────────────────────────
export interface GameState {
  activePlanetId: string;
  planets: Record<string, PlanetState>;
  ui: UiState;
}

// Re-export Decimal for convenience so callers import from here
export { Decimal };
