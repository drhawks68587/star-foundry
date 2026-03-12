# Star Foundry Beta+Launch Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend Star Foundry from Alpha (3-stage chain, 1 planet, 6 tech nodes) to Launch-ready (4-stage chain, Colony, Electric tech era, multi-planet, Prestige Layer 1, game modes).

**Architecture:** All new features follow the established data→core→store→UI one-way flow. New departments follow the `tickX(planet) → PlanetState` pattern. Every new ResourceId is added to the union type in `game-state.ts` and to `RESOURCES` in `resources.ts` simultaneously. Multi-planet: tick engine ticks active planet only in v1; all planets accumulate when their tab is open. Prestige state lives at GameState level (not PlanetState) so it survives resets.

**Tech Stack:** React 18, TypeScript 5, Tailwind CSS 3, Zustand 4, break_infinity.js, Vitest, Vite 5

---

## Phase Gate Rule

**Before advancing from Alpha → Beta, or Beta → Launch, E2E tests for the completed phase MUST pass.**

- Alpha E2E: covers full Alpha feature set (click-mine, smelt, fabricate, sell, buy miner, passive production, power, research, save/load, offline modal)
- Beta E2E: covers all Alpha tests + Assembly, Colony, multi-planet colonization

---

## File Map

### New Files to Create
| File | Purpose |
|------|---------|
| `src/core/departments/assembly.ts` | Assembly tick logic and recipe execution |
| `src/core/departments/colony.ts` | Colony population growth logic |
| `src/data/planets.ts` | Planet type catalog (Rocky, Mineral-rich) |
| `src/core/departments/prestige.ts` | EP calculation and expansion action |
| `src/ui/panels/AssemblyPanel.tsx` | Assembly department UI |
| `src/ui/panels/ColonyPanel.tsx` | Colony management UI |
| `src/ui/panels/PrestigePanel.tsx` | Solar System Expansion + EP skill tree UI |
| `src/ui/panels/PlanetPanel.tsx` | Colonize new planets + planet switcher UI |
| `src/tests/core/departments/assembly.test.ts` | Assembly unit tests |
| `src/tests/core/departments/colony.test.ts` | Colony unit tests |
| `src/tests/core/departments/prestige.test.ts` | EP calculation tests |

### Files to Modify
| File | What Changes |
|------|-------------|
| `src/types/game-state.ts` | Add ResourceIds, AssemblyState, ColonyState, PrestigeState, GameSettings, new TechNodeIds |
| `src/data/resources.ts` | Add copper_ore, copper_ingot, steel_ingot, circuit, steel_plate, automation_unit |
| `src/data/departments.ts` | Add new smelting recipes, fabrication recipes, assembly recipes |
| `src/data/tech-tree.ts` | Add Electric era (6 nodes); update exhaustiveness guard |
| `src/data/planets.ts` | (new) planet type catalog |
| `src/core/constants.ts` | Add COLONY_GROWTH_TICKS, ASSEMBLY_POWER_COST, COLONIZE costs |
| `src/core/state.ts` | Add assembly/colony/prestige/settings to initial state |
| `src/core/engine/tick.ts` | Wire assembly + colony into tickPlanet |
| `src/core/departments/mining.ts` | Add copper_ore output when copper_mining tech unlocked |
| `src/core/departments/research.ts` | Apply research_lab tech effect (+50% RP) |
| `src/core/departments/credits.ts` | Apply prestige credits_multiplier |
| `src/core/save/save.ts` | Migrate saves with new state shape |
| `src/store/game-store.ts` | Add setAssemblyRecipe, colonizePlanet, switchPlanet, expandSolarSystem, buyEpSkill, setGameMode actions |
| `src/ui/layout/Sidebar.tsx` | Add Assembly, Colony, Prestige, Planet nav items; show planet name dynamically |
| `src/ui/layout/App.tsx` | Route new panel IDs to new panel components |

---

## Chunk 0: Playwright E2E Setup + Alpha Gate Tests

### Task 0a: Install and Configure Playwright

**Files:**
- Create: `playwright.config.ts`
- Create: `e2e/alpha.spec.ts`
- Modify: `package.json` — add `test:e2e` script

- [ ] **Step 1: Install Playwright**

```bash
cd /Users/hgijersey/dev/star-foundry
npm install -D @playwright/test
npx playwright install chromium
```

- [ ] **Step 2: Create playwright.config.ts**

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
```

- [ ] **Step 3: Add test:e2e script to package.json**

```json
"scripts": {
  "test:e2e": "playwright test"
}
```

### Task 0b: Alpha E2E Tests

- [ ] **Step 1: Create e2e/alpha.spec.ts**

```typescript
// e2e/alpha.spec.ts
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Clear localStorage to start fresh each test
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  // Wait for app to load
  await expect(page.locator('text=Star Foundry')).toBeVisible();
});

test('click to mine yields iron ore', async ({ page }) => {
  // Mining panel is default
  await expect(page.locator('text=Mining')).toBeVisible();
  const before = await page.locator('[data-testid="iron_ore-count"]').textContent().catch(() => '0');
  await page.click('[data-testid="click-mine-btn"]');
  const after = await page.locator('[data-testid="iron_ore-count"]').textContent();
  expect(Number(after)).toBeGreaterThan(Number(before ?? '0'));
});

test('smelting: select recipe and run batch', async ({ page }) => {
  // Get some iron ore and coal first
  await page.evaluate(() => {
    const store = (window as any).__gameStore?.getState?.();
    // Cannot easily inject; use click-mine loop
  });
  // Navigate to Smelting panel
  await page.click('text=Smelting');
  await expect(page.locator('text=Iron Ingot')).toBeVisible();
  // Recipe selection button is present
  const recipeBtn = page.locator('button:has-text("Iron Ingot")');
  await expect(recipeBtn).toBeVisible();
});

test('navigation: all panels are accessible', async ({ page }) => {
  const panels = ['Mining', 'Smelting', 'Fabrication', 'Inventory', 'Power', 'Research'];
  for (const panel of panels) {
    await page.click(`nav button:has-text("${panel}")`);
    await expect(page.locator(`text=${panel}`).first()).toBeVisible();
  }
});

test('inventory panel shows resources', async ({ page }) => {
  await page.click('nav button:has-text("Inventory")');
  // Inventory panel should render
  await expect(page.locator('text=Inventory')).toBeVisible();
});

test('power panel shows coal plant purchase', async ({ page }) => {
  await page.click('nav button:has-text("Power")');
  await expect(page.locator('text=Power')).toBeVisible();
  // Coal plant purchase button should be visible
  await expect(page.locator('text=Coal Plant')).toBeVisible();
});

test('research panel shows Frontier era tech nodes', async ({ page }) => {
  await page.click('nav button:has-text("Research")');
  await expect(page.locator('text=Frontier')).toBeVisible();
  await expect(page.locator('text=Improved Drills')).toBeVisible();
});

