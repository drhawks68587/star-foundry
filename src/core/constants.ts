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
