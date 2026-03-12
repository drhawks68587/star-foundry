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
export const RP_PER_TICK = 0.5;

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

// ── Lab Equipment (Research Speed) ────────────────────────────────
/** Max lab equipment upgrade level */
export const MAX_LAB_EQUIPMENT_LEVEL = 3;

/** Credit cost per lab equipment level [lv1, lv2, lv3] */
export const LAB_EQUIPMENT_COSTS = [200, 800, 2500] as const;

/** RP generation bonus per lab equipment level (additive: +0.25/tick per level) */
export const LAB_EQUIPMENT_RP_BONUS = 0.25;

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
export const EXPEDITION_COST = 30;

/** Ticks until an expedition returns */
export const EXPEDITION_DURATION_TICKS = 60;

/** Iron ore granted on a resource discovery */
export const EXPLORATION_RESOURCE_GRANT = 30;

/** Research points granted on an RP discovery */
export const EXPLORATION_RP_GRANT = 25;

/** Credits granted on a credits discovery */
export const EXPLORATION_CREDITS_GRANT = 150;

/** Max entries kept in the discovery history */
export const MAX_DISCOVERY_HISTORY = 5;

// ── New power sources ─────────────────────────────────────────────
/** Credits cost to purchase the nuclear reactor */
export const NUCLEAR_REACTOR_COST = 2000;

/** Power capacity from the nuclear reactor (MW) */
export const NUCLEAR_REACTOR_MW = 50;

/** Credits cost to purchase the fusion plant */
export const FUSION_PLANT_COST = 10000;

/** Power capacity from the fusion plant (MW) */
export const FUSION_PLANT_MW = 150;

/** Credits cost to purchase the antimatter engine */
export const ANTIMATTER_ENGINE_COST = 50000;

/** Power capacity from the antimatter engine (MW) */
export const ANTIMATTER_ENGINE_MW = 500;

// ── Tech effects ──────────────────────────────────────────────────
/** Mining speed multiplier from robotics_lab tech */
export const ROBOTICS_LAB_MINING_BONUS = 0.5;

/** Mining speed multiplier from drone_mining tech (applied on top of robotics) */
export const DRONE_MINING_SPEED_MULT = 2.0;

/** Fabrication speed reduction from fabrication_auto tech */
export const FABRICATION_AUTO_SPEED_BONUS = 0.3;

/** Defense rating bonus from auto_defense tech */
export const AUTO_DEFENSE_RATING_BONUS = 25;

/** Production multiplier from orbital_station tech */
export const ORBITAL_STATION_PRODUCTION_MULT = 1.2;

/** RP multiplier from research_satellite tech */
export const RESEARCH_SATELLITE_RP_MULT = 2.0;

/** Production speed multiplier from stellar_forge tech */
export const STELLAR_FORGE_SPEED_MULT = 2.0;

// ── Sector Conquest ───────────────────────────────────────────────
/** Solar system expansions required before Sector Conquest unlocks */
export const SECTOR_CONQUEST_EXPANSION_THRESHOLD = 3;

/** Sector Perk SP costs */
export const SECTOR_PERK_COSTS: Record<string, number> = {
  auto_colonize: 3,
  fast_research: 5,
  sector_mining_boost: 10,
};

// ── Galactic Expansion (Layer 3) ──────────────────────────────────
/** Sector conquests required to unlock Galactic Expansion */
export const GALACTIC_EXPANSION_SECTOR_THRESHOLD = 2;

/** GP earned per Sector Conquest converted */
export const GP_PER_SECTOR_CONQUEST = 10;

/** Galactic Perk GP costs */
export const GALACTIC_PERK_COSTS: Record<string, number> = {
  galactic_trade: 5,
  megastructure_boost: 10,
  eternal_empire: 25,
};

// ── Achievements & Influence ──────────────────────────────────────
/** Influence earned per achievement */
export const INFLUENCE_PER_ACHIEVEMENT = 1;

/** Influence Perk costs */
export const INFLUENCE_PERK_COSTS: Record<string, number> = {
  quick_start: 2,
  research_boost: 5,
  lucky_expeditions: 10,
};

/** Starting credits bonus from quick_start perk */
export const QUICK_START_BONUS = 100;

/** RP multiplier from research_boost influence perk */
export const RESEARCH_BOOST_MULT = 1.5;

// ── Challenge Mode ────────────────────────────────────────────────
/** Ticks for a challenge to complete (non-speed-run) */
export const CHALLENGE_DURATION_TICKS = 300;

/** Credits target for speed_run challenge */
export const SPEED_RUN_TARGET = 10000;

/** Tick limit for speed_run challenge */
export const SPEED_RUN_TICK_LIMIT = 300;

/** Raid interval for hostile_planet challenge */
export const HOSTILE_PLANET_RAID_INTERVAL = 60;

/** Mining output multiplier for resource_scarcity challenge */
export const RESOURCE_SCARCITY_MULT = 0.5;