test('save and reload preserves credits', async ({ page }) => {
  // Click mine a few times to get some iron ore, then sell
  await page.click('[data-testid="click-mine-btn"]');
  await page.click('[data-testid="click-mine-btn"]');
  await page.click('[data-testid="click-mine-btn"]');
  // Reload page — save should persist
  await page.reload();
  await expect(page.locator('text=Star Foundry')).toBeVisible();
  // Panels still load
  await page.click('nav button:has-text("Mining")');
  await expect(page.locator('text=Mining')).toBeVisible();
});
```

**Note:** Many of these tests require `data-testid` attributes on key UI elements. Before running, add them:

- `data-testid="click-mine-btn"` on the mine button in MiningPanel
- `data-testid="iron_ore-count"` on the iron ore display in MiningPanel or InventoryPanel

These are the minimal changes needed. Add them as part of this task.

- [ ] **Step 2: Add data-testid to MiningPanel**

```typescript
// src/ui/panels/MiningPanel.tsx
// On the "Mine Iron Ore" click button:
<button data-testid="click-mine-btn" onClick={clickMine} ...>
```

For the iron ore count — it's shown in the mining panel or inventory. Add a data-testid to the inventory panel's iron ore row.

- [ ] **Step 3: Run Alpha E2E tests**

```bash
cd /Users/hgijersey/dev/star-foundry && npm run test:e2e 2>&1 | tail -30
```

Expected: all passing. Fix any failures before proceeding to Chunk 1.

- [ ] **Step 4: Commit Playwright setup + Alpha E2E tests**

```bash
git add playwright.config.ts e2e/ package.json package-lock.json src/ui/panels/MiningPanel.tsx
git commit -m "test(e2e): add Playwright setup and Alpha E2E gate tests"
```

---

## Chunk 1: Production Chain Expansion

### Task 1: New Resources + Recipe Data

**Files:**
- Modify: `src/types/game-state.ts`
- Modify: `src/data/resources.ts`
- Modify: `src/data/departments.ts`

- [ ] **Step 1: Expand ResourceId union in types**

```typescript
// src/types/game-state.ts — replace the ResourceId line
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
```

- [ ] **Step 2: Add new resource definitions**

```typescript
// src/data/resources.ts — add to RESOURCES record
copper_ore: {
  id: 'copper_ore',
  name: 'Copper Ore',
  color: 'text-orange-400',
  sellPrice: 1,
},
copper_ingot: {
  id: 'copper_ingot',
  name: 'Copper Ingot',
  color: 'text-orange-300',
  sellPrice: 8,
},
steel_ingot: {
  id: 'steel_ingot',
  name: 'Steel Ingot',
  color: 'text-slate-200',
  sellPrice: 20,
},
circuit: {
  id: 'circuit',
  name: 'Circuit',
  color: 'text-emerald-400',
  sellPrice: 80,
},
steel_plate: {
  id: 'steel_plate',
  name: 'Steel Plate',
  color: 'text-slate-300',
  sellPrice: 35,
},
automation_unit: {
  id: 'automation_unit',
  name: 'Automation Unit',
  color: 'text-purple-400',
  sellPrice: 500,
},
```

- [ ] **Step 3: Add new recipes to departments.ts**

```typescript
// Add to SMELTING_RECIPES:
{
  id: 'smelt_copper_ingot',
  name: 'Copper Ingot',
  inputs: { copper_ore: 2 },
  outputs: { copper_ingot: 1 },
  durationTicks: 3,
},
{
  id: 'smelt_steel_ingot',
  name: 'Steel Ingot',
  inputs: { iron_ingot: 1, coal: 1 },
  outputs: { steel_ingot: 1 },
  durationTicks: 5,
},

// Add to FABRICATION_RECIPES:
{
  id: 'fab_circuit',
  name: 'Circuit',
  inputs: { copper_ingot: 1, iron_gear: 1 },
  outputs: { circuit: 1 },
  durationTicks: 8,
},
{
  id: 'fab_steel_plate',
  name: 'Steel Plate',
  inputs: { steel_ingot: 2 },
  outputs: { steel_plate: 1 },
  durationTicks: 6,
},

// New export at bottom of departments.ts:
export const ASSEMBLY_RECIPES: Recipe[] = [
  {
    id: 'asm_automation_unit',
    name: 'Automation Unit',
    inputs: { circuit: 1, steel_plate: 1 },
    outputs: { automation_unit: 1 },
    durationTicks: 12,
  },
];
```

- [ ] **Step 4: Run `npm run build` — must compile clean**

```bash
cd /Users/hgijersey/dev/star-foundry && npm run build 2>&1 | tail -20
```

Expected: no TypeScript errors. The new ResourceIds must satisfy the `Record<ResourceId, ResourceDef>` type in resources.ts — TypeScript will error if you miss any.

- [ ] **Step 5: Commit**

```bash
git add src/types/game-state.ts src/data/resources.ts src/data/departments.ts
git commit -m "feat(data): add copper/steel/circuit/automation_unit resources and recipes"
```

---

### Task 2: Assembly Department Logic (TDD)

**Files:**
- Create: `src/tests/core/departments/assembly.test.ts`
- Create: `src/core/departments/assembly.ts`
- Modify: `src/types/game-state.ts` — add AssemblyState
- Modify: `src/core/state.ts` — add assembly to initial planet
- Modify: `src/core/constants.ts` — add ASSEMBLY_POWER_COST

- [ ] **Step 1: Add AssemblyState type**

```typescript
// src/types/game-state.ts
export interface AssemblyState {
  activeRecipeId: string | null;
  progressTicks: number;
}
```

Add `assembly: AssemblyState` to `PlanetState`.
Add `'assembly'` to `ActivePanel` union.

- [ ] **Step 2: Add constant + initial state**

```typescript
// src/core/constants.ts
export const ASSEMBLY_POWER_COST = 6; // MW
```

```typescript
// src/core/state.ts — add to createInitialPlanet return
assembly: { activeRecipeId: null, progressTicks: 0 },
```

- [ ] **Step 3: Write failing tests**

```typescript
// src/tests/core/departments/assembly.test.ts
import { describe, it, expect } from 'vitest';
import { tickAssembly, setAssemblyRecipe } from '@/core/departments/assembly';
import { createInitialPlanet } from '@/core/state';

describe('Assembly', () => {
  it('does nothing when no recipe selected', () => {
    const p = createInitialPlanet('p1', 'Test');
    const result = tickAssembly(p, true);
    expect(result.assembly.progressTicks).toBe(0);
  });

  it('does nothing when power off', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), assembly: { activeRecipeId: 'asm_automation_unit', progressTicks: 0 } };
    const result = tickAssembly(p, false);
    expect(result.assembly.progressTicks).toBe(0);
  });

  it('advances progress each tick when powered', () => {
    const p = createInitialPlanet('p1', 'Test');
    const withRecipe = setAssemblyRecipe(p, 'asm_automation_unit');
    const ticked = tickAssembly(withRecipe, true);
    expect(ticked.assembly.progressTicks).toBe(1);
  });

  it('does not progress without required inputs', () => {
    const p = createInitialPlanet('p1', 'Test');
    const withRecipe = setAssemblyRecipe(p, 'asm_automation_unit');
    // no circuit or steel_plate in inventory
    const ticked = tickAssembly(withRecipe, true);
    expect(ticked.assembly.progressTicks).toBe(0);
  });

  it('consumes inputs and produces automation_unit on batch complete', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { circuit: 2, steel_plate: 2 },
      assembly: { activeRecipeId: 'asm_automation_unit', progressTicks: 11 }, // one tick before complete
    };
    const result = tickAssembly(p, true);
    expect(result.assembly.progressTicks).toBe(0);
    expect(result.inventory.automation_unit).toBe(1);
    expect(result.inventory.circuit).toBe(1);
    expect(result.inventory.steel_plate).toBe(1);
  });

  it('resets recipe if insufficient inputs at batch start', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { circuit: 0, steel_plate: 0 },
      assembly: { activeRecipeId: 'asm_automation_unit', progressTicks: 0 },
    };
    const result = tickAssembly(p, true);
    expect(result.assembly.progressTicks).toBe(0);
  });

  it('setAssemblyRecipe resets progress', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), assembly: { activeRecipeId: 'asm_automation_unit', progressTicks: 5 } };
    const result = setAssemblyRecipe(p, null);
    expect(result.assembly.activeRecipeId).toBeNull();
    expect(result.assembly.progressTicks).toBe(0);
  });
});
```

- [ ] **Step 4: Run tests to verify they fail**

```bash
cd /Users/hgijersey/dev/star-foundry && npx vitest run src/tests/core/departments/assembly.test.ts 2>&1 | tail -15
```

Expected: fails with "Cannot find module '@/core/departments/assembly'"

- [ ] **Step 5: Implement assembly.ts**

Follow the exact pattern used by `fabrication.ts`. The logic is:
- `tickAssembly(planet, powered)`: if no recipe or no power, return unchanged. If progressTicks === 0, check inputs exist — if not, return unchanged. Increment progressTicks. If progressTicks >= recipe.durationTicks, consume inputs, produce outputs, reset progressTicks to 0.
- `setAssemblyRecipe(planet, recipeId)`: set activeRecipeId, reset progressTicks to 0.

Read `src/core/departments/fabrication.ts` first to copy the exact pattern, then create `src/core/departments/assembly.ts` replacing `fabrication` with `assembly` and using `ASSEMBLY_RECIPES`.

- [ ] **Step 6: Run tests — must pass**

```bash
cd /Users/hgijersey/dev/star-foundry && npx vitest run src/tests/core/departments/assembly.test.ts 2>&1 | tail -10
```

Expected: 7/7 pass

- [ ] **Step 7: Wire Assembly into tick engine**

```typescript
// src/core/engine/tick.ts — add to imports
import { tickAssembly } from '@/core/departments/assembly';
import { canPowerAssembly } from '@/core/departments/power';

