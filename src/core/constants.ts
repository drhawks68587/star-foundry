/** Game tick interval in milliseconds — 1 tick per second */
export const TICK_MS = 1000;

/** Offline progress cap in hours */
export const OFFLINE_CAP_HOURS = 8;

/** Auto-save interval in milliseconds */
export const AUTO_SAVE_MS = 30_000;

/** Credits cost to hire the first passive miner */
export const FIRST_MINER_COST = 50;

/** Iron ore mined per player click */
export const CLICK_MINE_AMOUNT = 1;

/** Iron ore produced per miner per tick */
export const MINER_ORE_PER_TICK = 1;

/** Coal produced by miners every N ticks */
export const MINER_COAL_EVERY_N_TICKS = 3;

/** Credits cost to purchase the coal plant */
export const COAL_PLANT_COST = 150;

/** Power capacity from the always-on manual generator (MW) */
export const MANUAL_GENERATOR_POWER = 10;

/** Additional power capacity from the coal plant (MW) */
export const COAL_PLANT_POWER = 15;

/** Extra MW from coal_plant_upgrade tech node */
export const COAL_PLANT_UPGRADE_BONUS = 10;

/** Power demand per passive miner worker (MW) */
export const POWER_PER_MINER = 2;

/** Power demand when smelting is active (MW) */
export const POWER_SMELTING_ACTIVE = 4;

/** Power demand when fabrication is active (MW) */
export const POWER_FABRICATION_ACTIVE = 4;

/** Ticks between coal plant consuming 1 coal */
export const COAL_PLANT_COAL_CADENCE = 3;

/** Research points earned per game tick */
export const RP_PER_TICK = 1;

/** Iron gear sell price bonus from gear_value_1 tech node */
export const GEAR_VALUE_BONUS = 20;

/** Power demand when assembly is active (MW) */
export const ASSEMBLY_POWER_COST = 6;

/** Ticks between +1 population growth events */
export const COLONY_GROWTH_TICKS = 60;

/** Starting workforce for a new colony */
export const COLONY_STARTING_POPULATION = 2;

/** Starting housing capacity for a new colony */
export const COLONY_STARTING_MAX_POPULATION = 5;

/** Power bonus from solar_panel tech (MW) */
export const SOLAR_PANEL_MW = 15;

/** Ticks between copper ore production per miner */
export const COPPER_MINE_CADENCE = 5;

/** Max population bonus from colony_expansion_1 tech */
export const COLONY_EXPANSION_BONUS = 5;

/** Research point multiplier from research_lab tech */
export const RESEARCH_LAB_MULTIPLIER = 1.5;

// ── Logistics ────────────────────────────────────────────────────
/** Base storage per resource before warehouse upgrades */
export const BASE_STORAGE_CAPACITY = 200;

/** Additional storage per warehouse level */
export const WAREHOUSE_LEVEL_BONUS = 400;

/** Max warehouse level */
export const MAX_WAREHOUSE_LEVEL = 3;

/** Credit cost per warehouse level [lv1, lv2, lv3] */
export const WAREHOUSE_COSTS = [200, 500, 1200] as const;

/** Max conveyor level */
export const MAX_CONVEYOR_LEVEL = 2;

/** Credit cost per conveyor level [lv1, lv2] */
export const CONVEYOR_COSTS = [150, 400] as const;

/** Fabrication duration multiplier reduction per conveyor level */
export const CONVEYOR_SPEED_BONUS_PER_LEVEL = 0.2;

// ── Defense ──────────────────────────────────────────────────────
/** Ticks between alien raid events in Standard mode */
export const RAID_INTERVAL_TICKS = 300;

/** Base raid strength at first raid */
export const BASE_RAID_STRENGTH = 10;

/** Raid strength growth per raid survived (linear escalation) */
export const RAID_STRENGTH_GROWTH = 5;

/** Defense rating added per turret level */
export const TURRET_DEFENSE_PER_LEVEL = 15;

/** Defense rating added per wall level */
export const WALL_DEFENSE_PER_LEVEL = 10;

/** Credit cost per turret level [lv1, lv2, lv3] */
export const TURRET_COSTS = [100, 300, 700] as const;

/** Credit cost per wall level [lv1, lv2] */
export const WALL_COSTS = [150, 400] as const;

/** Max turret level */
export const MAX_TURRET_LEVEL = 3;

/** Max wall level */
export const MAX_WALL_LEVEL = 2;

/** Resources lost per slot when a raid succeeds */
export const RAID_RESOURCE_LOSS = 20;

// ── Exploration ──────────────────────────────────────────────────
/** Credits cost to launch an expedition */
export const EXPEDITION_COST = 50;

/** Ticks until an expedition returns */
export const EXPEDITION_DURATION_TICKS = 60;

/** Iron ore granted on a resource discovery */
export const EXPLORATION_RESOURCE_GRANT = 30;

/** Research points granted on an RP discovery */
export const EXPLORATION_RP_GRANT = 25;

/** Credits granted on a credits discovery */
export const EXPLORATION_CREDITS_GRANT = 100;

/** Max entries kept in the discovery history */
export const MAX_DISCOVERY_HISTORY = 5;

// ── Sector Conquest ───────────────────────────────────────────────
/** Solar system expansions required before Sector Conquest unlocks */
export const SECTOR_CONQUEST_EXPANSION_THRESHOLD = 3;

/** Sector Perk SP costs */
export const SECTOR_PERK_COSTS: Record<string, number> = {
  auto_colonize: 3,
  fast_research: 5,
  sector_mining_boost: 10,
};