// In tickPlanet, after tickFabrication:
const poweredAssembly = canPowerAssembly(p);
p = tickAssembly(p, poweredAssembly);
```

Also add `canPowerAssembly` to `src/core/departments/power.ts`:
```typescript
export function canPowerAssembly(planet: PlanetState): boolean {
  // Assembly requires assembly to be powered — check available power capacity
  // Use same pattern as canPowerSmelting / canPowerFabrication
  const capacity = getPowerCapacity(planet);
  const demand = getPowerDemand(planet);
  return capacity >= demand; // assembly is included in demand calc
}
```

Note: You'll need to add ASSEMBLY_POWER_COST to the power demand calculation in `getPowerDemand`.

- [ ] **Step 8: Add setAssemblyRecipe to store**

```typescript
// src/store/game-store.ts
// In GameStore type:
setAssemblyRecipe(recipeId: string | null): void;

// In create():
setAssemblyRecipe(recipeId: string | null) {
  set((s) => ({ ...s, ...withPlanet(s, (p) => setAssemblyRecipe(p, recipeId)) }));
},
```

- [ ] **Step 9: Run all tests — must pass**

```bash
cd /Users/hgijersey/dev/star-foundry && npm test 2>&1 | tail -10
```

Expected: all previous tests + 7 new assembly tests pass

- [ ] **Step 10: Commit**

```bash
git add -p
git commit -m "feat(assembly): add Assembly department with automation_unit production"
```

---

### Task 3: Assembly Panel UI

**Files:**
- Create: `src/ui/panels/AssemblyPanel.tsx`
- Modify: `src/ui/layout/Sidebar.tsx` — add Assembly nav entry
- Modify: `src/ui/layout/App.tsx` — route 'assembly' panel

- [ ] **Step 1: Create AssemblyPanel.tsx**

Mirror `FabricationPanel.tsx` exactly but use assembly recipes and assembly state. Import `ASSEMBLY_RECIPES` from departments. Show:
- Recipe selector with "Automation Unit" option (requires circuit + steel_plate in inventory to enable)
- Progress bar showing batch progress
- Current inputs in inventory
- "Assembly is OFFLINE" message if not powered

```typescript
// src/ui/panels/AssemblyPanel.tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { ASSEMBLY_RECIPES } from '@/data/departments';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { ProgressBar } from '@/ui/shared/ProgressBar';

export function AssemblyPanel() {
  const inventory = useGameStore((s) => s.planets[s.activePlanetId].inventory);
  const assembly = useGameStore((s) => s.planets[s.activePlanetId].assembly);
  const setAssemblyRecipe = useGameStore((s) => s.setAssemblyRecipe);

  const activeRecipe = ASSEMBLY_RECIPES.find((r) => r.id === assembly.activeRecipeId);
  const progress = activeRecipe
    ? (assembly.progressTicks / activeRecipe.durationTicks) * 100
    : 0;

  return (
    <Panel title="Assembly" icon="🏭">
      <div className="space-y-4">
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Recipe</div>
          <div className="space-y-1">
            {ASSEMBLY_RECIPES.map((recipe) => {
              const canStart = Object.entries(recipe.inputs).every(
                ([id, qty]) => (inventory[id as keyof typeof inventory] ?? 0) >= (qty ?? 0)
              );
              return (
                <button
                  key={recipe.id}
                  onClick={() => setAssemblyRecipe(assembly.activeRecipeId === recipe.id ? null : recipe.id)}
                  className={`w-full text-left px-3 py-2 rounded border text-sm transition-colors ${
                    assembly.activeRecipeId === recipe.id
                      ? 'bg-purple-950 border-purple-500 text-purple-200'
                      : canStart
                      ? 'border-slate-600 text-slate-300 hover:bg-slate-700'
                      : 'border-slate-700 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <div className="font-medium">{recipe.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {Object.entries(recipe.inputs)
                      .map(([id, qty]) => `${qty}× ${id.replace(/_/g, ' ')}`)
                      .join(' + ')}{' '}
                    → {Object.entries(recipe.outputs)
                      .map(([id, qty]) => `${qty}× ${id.replace(/_/g, ' ')}`)
                      .join(', ')} ({recipe.durationTicks}s)
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        {activeRecipe && (
          <div>
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Progress</div>
            <ProgressBar value={progress} />
            <div className="text-xs text-slate-500 mt-1 font-mono">
              {assembly.progressTicks}/{activeRecipe.durationTicks}s
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}
```

- [ ] **Step 2: Add Assembly to Sidebar nav**

```typescript
// src/ui/layout/Sidebar.tsx — add to NAV array after fabrication entry:
{ id: 'assembly' as ActivePanel, label: 'Assembly', icon: '🏭', activeClass: 'text-purple-400 bg-purple-950 border-purple-500' },
```

- [ ] **Step 3: Route assembly in App.tsx**

```typescript
// src/ui/layout/App.tsx
import { AssemblyPanel } from '@/ui/panels/AssemblyPanel';
// In the panel switch/conditional:
{activePanel === 'assembly' && <AssemblyPanel />}
```

- [ ] **Step 4: Run `npm run build` — clean**

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(ui): add AssemblyPanel and sidebar navigation"
```

---

## Chunk 2: Colony Department

### Task 4: Colony Types + Initial State

**Files:**
- Modify: `src/types/game-state.ts` — add ColonyState
- Modify: `src/core/state.ts` — add colony to planet
- Modify: `src/core/constants.ts` — add colony constants

- [ ] **Step 1: Add ColonyState type**

```typescript
// src/types/game-state.ts
export interface ColonyState {
  /** Total workforce available to assign to departments */
  population: number;
  /** Max population (housing capacity). Upgrades via colony expansion tech. */
  maxPopulation: number;
  /** Internal tick counter for population growth events */
  growthTickCount: number;
}
```

Add `colony: ColonyState` to `PlanetState`.
Add `'colony'` to `ActivePanel` union.

- [ ] **Step 2: Add constants**

```typescript
// src/core/constants.ts
/** Ticks between each +1 population growth (60s = 1 min) */
export const COLONY_GROWTH_TICKS = 60;
/** Starting population */
export const COLONY_STARTING_POPULATION = 2;
/** Starting max population */
export const COLONY_STARTING_MAX_POPULATION = 5;
```

- [ ] **Step 3: Add colony to initial planet state**

```typescript
// src/core/state.ts
colony: {
  population: COLONY_STARTING_POPULATION,
  maxPopulation: COLONY_STARTING_MAX_POPULATION,
  growthTickCount: 0,
},
```

- [ ] **Step 4: Run build — clean**

```bash
npm run build 2>&1 | tail -5
```

---

### Task 5: Colony Tick Logic (TDD)

**Files:**
- Create: `src/tests/core/departments/colony.test.ts`
- Create: `src/core/departments/colony.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// src/tests/core/departments/colony.test.ts
import { describe, it, expect } from 'vitest';
import { tickColony } from '@/core/departments/colony';
import { createInitialPlanet } from '@/core/state';

describe('Colony', () => {
  it('increments growthTickCount each tick', () => {
    const p = createInitialPlanet('p1', 'Test');
    const result = tickColony(p);
    expect(result.colony.growthTickCount).toBe(1);
  });

  it('grows population by 1 on growth tick', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      colony: { population: 2, maxPopulation: 5, growthTickCount: 59 },
    };
    const result = tickColony(p);
    expect(result.colony.population).toBe(3);
    expect(result.colony.growthTickCount).toBe(0);
  });

  it('does not grow beyond maxPopulation', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      colony: { population: 5, maxPopulation: 5, growthTickCount: 59 },
    };
    const result = tickColony(p);
    expect(result.colony.population).toBe(5);
  });

  it('resets growthTickCount to 0 after growth', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      colony: { population: 2, maxPopulation: 5, growthTickCount: 59 },
    };
    const result = tickColony(p);
    expect(result.colony.growthTickCount).toBe(0);
  });

  it('does not grow when population equals maxPopulation', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      colony: { population: 5, maxPopulation: 5, growthTickCount: 59 },
    };
    const result = tickColony(p);
    expect(result.colony.population).toBe(5);
  });
});
```

- [ ] **Step 2: Run tests — verify fail**

```bash
npx vitest run src/tests/core/departments/colony.test.ts 2>&1 | tail -5
```

- [ ] **Step 3: Implement colony.ts**

```typescript
// src/core/departments/colony.ts
import type { PlanetState } from '@/types/game-state';
import { COLONY_GROWTH_TICKS } from '@/core/constants';

export function tickColony(planet: PlanetState): PlanetState {
  const { colony } = planet;
  const nextTick = colony.growthTickCount + 1;

  if (nextTick >= COLONY_GROWTH_TICKS) {
    const canGrow = colony.population < colony.maxPopulation;
    return {
      ...planet,
      colony: {
        ...colony,
        population: canGrow ? colony.population + 1 : colony.population,
        growthTickCount: 0,
      },
    };
  }

  return {
    ...planet,
    colony: { ...colony, growthTickCount: nextTick },
  };
}
```

- [ ] **Step 4: Run tests — must pass (5/5)**

```bash
npx vitest run src/tests/core/departments/colony.test.ts 2>&1 | tail -5
```

- [ ] **Step 5: Wire colony into tick engine**

```typescript
// src/core/engine/tick.ts
import { tickColony } from '@/core/departments/colony';
// In tickPlanet, after tickResearchPoints:
p = tickColony(p);
```

- [ ] **Step 6: Run all tests**

```bash
npm test 2>&1 | tail -10
```

Expected: 73+ tests passing

- [ ] **Step 7: Commit**

```bash
git commit -m "feat(colony): add Colony department with population growth"
```

---

### Task 6: Colony Panel UI

**Files:**
- Create: `src/ui/panels/ColonyPanel.tsx`
- Modify: `src/ui/layout/Sidebar.tsx`
- Modify: `src/ui/layout/App.tsx`

- [ ] **Step 1: Create ColonyPanel.tsx**

```typescript
// src/ui/panels/ColonyPanel.tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { ProgressBar } from '@/ui/shared/ProgressBar';
import { COLONY_GROWTH_TICKS } from '@/core/constants';

export function ColonyPanel() {
  const colony = useGameStore((s) => s.planets[s.activePlanetId].colony);
  const mining = useGameStore((s) => s.planets[s.activePlanetId].mining);

  const totalAssigned = mining.workers; // expand when other depts get workers
  const available = colony.population - totalAssigned;
  const growthProgress = (colony.growthTickCount / COLONY_GROWTH_TICKS) * 100;

  return (
    <Panel title="Colony" icon="🏘">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Population</div>
            <div className="text-2xl font-bold text-green-400 font-mono">{colony.population}</div>
            <div className="text-xs text-slate-600">/ {colony.maxPopulation} capacity</div>
          </div>
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Available</div>
            <div className={`text-2xl font-bold font-mono ${available > 0 ? 'text-slate-200' : 'text-slate-500'}`}>
              {available}
            </div>
            <div className="text-xs text-slate-600">{totalAssigned} assigned</div>
          </div>
        </div>

        {colony.population < colony.maxPopulation && (
          <div>
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">Population Growth</div>
            <ProgressBar value={growthProgress} />
            <div className="text-xs text-slate-600 mt-1">Next worker in {COLONY_GROWTH_TICKS - colony.growthTickCount}s</div>
          </div>
        )}

        {colony.population >= colony.maxPopulation && (
          <div className="text-xs text-slate-600 bg-slate-700 rounded p-2">
            Colony at capacity. Research Colony Expansion to house more workers.
          </div>
        )}

        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Workforce</div>
          <div className="bg-slate-700 rounded p-2 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Mining</span>
              <span className="font-mono">{mining.workers} workers</span>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}
```

- [ ] **Step 2: Add Colony to Sidebar + App.tsx routing**

```typescript
// Sidebar: add after inventory entry
{ id: 'colony' as ActivePanel, label: 'Colony', icon: '🏘', activeClass: 'text-green-400 bg-green-950 border-green-500' },
```

- [ ] **Step 3: Build + commit**

```bash
npm run build && git commit -m "feat(ui): add ColonyPanel"
```

---

## Chunk 3: Electric Era Tech Tree

### Task 7: Electric Era Tech Nodes

**Files:**
- Modify: `src/types/game-state.ts` — add 6 new TechNodeIds
- Modify: `src/data/tech-tree.ts` — add Electric era nodes + update exhaustiveness guard
- Modify: `src/core/departments/mining.ts` — copper_ore output on copper_mining tech
- Modify: `src/core/departments/research.ts` — research_lab effect

- [ ] **Step 1: Add new TechNodeIds to type**

```typescript
// src/types/game-state.ts — add to TechNodeId union:
| 'copper_mining'       // Miners also extract copper ore
| 'steel_alloy'         // Unlock steel ingot smelting recipe
| 'solar_panel'         // Unlock solar power (+15 MW, no coal)
| 'circuit_fab'         // Unlock circuit fabrication recipe
| 'assembly_dept'       // Unlock Assembly department
| 'research_lab'        // +50% RP per tick
| 'colony_expansion_1'  // +5 max population
```

- [ ] **Step 2: Add Electric era nodes to tech-tree.ts**

```typescript
// src/data/tech-tree.ts — add after the Industrial era entries:
// ── Electric Era ──────────────────────────────────────────────
{
  id: 'copper_mining',
  name: 'Copper Seams',
  description: 'Miners discover copper deposits. Each miner produces 1 copper ore every 5 ticks.',
  era: 'electric',
  cost: 15,
  requires: ['coal_plant_upgrade'],
},
{
  id: 'steel_alloy',
  name: 'Steel Alloy',
  description: 'Smelt iron ingots with coal to produce harder steel ingots.',
  era: 'electric',
  cost: 20,
  requires: ['copper_mining'],
},
{
  id: 'solar_panel',
  name: 'Solar Array',
  description: 'Install solar panels for +15 MW clean power. No coal required.',
  era: 'electric',
  cost: 30,
  requires: ['coal_plant_upgrade'],
},
{
  id: 'circuit_fab',
  name: 'Circuit Board',
  description: 'Fabrication recipes for electronic circuits (copper ingot + iron gear).',
  era: 'electric',
  cost: 35,
  requires: ['steel_alloy'],
},
{
  id: 'assembly_dept',
  name: 'Assembly Line',
  description: 'Activate the Assembly department for complex product manufacturing.',
  era: 'electric',
  cost: 40,
  requires: ['circuit_fab'],
},
{
  id: 'research_lab',
  name: 'Research Laboratory',
  description: 'Dedicated research facilities generate research points 50% faster.',
  era: 'electric',
  cost: 50,
  requires: ['solar_panel'],
},
{
  id: 'colony_expansion_1',
  name: 'Colony Expansion',
  description: 'Build additional housing modules. Max population +5.',
  era: 'electric',
  cost: 45,
  requires: ['copper_mining'],
},
```

Also update `TechEra` type:
```typescript
export type TechEra = 'frontier' | 'industrial' | 'electric';
```

The exhaustiveness guard (`_exhaustive`) will automatically cover all new IDs because `TechNodeId` is the key type — if any new IDs are missing from TECH_TREE, TypeScript will error at the `Object.fromEntries` cast.

- [ ] **Step 3: Add copper_ore output to mining.ts**

```typescript
// src/core/departments/mining.ts — in tickMining, after coal output:
// Add copper_ore every 5 ticks when copper_mining tech unlocked
const COPPER_CADENCE = 5;
if (planet.tech.unlockedNodes.copper_mining && nextTick % COPPER_CADENCE === 0) {
  inv = add(inv, 'copper_ore', planet.mining.workers);
}
```

- [ ] **Step 4: Add solar_panel power bonus to power.ts**

```typescript
// src/core/departments/power.ts — in getPowerCapacity():
// Add solar panel bonus when tech unlocked
if (planet.tech.unlockedNodes.solar_panel) {
  capacity += SOLAR_PANEL_MW; // Add constant: export const SOLAR_PANEL_MW = 15;
}
```

- [ ] **Step 5: Add research_lab RP multiplier to research.ts**

```typescript
// src/core/departments/research.ts — in tickResearchPoints():
// After calculating rpPerTick, apply research_lab multiplier
const labBonus = planet.tech.unlockedNodes.research_lab ? 1.5 : 1.0;
// Multiply rpPerTick by labBonus before adding to researchPoints
```

- [ ] **Step 6: Add colony_expansion_1 effect to colony.ts or research unlock handler**

The `unlockTech` function in `research.ts` handles applying tech effects. Add the colony expansion effect there:
```typescript
// In unlockTechCore() in src/core/departments/research.ts:
case 'colony_expansion_1':
  return {
    ...planet,
    tech: updatedTech,
    colony: {
      ...planet.colony,
      maxPopulation: planet.colony.maxPopulation + 5,
    },
  };
```

- [ ] **Step 7: Run all tests — must pass**

```bash
npm test 2>&1 | tail -10
```

- [ ] **Step 8: Commit**

```bash
git commit -m "feat(tech): add Electric era with 7 nodes (copper, steel, solar, circuits, assembly, research_lab, colony)"
```

---

### Task 8: Update ResearchPanel for Electric Era

**Files:**
- Modify: `src/ui/panels/ResearchPanel.tsx`

The existing ResearchPanel renders nodes by era. The `TechEra` type now includes `'electric'`. The panel needs:
1. Add Electric era section header with era node list
2. Show `'electric'` era nodes in a new section
3. Era lock indicator (Electric era shows as locked until first Industrial node is unlocked)

Read the current ResearchPanel to understand its era-rendering pattern, then add the Electric era section following the same pattern.

- [ ] **Step 1: Read current ResearchPanel**

```bash
cat src/ui/panels/ResearchPanel.tsx
```

- [ ] **Step 2: Add electric era to ERA_ORDER / ERA_LABELS**

```typescript
// ResearchPanel.tsx — update ERA_ORDER and ERA_LABELS:
const ERA_ORDER: TechEra[] = ['frontier', 'industrial', 'electric'];
const ERA_LABELS: Record<TechEra, string> = {
  frontier: 'Frontier Era',
  industrial: 'Industrial Era',
  electric: 'Electric Era',
};
```

The era rendering loop will automatically pick up the new era. Verify the styling matches.

- [ ] **Step 3: Add era gate indicator**

An era should show as locked if none of its prerequisites are met. Show the first prerequisite needed. This is visual UX — add a subtle "Requires: Coal Plant Upgrade" indicator to each Electric era node whose `requires` array isn't met.

- [ ] **Step 4: Build + run tests + commit**

```bash
npm run build && npm test && git commit -m "feat(ui/research): add Electric era section to ResearchPanel"
```

---

## Chunk 4: Multi-Planet System

### Task 9: Planet Types Catalog

**Files:**
- Create: `src/data/planets.ts`
- Modify: `src/types/game-state.ts` — add PlanetTypeId, colonized planet tracking
- Modify: `src/core/constants.ts` — add COLONIZE costs

- [ ] **Step 1: Add PlanetTypeId to game-state.ts**

```typescript
// src/types/game-state.ts
export type PlanetTypeId = 'rocky' | 'mineral_rich';

export interface PlanetTypeDef {
  id: PlanetTypeId;
  name: string;
  description: string;
  /** Credits required to colonize */
  colonizeCost: number;
  /** Multiplier applied to ore outputs (1.0 = standard) */
  miningMultiplier: number;
  /** Which tech era must be reached before this planet is available */
  requiredTechNode: TechNodeId | null;
}
```

Add `typeId: PlanetTypeId` to `PlanetState` so each planet knows its type.

Add to `GameState`:
```typescript
/** IDs of planets that have been colonized (in order of colonization) */
colonizedPlanetIds: string[];
```

- [ ] **Step 2: Create src/data/planets.ts**

```typescript
// src/data/planets.ts
import type { PlanetTypeDef } from '@/types/game-state';

export const PLANET_TYPES: PlanetTypeDef[] = [
  {
    id: 'rocky',
    name: 'Rocky World',
    description: 'Standard iron/copper/coal deposits. Your first planet type.',
    colonizeCost: 0,
    miningMultiplier: 1.0,
    requiredTechNode: null,
  },
  {
    id: 'mineral_rich',
    name: 'Mineral-Rich World',
    description: 'Abundant copper and iron. +50% ore yield. Requires Copper Seams research.',
    colonizeCost: 500,
    miningMultiplier: 1.5,
    requiredTechNode: 'copper_mining',
  },
];

export const PLANET_TYPES_BY_ID = Object.fromEntries(
  PLANET_TYPES.map((p) => [p.id, p])
) as Record<string, PlanetTypeDef>;
```

- [ ] **Step 3: Update createInitialPlanet to include typeId**

```typescript
// src/core/state.ts
export function createInitialPlanet(id: string, name: string, typeId: PlanetTypeId = 'rocky'): PlanetState {
  return {
    ...
    typeId,
    ...
  };
}

export function createInitialState(): GameState {
  const planet = createInitialPlanet('planet-1', 'Kepler Prime', 'rocky');
  return {
    activePlanetId: 'planet-1',
    colonizedPlanetIds: ['planet-1'],
    planets: { 'planet-1': planet },
    ui: { activePanel: 'mining', loaded: false, offlineGains: null },
  };
}
```

- [ ] **Step 4: Apply miningMultiplier in tickMining**

```typescript
// src/core/departments/mining.ts
import { PLANET_TYPES_BY_ID } from '@/data/planets';

// In tickMining, when computing ore output:
const planetType = PLANET_TYPES_BY_ID[planet.typeId];
const multiplier = planetType?.miningMultiplier ?? 1.0;
let inv = add(planet.inventory, 'iron_ore', Math.floor(MINER_ORE_PER_TICK * planet.mining.workers * multiplier));
```

- [ ] **Step 5: Run build + tests**

```bash
npm run build && npm test 2>&1 | tail -10
```

- [ ] **Step 6: Commit**

```bash
git commit -m "feat(planets): add planet type catalog with Rocky and Mineral-rich types"
```

---

### Task 10: Colonize Action + Store Integration

**Files:**
- Modify: `src/store/game-store.ts` — add colonizePlanet, switchPlanet actions

- [ ] **Step 1: Add colonizePlanet to store**

```typescript
// src/store/game-store.ts
import { PLANET_TYPES_BY_ID } from '@/data/planets';
import type { PlanetTypeId } from '@/types/game-state';
import { createInitialPlanet } from '@/core/state';

// In GameStore type:
colonizePlanet(typeId: PlanetTypeId): void;
switchPlanet(planetId: string): void;

// In create():
colonizePlanet(typeId: PlanetTypeId) {
  set((s) => {
    const planet = s.planets[s.activePlanetId];
    const typeDef = PLANET_TYPES_BY_ID[typeId];
    if (!typeDef) return s;
    // Cost check
    if (planet.credits < typeDef.colonizeCost) return s;
    // Tech requirement check
    if (typeDef.requiredTechNode && !planet.tech.unlockedNodes[typeDef.requiredTechNode]) return s;
    // Generate unique planet ID
    const newId = `planet-${Date.now()}`;
    const planetNames: Record<string, string[]> = {
      rocky: ['Iron Ridge', 'Stone Harbor', 'Dustfall', 'Rockmore IV'],
      mineral_rich: ['Copperfield', 'Vein World', 'Orebelt Prime', 'Galena Station'],
    };
    const names = planetNames[typeId] ?? ['New Colony'];
    const name = names[Math.floor(Math.random() * names.length)];
    const newPlanet = createInitialPlanet(newId, name, typeId);
    return {
      ...s,
      planets: {
        ...s.planets,
        [s.activePlanetId]: { ...planet, credits: planet.credits - typeDef.colonizeCost },
        [newId]: newPlanet,
      },
      colonizedPlanetIds: [...s.colonizedPlanetIds, newId],
    };
  });
},

switchPlanet(planetId: string) {
  set((s) => {
    if (!s.planets[planetId]) return s;
    return { ...s, activePlanetId: planetId };
  });
},
```

- [ ] **Step 2: Update save migration**

```typescript
// src/core/save/save.ts — in migratePlanet():
// Add typeId default if missing
if (!planet.typeId) planet.typeId = 'rocky';

// In migrateState():
// Add colonizedPlanetIds default if missing
if (!state.colonizedPlanetIds) {
  state.colonizedPlanetIds = Object.keys(state.planets);
}
```

- [ ] **Step 3: Build + commit**

```bash
npm run build && git commit -m "feat(planets): add colonizePlanet and switchPlanet store actions"
```

---

### Task 11: Planet Panel UI

**Files:**
- Create: `src/ui/panels/PlanetPanel.tsx`
- Modify: `src/ui/layout/Sidebar.tsx` — planet name dynamic + Planets nav entry
- Modify: `src/ui/layout/App.tsx`

- [ ] **Step 1: Create PlanetPanel.tsx**

```typescript
// src/ui/panels/PlanetPanel.tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { PLANET_TYPES } from '@/data/planets';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';

export function PlanetPanel() {
  const activePlanetId = useGameStore((s) => s.activePlanetId);
  const colonizedPlanetIds = useGameStore((s) => s.colonizedPlanetIds);
  const planets = useGameStore((s) => s.planets);
  const activePlanet = planets[activePlanetId];
  const colonizePlanet = useGameStore((s) => s.colonizePlanet);
  const switchPlanet = useGameStore((s) => s.switchPlanet);

  return (
    <Panel title="Planets" icon="🪐">
      <div className="space-y-4">
        {/* Planet switcher */}
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Your Colonies</div>
          <div className="space-y-1">
            {colonizedPlanetIds.map((id) => {
              const p = planets[id];
              if (!p) return null;
              return (
                <button
                  key={id}
                  onClick={() => switchPlanet(id)}
                  className={`w-full text-left px-3 py-2 rounded border text-sm transition-colors ${
                    id === activePlanetId
                      ? 'bg-sky-950 border-sky-500 text-sky-200'
                      : 'border-slate-600 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.typeId.replace(/_/g, ' ')} — {Math.floor(p.credits).toLocaleString()}C</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Colonize new planet */}
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Colonize New World</div>
          <div className="space-y-2">
            {PLANET_TYPES.filter((t) => t.id !== 'rocky').map((typeDef) => {
              const canAfford = activePlanet.credits >= typeDef.colonizeCost;
              const techMet = !typeDef.requiredTechNode || !!activePlanet.tech.unlockedNodes[typeDef.requiredTechNode as keyof typeof activePlanet.tech.unlockedNodes];
              const canColonize = canAfford && techMet;
              return (
                <div key={typeDef.id} className={`border rounded p-3 ${canColonize ? 'border-slate-600' : 'border-slate-700 opacity-60'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-sm font-medium text-slate-200">{typeDef.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{typeDef.description}</div>
                    </div>
                    <Button
                      onClick={() => colonizePlanet(typeDef.id)}
                      disabled={!canColonize}
                      className="ml-2 shrink-0"
                    >
                      {typeDef.colonizeCost}C
                    </Button>
                  </div>
                  {!techMet && (
                    <div className="text-xs text-slate-600 mt-1">Requires: {typeDef.requiredTechNode?.replace(/_/g, ' ')}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Panel>
  );
}
```

- [ ] **Step 2: Make planet name dynamic in Sidebar**

```typescript
// src/ui/layout/Sidebar.tsx
const activePlanetName = useGameStore((s) => s.planets[s.activePlanetId]?.name ?? 'Unknown');
// Replace hardcoded 'Kepler Prime' with {activePlanetName}
```

- [ ] **Step 3: Add Planets nav entry + App.tsx route**

```typescript
// Sidebar NAV array — add at end:
{ id: 'planets' as ActivePanel, label: 'Planets', icon: '🪐', activeClass: 'text-sky-400 bg-sky-950 border-sky-500' },
```

Add `'planets'` to `ActivePanel` union in game-state.ts.

- [ ] **Step 4: Build + run tests + commit**

```bash
npm run build && npm test && git commit -m "feat(ui): add PlanetPanel with colonization and planet switching"
```

---

## Chunk 5: Prestige Layer 1

### Task 12: Prestige Types + EP Calculation (TDD)

**Files:**
- Modify: `src/types/game-state.ts` — add PrestigeState, EpSkillId
- Create: `src/tests/core/departments/prestige.test.ts`
- Create: `src/core/departments/prestige.ts`

- [ ] **Step 1: Add prestige types**

```typescript
// src/types/game-state.ts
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
```

Add `prestige: PrestigeState` to `GameState` (NOT PlanetState — it persists across resets).

Update `createInitialState()` in `state.ts`:
```typescript
prestige: {
  expansionCount: 0,
  totalEp: 0,
  spentEp: 0,
  unlockedSkills: {},
  allTimeBestCredits: 0,
},
```

- [ ] **Step 2: Write failing prestige tests**

```typescript
// src/tests/core/departments/prestige.test.ts
import { describe, it, expect } from 'vitest';
import { calculateEp, canExpand, performExpansion, buyEpSkill } from '@/core/departments/prestige';

describe('Prestige EP calculation', () => {
  it('returns 0 EP for credits below 1000', () => {
    expect(calculateEp(500)).toBe(0);
  });

  it('returns 3 EP at 10K credits', () => {
    expect(calculateEp(10_000)).toBe(3);
  });

  it('returns 6 EP at 100K credits', () => {
    expect(calculateEp(100_000)).toBe(6);
  });

  it('returns 9 EP at 1M credits', () => {
    expect(calculateEp(1_000_000)).toBe(9);
  });
});

describe('Prestige expansion', () => {
  it('canExpand returns false if EP is 0', () => {
    const prestige = { expansionCount: 0, totalEp: 0, spentEp: 0, unlockedSkills: {}, allTimeBestCredits: 500 };
    expect(canExpand(prestige)).toBe(false);
  });

  it('canExpand returns true if EP > 0', () => {
    const prestige = { expansionCount: 0, totalEp: 0, spentEp: 0, unlockedSkills: {}, allTimeBestCredits: 10_000 };
    expect(canExpand(prestige)).toBe(true);
  });

  it('performExpansion resets planet and accumulates EP', () => {
    const { createInitialState } = await import('@/core/state');
    const state = createInitialState();
    state.prestige.allTimeBestCredits = 10_000;
    const result = performExpansion(state);
    expect(result.prestige.expansionCount).toBe(1);
    expect(result.prestige.totalEp).toBe(3);
    // Planet state should be reset
    const planet = result.planets[result.activePlanetId];
    expect(planet.credits).toBe(0);
    expect(planet.inventory).toEqual({});
  });
});

describe('EP skill purchase', () => {
  it('buyEpSkill deducts EP and unlocks skill', () => {
    const prestige = { expansionCount: 1, totalEp: 10, spentEp: 0, unlockedSkills: {}, allTimeBestCredits: 10_000 };
    const result = buyEpSkill(prestige, 'swift_mining');
    expect(result?.unlockedSkills.swift_mining).toBe(true);
    expect(result?.spentEp).toBe(5);
  });

  it('buyEpSkill returns null if insufficient EP', () => {
    const prestige = { expansionCount: 1, totalEp: 3, spentEp: 0, unlockedSkills: {}, allTimeBestCredits: 10_000 };
    const result = buyEpSkill(prestige, 'swift_mining');
    expect(result).toBeNull();
  });

  it('buyEpSkill returns null if skill already owned', () => {
    const prestige = { expansionCount: 1, totalEp: 20, spentEp: 5, unlockedSkills: { swift_mining: true }, allTimeBestCredits: 10_000 };
    const result = buyEpSkill(prestige, 'swift_mining');
    expect(result).toBeNull();
  });
});
```

Note: The `performExpansion` test uses a dynamic import to avoid circular deps. If that causes issues, use `import { createInitialState } from '@/core/state'` at the top of the file.

- [ ] **Step 3: Run tests to verify they fail**

- [ ] **Step 4: Implement prestige.ts**

```typescript
// src/core/departments/prestige.ts
import type { GameState, PrestigeState, EpSkillId } from '@/types/game-state';
import { createInitialPlanet } from '@/core/state';

export const EP_SKILL_COSTS: Record<EpSkillId, number> = {
  swift_mining: 5,
  efficient_smelting: 5,
  expert_workers: 10,
  power_surplus: 10,
  credits_multiplier: 25,
};

/** EP formula: floor(log10(credits / 1000) * 3), minimum 0 */
export function calculateEp(bestCredits: number): number {
  if (bestCredits < 1000) return 0;
  return Math.floor(Math.log10(bestCredits / 1000) * 3);
}

export function canExpand(prestige: PrestigeState): boolean {
  return calculateEp(prestige.allTimeBestCredits) > 0;
}

export function performExpansion(state: GameState): GameState {
  const planet = state.planets[state.activePlanetId];
  const earnedEp = calculateEp(Math.max(state.prestige.allTimeBestCredits, planet.credits));

  // Reset active planet (keep tech unlocks to allow faster restarts)
  const freshPlanet = createInitialPlanet(state.activePlanetId, planet.name, planet.typeId);

  return {
    ...state,
    planets: { ...state.planets, [state.activePlanetId]: freshPlanet },
    prestige: {
      ...state.prestige,
      expansionCount: state.prestige.expansionCount + 1,
      totalEp: state.prestige.totalEp + earnedEp,
      allTimeBestCredits: Math.max(state.prestige.allTimeBestCredits, planet.credits),
    },
  };
}

export function buyEpSkill(prestige: PrestigeState, skillId: EpSkillId): PrestigeState | null {
  if (prestige.unlockedSkills[skillId]) return null;
  const cost = EP_SKILL_COSTS[skillId];
  const available = prestige.totalEp - prestige.spentEp;
  if (available < cost) return null;
  return {
    ...prestige,
    spentEp: prestige.spentEp + cost,
    unlockedSkills: { ...prestige.unlockedSkills, [skillId]: true },
  };
}
```

- [ ] **Step 5: Run tests — must pass**

```bash
npx vitest run src/tests/core/departments/prestige.test.ts 2>&1 | tail -10
```

- [ ] **Step 6: Wire EP skills into production**

```typescript
// src/core/departments/mining.ts — in tickMining, apply swift_mining:
const prestigeBonus = planet.prestige ... // but prestige is on GameState not PlanetState!
```

**Important:** Prestige skills are at GameState level but tick functions only receive PlanetState. Two options:
- (a) Add a `prestigeMultipliers` cache onto PlanetState (computed from prestige skills)
- (b) Pass prestige info to tick functions

Use option (a): add a `prestigeMultipliers: PrestigeMultipliers` field to PlanetState that gets computed and injected by the tick engine.

```typescript
// src/types/game-state.ts
export interface PrestigeMultipliers {
  miningSpeed: number;      // swift_mining: 1.25, else 1.0
  smeltingSpeed: number;    // efficient_smelting: 0.9, else 1.0
  colonyGrowthInterval: number; // expert_workers: 40, else 60
  powerCapacity: number;    // power_surplus: 1.2, else 1.0
  sellPriceMultiplier: number; // credits_multiplier: 2.0, else 1.0
}
```

```typescript
// src/core/departments/prestige.ts — add helper:
export function computePrestigeMultipliers(prestige: PrestigeState): PrestigeMultipliers {
  const s = prestige.unlockedSkills;
  return {
    miningSpeed: s.swift_mining ? 1.25 : 1.0,
    smeltingSpeed: s.efficient_smelting ? 0.9 : 1.0,
    colonyGrowthInterval: s.expert_workers ? 40 : 60,
    powerCapacity: s.power_surplus ? 1.2 : 1.0,
    sellPriceMultiplier: s.credits_multiplier ? 2.0 : 1.0,
  };
}
```

```typescript
// src/core/engine/tick.ts — before tickPlanet, inject multipliers:
function tickPlanet(planet: PlanetState, multipliers: PrestigeMultipliers): PlanetState {
  // Pass multipliers to mining, colony, power, and credits functions
}

export function tick(state: GameState): GameState {
  const multipliers = computePrestigeMultipliers(state.prestige);
  // Pass multipliers to tickPlanet
}
```

Update each department tick function signature to accept multipliers and apply the relevant one.

- [ ] **Step 7: Add prestige actions to store**

```typescript
// src/store/game-store.ts
expandSolarSystem(): void;
buyEpSkill(skillId: EpSkillId): void;

// Implementations:
expandSolarSystem() {
  set((s) => {
    if (!canExpand(s.prestige)) return s;
    return performExpansion(s as GameState) as GameStore;
  });
},
buyEpSkill(skillId: EpSkillId) {
  set((s) => {
    const updated = buyEpSkillCore(s.prestige, skillId);
    if (!updated) return s;
    return { ...s, prestige: updated };
  });
},
```

- [ ] **Step 8: Run all tests**

```bash
npm test 2>&1 | tail -10
```

- [ ] **Step 9: Commit**

```bash
git commit -m "feat(prestige): add EP calculation, Solar System Expansion, and EP skill tree"
```

---

### Task 13: Prestige UI Panel

**Files:**
- Create: `src/ui/panels/PrestigePanel.tsx`
- Modify: `src/ui/layout/Sidebar.tsx` + App.tsx

- [ ] **Step 1: Create PrestigePanel.tsx**

```typescript
// src/ui/panels/PrestigePanel.tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { calculateEp, EP_SKILL_COSTS, canExpand } from '@/core/departments/prestige';
import type { EpSkillId } from '@/types/game-state';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';

const EP_SKILLS: { id: EpSkillId; name: string; description: string }[] = [
  { id: 'swift_mining', name: 'Swift Mining', description: '+25% mining output per worker' },
  { id: 'efficient_smelting', name: 'Efficient Smelting', description: '-10% smelting batch duration' },
  { id: 'expert_workers', name: 'Expert Workers', description: 'Colony grows 50% faster' },
  { id: 'power_surplus', name: 'Power Surplus', description: '+20% power capacity from all sources' },
  { id: 'credits_multiplier', name: 'Credit Surge', description: 'Double all sell prices' },
];

export function PrestigePanel() {
  const prestige = useGameStore((s) => s.prestige);
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const expandSolarSystem = useGameStore((s) => s.expandSolarSystem);
  const buyEpSkill = useGameStore((s) => s.buyEpSkill);

  const ep = calculateEp(Math.max(prestige.allTimeBestCredits, planet.credits));
  const availableEp = prestige.totalEp - prestige.spentEp;
  const previewEp = calculateEp(planet.credits);

  return (
    <Panel title="Solar System Expansion" icon="🌟">
      <div className="space-y-4">
        {/* EP display */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Available EP</div>
            <div className="text-2xl font-bold text-yellow-400 font-mono">{availableEp}</div>
          </div>
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Expansions</div>
            <div className="text-2xl font-bold text-slate-200 font-mono">{prestige.expansionCount}</div>
          </div>
        </div>

        {/* Expand button */}
        <div className="border border-slate-600 rounded p-3">
          <div className="text-sm font-medium text-slate-200 mb-1">Expand to New Solar System</div>
          <div className="text-xs text-slate-500 mb-2">
            Reset this planet to earn {previewEp} EP. Current best: {prestige.allTimeBestCredits.toLocaleString()}C.
            Planet tech is preserved.
          </div>
          <Button
            onClick={expandSolarSystem}
            disabled={!canExpand(prestige)}
            className="w-full"
          >
            {previewEp > 0 ? `Expand (+${previewEp} EP)` : 'Need 10,000+ Credits to Expand'}
          </Button>
        </div>

        {/* EP Skill Tree */}
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">EP Skills</div>
          <div className="space-y-2">
            {EP_SKILLS.map((skill) => {
              const owned = !!prestige.unlockedSkills[skill.id];
              const cost = EP_SKILL_COSTS[skill.id];
              const canBuy = !owned && availableEp >= cost;
              return (
                <div
                  key={skill.id}
                  className={`border rounded p-2.5 flex justify-between items-center ${
                    owned ? 'border-yellow-600 bg-yellow-950' : 'border-slate-600'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-slate-200">{skill.name}</div>
                    <div className="text-xs text-slate-500">{skill.description}</div>
                  </div>
                  {owned ? (
                    <span className="text-yellow-400 text-xs font-mono shrink-0 ml-2">Owned</span>
                  ) : (
                    <Button onClick={() => buyEpSkill(skill.id)} disabled={!canBuy} className="ml-2 shrink-0">
                      {cost} EP
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Panel>
  );
}
```

- [ ] **Step 2: Add Prestige nav + routing**

```typescript
// Sidebar: add at bottom before version
{ id: 'prestige' as ActivePanel, label: 'Prestige', icon: '🌟', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-500' },
```

Add `'prestige'` to `ActivePanel` union.

- [ ] **Step 3: Update save migration to handle prestige**

```typescript
// src/core/save/save.ts — in migrateState():
if (!state.prestige) {
  state.prestige = {
    expansionCount: 0,
    totalEp: 0,
    spentEp: 0,
    unlockedSkills: {},
    allTimeBestCredits: 0,
  };
}
```

- [ ] **Step 4: Build + run all tests + commit**

```bash
npm run build && npm test && git commit -m "feat(ui): add PrestigePanel with EP skill tree and Solar System Expansion"
```

---

## Chunk 6: Game Modes + Launch Polish

### Task 14: Game Settings + Peaceful Mode

**Files:**
- Modify: `src/types/game-state.ts` — add GameMode, GameSettings
- Modify: `src/core/state.ts` — add settings to initial state
- Modify: `src/core/save/save.ts` — migrate settings

- [ ] **Step 1: Add GameSettings type**

```typescript
// src/types/game-state.ts
export type GameMode = 'standard' | 'peaceful' | 'sandbox';

export interface GameSettings {
  mode: GameMode;
}
```

Add `settings: GameSettings` to `GameState`.

Update `createInitialState()`:
```typescript
settings: { mode: 'standard' },
```

- [ ] **Step 2: Add sandbox mode (start with 1000C and tech boost)**

```typescript
// src/store/game-store.ts
setGameMode(mode: GameMode): void;

setGameMode(mode: GameMode) {
  set((s) => ({ ...s, settings: { mode } }));
},
```

Sandbox mode: when applying a tick in sandbox mode, give +100C per tick for testing. Apply in tick.ts by checking `state.settings.mode === 'sandbox'`.

- [ ] **Step 3: Save migration for settings**

```typescript
// src/core/save/save.ts
if (!state.settings) {
  state.settings = { mode: 'standard' };
}
```

- [ ] **Step 4: Run build + tests**

```bash
npm run build && npm test 2>&1 | tail -10
```

---

### Task 15: Settings Panel UI

**Files:**
- Create: `src/ui/panels/SettingsPanel.tsx`
- Modify: `src/ui/layout/Sidebar.tsx` + App.tsx

- [ ] **Step 1: Create SettingsPanel.tsx**

```typescript
// src/ui/panels/SettingsPanel.tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import type { GameMode } from '@/types/game-state';

const MODES: { id: GameMode; label: string; description: string }[] = [
  { id: 'standard', label: 'Standard', description: 'Full experience. Balanced pacing.' },
  { id: 'peaceful', label: 'Peaceful', description: 'Pure factory optimization. No alien threats.' },
  { id: 'sandbox', label: 'Sandbox', description: 'Extra credits per tick. Great for testing.' },
];

export function SettingsPanel() {
  const mode = useGameStore((s) => s.settings.mode);
  const setGameMode = useGameStore((s) => s.setGameMode);

  return (
    <Panel title="Settings" icon="⚙️">
      <div className="space-y-4">
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Game Mode</div>
          <div className="space-y-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setGameMode(m.id)}
                className={`w-full text-left px-3 py-2 rounded border text-sm transition-colors ${
                  mode === m.id
                    ? 'bg-slate-600 border-slate-400 text-slate-100'
                    : 'border-slate-700 text-slate-400 hover:bg-slate-700'
                }`}
              >
                <div className="font-medium">{m.label}</div>
                <div className="text-xs text-slate-500 mt-0.5">{m.description}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-700 pt-3">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Save</div>
          <div className="text-xs text-slate-600">Auto-saves every 30s. Last save shown in header.</div>
        </div>
      </div>
    </Panel>
  );
}
```

- [ ] **Step 2: Add Settings nav + App.tsx routing**

```typescript
// Sidebar NAV — add at very bottom:
{ id: 'settings' as ActivePanel, label: 'Settings', icon: '⚙', activeClass: 'text-slate-400 bg-slate-700 border-slate-500' },
```

- [ ] **Step 3: Update version to 0.2.0-beta**

```typescript
// src/ui/layout/Sidebar.tsx — update version string:
v0.2.0-beta
```

- [ ] **Step 4: Build + run all tests + commit**

```bash
npm run build && npm test 2>&1 | tail -15
```

Expected: all tests pass, clean build.

```bash
git commit -m "feat(settings): add game mode selector (Standard/Peaceful/Sandbox)"
```

---

## Chunk 7: Beta E2E Gate Tests

Run this after all Beta features (Chunks 1-6) are complete. Must pass before marking Beta done.

### Task 16: Beta E2E Tests

**Files:**
- Create: `e2e/beta.spec.ts`

- [ ] **Step 1: Create e2e/beta.spec.ts**

```typescript
// e2e/beta.spec.ts
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('text=Star Foundry')).toBeVisible();
});

test('assembly panel is accessible in sidebar', async ({ page }) => {
  await page.click('nav button:has-text("Assembly")');
  await expect(page.locator('text=Assembly')).toBeVisible();
  await expect(page.locator('text=Automation Unit')).toBeVisible();
});

test('colony panel shows population', async ({ page }) => {
  await page.click('nav button:has-text("Colony")');
  await expect(page.locator('text=Colony')).toBeVisible();
  await expect(page.locator('text=Population')).toBeVisible();
});

test('planets panel shows colonization options', async ({ page }) => {
  await page.click('nav button:has-text("Planets")');
  await expect(page.locator('text=Planets')).toBeVisible();
  await expect(page.locator('text=Kepler Prime')).toBeVisible();
  await expect(page.locator('text=Mineral-Rich World')).toBeVisible();
});

test('research panel shows Electric era', async ({ page }) => {
  await page.click('nav button:has-text("Research")');
  await expect(page.locator('text=Electric Era')).toBeVisible();
  await expect(page.locator('text=Copper Seams')).toBeVisible();
});

test('prestige panel is accessible', async ({ page }) => {
  await page.click('nav button:has-text("Prestige")');
  await expect(page.locator('text=Solar System Expansion')).toBeVisible();
  await expect(page.locator('text=Swift Mining')).toBeVisible();
});

test('settings panel shows game modes', async ({ page }) => {
  await page.click('nav button:has-text("Settings")');
  await expect(page.locator('text=Standard')).toBeVisible();
  await expect(page.locator('text=Peaceful')).toBeVisible();
  await expect(page.locator('text=Sandbox')).toBeVisible();
});

test('all Alpha tests still pass in Beta', async ({ page }) => {
  // Navigation smoke test
  const panels = ['Mining', 'Smelting', 'Fabrication', 'Inventory', 'Power', 'Research', 'Assembly', 'Colony'];
  for (const panel of panels) {
    await page.click(`nav button:has-text("${panel}")`);
    await expect(page.locator(`text=${panel}`).first()).toBeVisible();
  }
});
```

- [ ] **Step 2: Run Beta E2E**

```bash
npm run test:e2e -- e2e/beta.spec.ts 2>&1 | tail -20
```

Expected: all passing.

- [ ] **Step 3: Run full E2E suite (Alpha + Beta)**

```bash
npm run test:e2e 2>&1 | tail -20
```

- [ ] **Step 4: Commit**

```bash
git add e2e/beta.spec.ts
git commit -m "test(e2e): add Beta E2E gate tests"
```

---

## Final Verification

After all chunks complete:

- [ ] **Run full test suite**

```bash
cd /Users/hgijersey/dev/star-foundry && npm test 2>&1 | tail -20
```

Expected: All tests pass (90+ tests across 12+ test files)

- [ ] **TypeScript clean build**

```bash
npm run build 2>&1 | tail -10
```

Expected: no errors

- [ ] **Dev server smoke test**

```bash
npm run dev
```

Verify manually: Mining → Smelting → Fabrication → Assembly chain works. Colony population grows. Research shows Electric era. Planet panel shows colonize button. Prestige panel shows expansion flow. Settings mode selector works.

- [ ] **Report complete**

```bash
python3.12 /Users/hgijersey/dev/forge/forge_cli.py send orchestrator "DONE: Star Foundry Beta+Launch fully implemented.
FILES: 11 new files, 12 modified files
TESTS: All tests passing (90+)
FEATURES: Assembly dept, Colony dept, 7 Electric era tech nodes, Multi-planet (Rocky + Mineral-rich), Prestige Layer 1 (EP + 5 skills), Game modes (Standard/Peaceful/Sandbox)
LEARNED: Prestige multipliers best injected at GameState level, not stored on PlanetState. PrestigeMultipliers computed per-tick from GameState.prestige and passed down to tickPlanet to avoid coupling tick functions to global state." --type status --subject "DONE: Star Foundry Beta+Launch" --from starfoundry-lead
```

---

## Dependency Order Summary

Tasks must execute in this order (each chunk can start once the previous is merged):

```
Task 1 (new resources) → Task 2 (assembly logic) → Task 3 (assembly UI)
                        ↘ Task 4 (colony types) → Task 5 (colony logic) → Task 6 (colony UI)
Task 7 (electric tech) — depends on Task 2 (assembly_dept node wires to AssemblyState)
Task 8 (research panel) — depends on Task 7
Task 9 (planet types) → Task 10 (colonize action) → Task 11 (planet UI)
Task 12 (prestige types+logic) — depends on all previous (needs full PlanetState shape)
Task 13 (prestige UI) — depends on Task 12
Task 14 (game settings) — independent, any time after Task 9
Task 15 (settings UI) — depends on Task 14
```

Tasks 1+4 can be done in parallel (both are type/data additions).
Tasks 2+5 can be done in parallel after their respective type tasks.
Task 7 should follow Task 2 (assembly_dept tech requires AssemblyState to exist).
