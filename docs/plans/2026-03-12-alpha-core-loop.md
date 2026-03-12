# Star Foundry Alpha — Core Loop Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a playable browser game with one planet — click to mine iron ore, smelt into ingots, fabricate iron gears, sell for credits, buy a passive miner. Full idle loop with offline progress.

**Architecture:** Single Vite/React/TypeScript app with a flat `src/` structure: `data/ → core/ → store/ → ui/` one-way data flow. Pure functions in `core/`, thin Zustand wrapper in `store/`, React UI in `ui/`. 1 tick/second game loop with offline catch-up. `break_infinity.js` for all numeric math from day one.

**Tech Stack:** React 18, TypeScript 5, Tailwind CSS 3, Zustand 4, break_infinity.js, Vitest, Vite 5

**Design Language:** `#0B0F19` bg, `#1E293B` panels, Inter UI font, JetBrains Mono numbers, Mining=`#3B82F6` blue, Smelting=`#F97316` orange

**Alpha Scope:**
- Resources: Iron Ore, Coal, Iron Ingot, Iron Gear
- Mining: click-to-mine + 1 purchasable passive miner (costs 50 credits)
- Smelting: Iron Ore ×2 + Coal ×1 → Iron Ingot (3s)
- Fabrication: Iron Ingot ×1 → Iron Gear (5s)
- Credits: sell any resource (Iron Ore=1C, Coal=1C, Iron Ingot=10C, Iron Gear=50C)
- Offline progress: cap 8 hours, calculated on load
- Save: localStorage, auto-save 30s

---

## File Map

```
star-foundry/
├── package.json              # Vite app + deps
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── index.html
├── src/
│   ├── main.tsx
│   ├── types/
│   │   └── game-state.ts     # All TypeScript interfaces: GameState, PlanetState, etc.
│   ├── data/
│   │   ├── resources.ts      # ResourceDef table with id, name, color, sellPrice
│   │   └── departments.ts    # Recipe tables: SMELTING_RECIPES, FABRICATION_RECIPES
│   ├── core/
│   │   ├── constants.ts      # TICK_MS, OFFLINE_CAP_HOURS, costs, rates
│   │   ├── state.ts          # createInitialState()
│   │   ├── engine/
│   │   │   └── tick.ts       # tick(state)→state, calculateOfflineProgress()
│   │   ├── departments/
│   │   │   ├── mining.ts     # clickMine(), tickMining(), buyMiner()
│   │   │   ├── smelting.ts   # setSmeltingRecipe(), tickSmelting()
│   │   │   └── fabrication.ts # setFabricationRecipe(), tickFabrication()
│   │   └── save/
│   │       └── save.ts       # serialize(), deserialize(), localStorage helpers
│   ├── store/
│   │   ├── game-store.ts     # Zustand store (wraps all core functions)
│   │   └── use-game-loop.ts  # Tick interval + auto-save hook
│   └── ui/
│       ├── layout/
│       │   ├── App.tsx
│       │   ├── Layout.tsx
│       │   └── Sidebar.tsx
│       ├── shared/
│       │   ├── Panel.tsx
│       │   ├── Button.tsx
│       │   ├── ProgressBar.tsx
│       │   └── BigNumberDisplay.tsx  # break_infinity.js formatted display
│       └── panels/
│           ├── MiningPanel.tsx
│           ├── SmeltingPanel.tsx
│           └── FabricationPanel.tsx
└── src/tests/                # Vitest unit tests (mirror src/ structure)
    ├── types/
    ├── core/
    │   ├── state.test.ts
    │   ├── engine/tick.test.ts
    │   ├── departments/mining.test.ts
    │   ├── departments/smelting.test.ts
    │   ├── departments/fabrication.test.ts
    │   └── save/save.test.ts
    └── credits.test.ts
```

---

## Chunk 1: Scaffold + Types + Data

### Task 1: Vite Project Scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `vitest.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `tailwind.config.ts`
- Create: `postcss.config.js`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "star-foundry",
  "version": "0.1.0-alpha",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "break_infinity.js": "^1.1.3",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "zustand": "^4.5.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "autoprefixer": "^10.4.0",
    "jsdom": "^25.0.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.7.0",
    "vite": "^5.4.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "jsx": "react-jsx",
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create vite.config.ts**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  server: { port: 3001 },
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
});
```

- [ ] **Step 4: Create vitest.config.ts**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/tests/**/*.test.ts'],
  },
});
```

- [ ] **Step 5: Create index.html**

```html
<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Star Foundry</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Create tailwind.config.ts**

```ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
export default config;
```

- [ ] **Step 7: Create postcss.config.js**

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 8: Create src/main.tsx with Tailwind global CSS import**

`src/main.tsx`:
```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from '@/ui/layout/App';
import './globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

`src/globals.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html, body, #root {
    height: 100%;
    margin: 0;
    padding: 0;
    background-color: #0B0F19;
    font-family: 'Inter', system-ui, sans-serif;
  }

  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: #0B0F19; }
  ::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
}
```

- [ ] **Step 9: Install dependencies**

```bash
cd /Users/hgijersey/dev/star-foundry
npm install
```

Expected: Installs successfully. `node_modules/break_infinity.js/` exists.

- [ ] **Step 10: Init git and commit**

```bash
cd /Users/hgijersey/dev/star-foundry
git init
git add .
git commit -m "feat: scaffold Vite/React/TS project with Tailwind and break_infinity.js"
```

---

### Task 2: TypeScript Interfaces

**Files:**
- Create: `src/types/game-state.ts`
- Test: `src/tests/core/state.test.ts` (partial — types verified indirectly)

- [ ] **Step 1: Create src/types/game-state.ts**

```ts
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
  tickCount: number;
  lastSavedAt: number; // Date.now() ms
}

// ── UI ──────────────────────────────────────────────────────────
export type ActivePanel = 'mining' | 'smelting' | 'fabrication';

export interface UiState {
  activePanel: ActivePanel;
  loaded: boolean;
}

// ── Root game state ─────────────────────────────────────────────
export interface GameState {
  activePlanetId: string;
  planets: Record<string, PlanetState>;
  ui: UiState;
}

// Re-export Decimal for convenience so callers import from here
export { Decimal };
```

- [ ] **Step 2: Commit**

```bash
git add src/types/
git commit -m "feat(types): add GameState, PlanetState, department state interfaces"
```

---

### Task 3: Static Data — Resources + Recipes

**Files:**
- Create: `src/data/resources.ts`
- Create: `src/data/departments.ts`

- [ ] **Step 1: Create src/data/resources.ts**

```ts
import type { ResourceId } from '@/types/game-state';

export interface ResourceDef {
  id: ResourceId;
  name: string;
  /** Tailwind color class for value display */
  color: string;
  /** Sell price in credits (whole number). 0 = not sellable. */
  sellPrice: number;
}

export const RESOURCES: Record<ResourceId, ResourceDef> = {
  iron_ore: {
    id: 'iron_ore',
    name: 'Iron Ore',
    color: 'text-slate-400',
    sellPrice: 1,
  },
  coal: {
    id: 'coal',
    name: 'Coal',
    color: 'text-slate-500',
    sellPrice: 1,
  },
  iron_ingot: {
    id: 'iron_ingot',
    name: 'Iron Ingot',
    color: 'text-slate-300',
    sellPrice: 10,
  },
  iron_gear: {
    id: 'iron_gear',
    name: 'Iron Gear',
    color: 'text-blue-300',
    sellPrice: 50,
  },
};
```

- [ ] **Step 2: Create src/data/departments.ts**

```ts
import type { ResourceId } from '@/types/game-state';

export interface Recipe {
  id: string;
  name: string;
  inputs: Partial<Record<ResourceId, number>>;
  outputs: Partial<Record<ResourceId, number>>;
  /** Duration in ticks (1 tick = 1 second) */
  durationTicks: number;
}

export const SMELTING_RECIPES: Recipe[] = [
  {
    id: 'smelt_iron_ingot',
    name: 'Iron Ingot',
    inputs: { iron_ore: 2, coal: 1 },
    outputs: { iron_ingot: 1 },
    durationTicks: 3,
  },
];

export const FABRICATION_RECIPES: Recipe[] = [
  {
    id: 'fab_iron_gear',
    name: 'Iron Gear',
    inputs: { iron_ingot: 1 },
    outputs: { iron_gear: 1 },
    durationTicks: 5,
  },
];
```

- [ ] **Step 3: Commit**

```bash
git add src/data/
git commit -m "feat(data): add resource definitions and Alpha recipe tables"
```

---

## Chunk 2: Game Core Engine

### Task 4: Constants + Initial State

**Files:**
- Create: `src/core/constants.ts`
- Create: `src/core/state.ts`
- Create: `src/tests/core/state.test.ts`

- [ ] **Step 1: Write the failing test**

`src/tests/core/state.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { createInitialState } from '@/core/state';

describe('createInitialState', () => {
  it('creates planet-1 as active planet', () => {
    const state = createInitialState();
    expect(state.activePlanetId).toBe('planet-1');
    expect(state.planets['planet-1']).toBeDefined();
  });

  it('starts with zero credits and empty inventory', () => {
    const planet = createInitialState().planets['planet-1'];
    expect(planet.credits).toBe(0);
    expect(planet.inventory).toEqual({});
  });

  it('starts with no workers and no active recipes', () => {
    const planet = createInitialState().planets['planet-1'];
    expect(planet.mining.workers).toBe(0);
    expect(planet.smelting.activeRecipeId).toBeNull();
    expect(planet.fabrication.activeRecipeId).toBeNull();
  });

  it('starts with mining as active panel, not loaded', () => {
    const state = createInitialState();
    expect(state.ui.activePanel).toBe('mining');
    expect(state.ui.loaded).toBe(false);
  });
});
```

- [ ] **Step 2: Run to verify fail**

```bash
cd /Users/hgijersey/dev/star-foundry
npm test -- src/tests/core/state.test.ts
```

Expected: FAIL — `Cannot resolve '@/core/state'`

- [ ] **Step 3: Create src/core/constants.ts**

```ts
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
```

- [ ] **Step 4: Create src/core/state.ts**

```ts
import type { GameState, PlanetState } from '@/types/game-state';

export function createInitialPlanet(id: string, name: string): PlanetState {
  return {
    id,
    name,
    inventory: {},
    credits: 0,
    mining: { workers: 0, maxWorkers: 1, tickCount: 0 },
    smelting: { activeRecipeId: null, progressTicks: 0 },
    fabrication: { activeRecipeId: null, progressTicks: 0 },
    tickCount: 0,
    lastSavedAt: Date.now(),
  };
}

export function createInitialState(): GameState {
  const planet = createInitialPlanet('planet-1', 'Kepler Prime');
  return {
    activePlanetId: 'planet-1',
    planets: { 'planet-1': planet },
    ui: { activePanel: 'mining', loaded: false },
  };
}
```

- [ ] **Step 5: Run test to verify pass**

```bash
npm test -- src/tests/core/state.test.ts
```

Expected: PASS (4 tests)

- [ ] **Step 6: Commit**

```bash
git add src/core/constants.ts src/core/state.ts src/tests/core/state.test.ts
git commit -m "feat(core): add constants, initial state factory, and state tests"
```

---

### Task 5: Mining Department

**Files:**
- Create: `src/core/departments/mining.ts`
- Create: `src/tests/core/departments/mining.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/tests/core/departments/mining.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { clickMine, tickMining, buyMiner } from '@/core/departments/mining';
import { createInitialPlanet } from '@/core/state';
import { CLICK_MINE_AMOUNT, FIRST_MINER_COST, MINER_ORE_PER_TICK } from '@/core/constants';

describe('clickMine', () => {
  it('adds iron_ore on each click', () => {
    const p = createInitialPlanet('p1', 'Test');
    const after1 = clickMine(p);
    expect(after1.inventory.iron_ore).toBe(CLICK_MINE_AMOUNT);
    const after2 = clickMine(after1);
    expect(after2.inventory.iron_ore).toBe(2 * CLICK_MINE_AMOUNT);
  });
});

describe('tickMining', () => {
  it('does nothing with no workers', () => {
    const p = createInitialPlanet('p1', 'Test');
    expect(tickMining(p)).toEqual(p);
  });

  it('produces iron_ore each tick with 1 worker', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), mining: { workers: 1, maxWorkers: 1, tickCount: 0 } };
    const after = tickMining(p);
    expect(after.inventory.iron_ore).toBe(MINER_ORE_PER_TICK);
  });

  it('produces coal on every 3rd mining tick', () => {
    let p = { ...createInitialPlanet('p1', 'Test'), mining: { workers: 1, maxWorkers: 1, tickCount: 0 } };
    p = tickMining(p); // tick 1
    p = tickMining(p); // tick 2
    expect(p.inventory.coal ?? 0).toBe(0);
    p = tickMining(p); // tick 3
    expect(p.inventory.coal).toBe(1);
  });
});

describe('buyMiner', () => {
  it('returns null if insufficient credits', () => {
    const p = createInitialPlanet('p1', 'Test');
    expect(buyMiner(p)).toBeNull();
  });

  it('deducts credits and increments workers', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), credits: FIRST_MINER_COST };
    const after = buyMiner(p);
    expect(after).not.toBeNull();
    expect(after!.credits).toBe(0);
    expect(after!.mining.workers).toBe(1);
  });

  it('returns null if all worker slots are filled', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      credits: FIRST_MINER_COST,
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
    };
    expect(buyMiner(p)).toBeNull();
  });
});
```

- [ ] **Step 2: Run to verify fail**

```bash
npm test -- src/tests/core/departments/mining.test.ts
```

Expected: FAIL — module not found

- [ ] **Step 3: Implement src/core/departments/mining.ts**

```ts
import type { PlanetState, Inventory } from '@/types/game-state';
import {
  CLICK_MINE_AMOUNT,
  MINER_ORE_PER_TICK,
  MINER_COAL_EVERY_N_TICKS,
  FIRST_MINER_COST,
} from '@/core/constants';

function add(inv: Inventory, id: string, amount: number): Inventory {
  return { ...inv, [id]: (inv[id as keyof Inventory] ?? 0) + amount };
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
```

- [ ] **Step 4: Run tests to verify pass**

```bash
npm test -- src/tests/core/departments/mining.test.ts
```

Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add src/core/departments/mining.ts src/tests/core/departments/mining.test.ts
git commit -m "feat(core/mining): add clickMine, tickMining, buyMiner with full test coverage"
```

---

### Task 6: Smelting Department

**Files:**
- Create: `src/core/departments/smelting.ts`
- Create: `src/tests/core/departments/smelting.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/tests/core/departments/smelting.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { setSmeltingRecipe, tickSmelting } from '@/core/departments/smelting';
import { createInitialPlanet } from '@/core/state';
import { SMELTING_RECIPES } from '@/data/departments';

const RECIPE = SMELTING_RECIPES[0]; // smelt_iron_ingot: 2 iron_ore + 1 coal → 1 iron_ingot, 3 ticks

describe('setSmeltingRecipe', () => {
  it('sets the active recipe and resets progress', () => {
    const p = createInitialPlanet('p1', 'Test');
    const after = setSmeltingRecipe(p, RECIPE.id);
    expect(after.smelting.activeRecipeId).toBe(RECIPE.id);
    expect(after.smelting.progressTicks).toBe(0);
  });

  it('clears recipe when passed null', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), smelting: { activeRecipeId: RECIPE.id, progressTicks: 2 } };
    const after = setSmeltingRecipe(p, null);
    expect(after.smelting.activeRecipeId).toBeNull();
    expect(after.smelting.progressTicks).toBe(0);
  });
});

describe('tickSmelting', () => {
  it('is a no-op with no active recipe', () => {
    const p = createInitialPlanet('p1', 'Test');
    expect(tickSmelting(p)).toEqual(p);
  });

  it('is a no-op when inputs are insufficient', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), smelting: { activeRecipeId: RECIPE.id, progressTicks: 0 } };
    expect(tickSmelting(p).smelting.progressTicks).toBe(0);
  });

  it('consumes inputs at batch start and advances progress', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { iron_ore: 10, coal: 5 },
      smelting: { activeRecipeId: RECIPE.id, progressTicks: 0 },
    };
    const after = tickSmelting(p);
    expect(after.smelting.progressTicks).toBe(1);
    expect(after.inventory.iron_ore).toBe(8); // 2 consumed
    expect(after.inventory.coal).toBe(4);     // 1 consumed
  });

  it('outputs product and resets after durationTicks', () => {
    let p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { iron_ore: 10, coal: 5 },
      smelting: { activeRecipeId: RECIPE.id, progressTicks: 0 },
    };
    for (let i = 0; i < 3; i++) p = tickSmelting(p); // 3 ticks = durationTicks
    expect(p.inventory.iron_ingot).toBe(1);
    expect(p.smelting.progressTicks).toBe(0);
  });

  it('auto-starts next batch if inputs remain after completion', () => {
    let p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { iron_ore: 20, coal: 10 },
      smelting: { activeRecipeId: RECIPE.id, progressTicks: 0 },
    };
    for (let i = 0; i < 3; i++) p = tickSmelting(p); // complete batch 1
    const after = tickSmelting(p); // start batch 2
    expect(after.smelting.progressTicks).toBe(1);
    expect(after.inventory.iron_ore).toBe(16); // 20 - 2 - 2
  });
});
```

- [ ] **Step 2: Run to verify fail**

```bash
npm test -- src/tests/core/departments/smelting.test.ts
```

Expected: FAIL

- [ ] **Step 3: Implement src/core/departments/smelting.ts**

```ts
import type { PlanetState, Inventory } from '@/types/game-state';
import { SMELTING_RECIPES } from '@/data/departments';

function hasInputs(inv: Inventory, inputs: Partial<Record<string, number>>): boolean {
  return Object.entries(inputs).every(([id, qty]) => (inv[id as keyof Inventory] ?? 0) >= (qty ?? 0));
}

function applyInputs(inv: Inventory, inputs: Partial<Record<string, number>>, sign: 1 | -1): Inventory {
  const next = { ...inv };
  for (const [id, qty] of Object.entries(inputs)) {
    next[id as keyof Inventory] = (next[id as keyof Inventory] ?? 0) + (qty ?? 0) * sign;
  }
  return next;
}

export function setSmeltingRecipe(planet: PlanetState, recipeId: string | null): PlanetState {
  return { ...planet, smelting: { activeRecipeId: recipeId, progressTicks: 0 } };
}

export function tickSmelting(planet: PlanetState): PlanetState {
  const { activeRecipeId, progressTicks } = planet.smelting;
  if (!activeRecipeId) return planet;

  const recipe = SMELTING_RECIPES.find((r) => r.id === activeRecipeId);
  if (!recipe) return planet;

  // Start new batch
  if (progressTicks === 0) {
    if (!hasInputs(planet.inventory, recipe.inputs)) return planet;
    return {
      ...planet,
      inventory: applyInputs(planet.inventory, recipe.inputs, -1),
      smelting: { ...planet.smelting, progressTicks: 1 },
    };
  }

  const next = progressTicks + 1;

  // Batch complete — deliver output
  if (next > recipe.durationTicks) {
    return {
      ...planet,
      inventory: applyInputs(planet.inventory, recipe.outputs, 1),
      smelting: { ...planet.smelting, progressTicks: 0 },
    };
  }

  return { ...planet, smelting: { ...planet.smelting, progressTicks: next } };
}
```

- [ ] **Step 4: Run tests to verify pass**

```bash
npm test -- src/tests/core/departments/smelting.test.ts
```

Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add src/core/departments/smelting.ts src/tests/core/departments/smelting.test.ts
git commit -m "feat(core/smelting): add recipe progress engine with batch completion and auto-restart"
```

---

### Task 7: Fabrication Department + Credits

**Files:**
- Create: `src/core/departments/fabrication.ts`
- Create: `src/core/departments/credits.ts`
- Create: `src/tests/core/departments/fabrication.test.ts`
- Create: `src/tests/credits.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/tests/core/departments/fabrication.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { setFabricationRecipe, tickFabrication } from '@/core/departments/fabrication';
import { createInitialPlanet } from '@/core/state';
import { FABRICATION_RECIPES } from '@/data/departments';

const RECIPE = FABRICATION_RECIPES[0]; // iron_ingot ×1 → iron_gear, 5 ticks

describe('tickFabrication', () => {
  it('is a no-op with no recipe', () => {
    const p = createInitialPlanet('p1', 'Test');
    expect(tickFabrication(p)).toEqual(p);
  });

  it('produces iron_gear after 5 ticks', () => {
    let p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { iron_ingot: 3 },
      fabrication: { activeRecipeId: RECIPE.id, progressTicks: 0 },
    };
    for (let i = 0; i < 5; i++) p = tickFabrication(p);
    expect(p.inventory.iron_gear).toBe(1);
    expect(p.inventory.iron_ingot).toBe(2); // 3 - 1
  });
});
```

`src/tests/credits.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { sellResource } from '@/core/departments/credits';
import { createInitialPlanet } from '@/core/state';

describe('sellResource', () => {
  it('sells iron_ingot for 10 credits each', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), inventory: { iron_ingot: 5 } };
    const after = sellResource(p, 'iron_ingot', 5);
    expect(after.credits).toBe(50);
    expect(after.inventory.iron_ingot).toBe(0);
  });

  it('sells iron_gear for 50 credits each', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), inventory: { iron_gear: 2 } };
    expect(sellResource(p, 'iron_gear', 2).credits).toBe(100);
  });

  it('is a no-op if zero inventory', () => {
    const p = createInitialPlanet('p1', 'Test');
    expect(sellResource(p, 'iron_ingot', 1).credits).toBe(0);
  });

  it('clamps sell amount to available inventory', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), inventory: { iron_ingot: 3 } };
    const after = sellResource(p, 'iron_ingot', 999);
    expect(after.credits).toBe(30); // 3 × 10C
    expect(after.inventory.iron_ingot).toBe(0);
  });
});
```

- [ ] **Step 2: Run to verify fail**

```bash
npm test -- src/tests/core/departments/fabrication.test.ts src/tests/credits.test.ts
```

Expected: FAIL

- [ ] **Step 3: Implement fabrication.ts**

`src/core/departments/fabrication.ts`:
```ts
import type { PlanetState, Inventory } from '@/types/game-state';
import { FABRICATION_RECIPES } from '@/data/departments';

function hasInputs(inv: Inventory, inputs: Partial<Record<string, number>>): boolean {
  return Object.entries(inputs).every(([id, qty]) => (inv[id as keyof Inventory] ?? 0) >= (qty ?? 0));
}

function applyInputs(inv: Inventory, inputs: Partial<Record<string, number>>, sign: 1 | -1): Inventory {
  const next = { ...inv };
  for (const [id, qty] of Object.entries(inputs)) {
    next[id as keyof Inventory] = (next[id as keyof Inventory] ?? 0) + (qty ?? 0) * sign;
  }
  return next;
}

export function setFabricationRecipe(planet: PlanetState, recipeId: string | null): PlanetState {
  return { ...planet, fabrication: { activeRecipeId: recipeId, progressTicks: 0 } };
}

export function tickFabrication(planet: PlanetState): PlanetState {
  const { activeRecipeId, progressTicks } = planet.fabrication;
  if (!activeRecipeId) return planet;

  const recipe = FABRICATION_RECIPES.find((r) => r.id === activeRecipeId);
  if (!recipe) return planet;

  if (progressTicks === 0) {
    if (!hasInputs(planet.inventory, recipe.inputs)) return planet;
    return {
      ...planet,
      inventory: applyInputs(planet.inventory, recipe.inputs, -1),
      fabrication: { ...planet.fabrication, progressTicks: 1 },
    };
  }

  const next = progressTicks + 1;
  if (next > recipe.durationTicks) {
    return {
      ...planet,
      inventory: applyInputs(planet.inventory, recipe.outputs, 1),
      fabrication: { ...planet.fabrication, progressTicks: 0 },
    };
  }

  return { ...planet, fabrication: { ...planet.fabrication, progressTicks: next } };
}
```

- [ ] **Step 4: Implement credits.ts**

`src/core/departments/credits.ts`:
```ts
import Decimal from 'break_infinity.js';
import type { PlanetState } from '@/types/game-state';
import { RESOURCES } from '@/data/resources';

/**
 * Sell up to `amount` units of resourceId.
 * Uses Decimal arithmetic to future-proof for exponential scaling.
 */
export function sellResource(planet: PlanetState, resourceId: string, amount: number): PlanetState {
  const def = RESOURCES[resourceId as keyof typeof RESOURCES];
  if (!def || def.sellPrice === 0) return planet;

  const available = planet.inventory[resourceId as keyof typeof planet.inventory] ?? 0;
  if (available <= 0) return planet;

  const sellAmount = Math.min(amount, available);
  const earned = new Decimal(sellAmount).mul(def.sellPrice).toNumber();

  return {
    ...planet,
    credits: planet.credits + earned,
    inventory: { ...planet.inventory, [resourceId]: available - sellAmount },
  };
}
```

- [ ] **Step 5: Run tests to verify pass**

```bash
npm test -- src/tests/core/departments/fabrication.test.ts src/tests/credits.test.ts
```

Expected: PASS (6 tests)

- [ ] **Step 6: Commit**

```bash
git add src/core/departments/fabrication.ts src/core/departments/credits.ts src/tests/core/departments/fabrication.test.ts src/tests/credits.test.ts
git commit -m "feat(core): add fabrication engine and Decimal-backed sell logic"
```

---

### Task 8: Tick Engine + Offline Progress

**Files:**
- Create: `src/core/engine/tick.ts`
- Create: `src/tests/core/engine/tick.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/tests/core/engine/tick.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { tick, calculateOfflineProgress } from '@/core/engine/tick';
import { createInitialState } from '@/core/state';
import { SMELTING_RECIPES } from '@/data/departments';
import { OFFLINE_CAP_HOURS } from '@/core/constants';

describe('tick', () => {
  it('increments planet tickCount', () => {
    const state = createInitialState();
    const next = tick(state);
    expect(next.planets['planet-1'].tickCount).toBe(1);
  });

  it('runs mining: produces ore for worker', () => {
    let state = createInitialState();
    state = { ...state, planets: { 'planet-1': { ...state.planets['planet-1'], mining: { workers: 1, maxWorkers: 1, tickCount: 0 } } } };
    const next = tick(state);
    expect(next.planets['planet-1'].inventory.iron_ore).toBe(1);
  });

  it('runs smelting: advances progress', () => {
    let state = createInitialState();
    state = {
      ...state,
      planets: {
        'planet-1': {
          ...state.planets['planet-1'],
          inventory: { iron_ore: 10, coal: 5 },
          smelting: { activeRecipeId: SMELTING_RECIPES[0].id, progressTicks: 0 },
        },
      },
    };
    const next = tick(state);
    expect(next.planets['planet-1'].smelting.progressTicks).toBe(1);
  });
});

describe('calculateOfflineProgress', () => {
  it('applies correct number of ticks for elapsed time', () => {
    const state = createInitialState();
    const fiveSecondsAgo = Date.now() - 5000;
    const result = calculateOfflineProgress(state, fiveSecondsAgo);
    expect(result.planets['planet-1'].tickCount).toBe(5);
  });

  it('caps at OFFLINE_CAP_HOURS', () => {
    const state = createInitialState();
    const wayTooLongAgo = Date.now() - (OFFLINE_CAP_HOURS + 2) * 60 * 60 * 1000;
    const result = calculateOfflineProgress(state, wayTooLongAgo);
    expect(result.planets['planet-1'].tickCount).toBeLessThanOrEqual(OFFLINE_CAP_HOURS * 3600);
  });
});
```

- [ ] **Step 2: Run to verify fail**

```bash
npm test -- src/tests/core/engine/tick.test.ts
```

Expected: FAIL

- [ ] **Step 3: Implement src/core/engine/tick.ts**

```ts
import type { GameState, PlanetState } from '@/types/game-state';
import { TICK_MS, OFFLINE_CAP_HOURS } from '@/core/constants';
import { tickMining } from '@/core/departments/mining';
import { tickSmelting } from '@/core/departments/smelting';
import { tickFabrication } from '@/core/departments/fabrication';

function tickPlanet(planet: PlanetState): PlanetState {
  let p = planet;
  p = tickMining(p);
  p = tickSmelting(p);
  p = tickFabrication(p);
  return { ...p, tickCount: p.tickCount + 1 };
}

/** Apply one game tick to the active planet. */
export function tick(state: GameState): GameState {
  const planet = state.planets[state.activePlanetId];
  if (!planet) return state;
  return {
    ...state,
    planets: { ...state.planets, [state.activePlanetId]: tickPlanet(planet) },
  };
}

/** Simulate ticks for time elapsed since lastSavedAt, capped at OFFLINE_CAP_HOURS. */
export function calculateOfflineProgress(state: GameState, lastSavedAt: number): GameState {
  const capMs = OFFLINE_CAP_HOURS * 60 * 60 * 1000;
  const elapsed = Math.min(Date.now() - lastSavedAt, capMs);
  const ticks = Math.floor(elapsed / TICK_MS);

  let current = state;
  for (let i = 0; i < ticks; i++) current = tick(current);
  return current;
}
```

- [ ] **Step 4: Run tests to verify pass**

```bash
npm test -- src/tests/core/engine/tick.test.ts
```

Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add src/core/engine/tick.ts src/tests/core/engine/tick.test.ts
git commit -m "feat(core/engine): add tick engine, offline progress calculation with 8-hour cap"
```

---

### Task 9: Save / Load

**Files:**
- Create: `src/core/save/save.ts`
- Create: `src/tests/core/save/save.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/tests/core/save/save.test.ts`:
```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { serialize, deserialize } from '@/core/save/save';
import { createInitialState } from '@/core/state';

describe('serialize/deserialize', () => {
  it('round-trips game state through JSON', () => {
    const state = createInitialState();
    const restored = deserialize(serialize(state));
    // Compare without ui.loaded (which may differ)
    expect(restored?.activePlanetId).toBe(state.activePlanetId);
    expect(restored?.planets['planet-1'].credits).toBe(0);
  });

  it('returns null for garbage input', () => {
    expect(deserialize('not json')).toBeNull();
    expect(deserialize(null)).toBeNull();
    expect(deserialize('')).toBeNull();
  });

  it('returns null if activePlanetId missing', () => {
    expect(deserialize('{"planets":{}}')).toBeNull();
  });
});
```

- [ ] **Step 2: Run to verify fail**

```bash
npm test -- src/tests/core/save/save.test.ts
```

Expected: FAIL

- [ ] **Step 3: Implement src/core/save/save.ts**

```ts
import type { GameState } from '@/types/game-state';

const SAVE_KEY = 'star-foundry-v1';

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(raw: string | null | undefined): GameState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed.activePlanetId || !parsed.planets) return null;
    return parsed as GameState;
  } catch {
    return null;
  }
}

export function saveToLocalStorage(state: GameState): void {
  try { localStorage.setItem(SAVE_KEY, serialize(state)); } catch { /* ignore quota/security errors */ }
}

export function loadFromLocalStorage(): GameState | null {
  try { return deserialize(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}
```

- [ ] **Step 4: Run tests to verify pass**

```bash
npm test -- src/tests/core/save/save.test.ts
```

Expected: PASS (3 tests)

- [ ] **Step 5: Run full test suite**

```bash
npm test
```

Expected: PASS — all ~22 tests across state, mining, smelting, fabrication, credits, tick, save.

- [ ] **Step 6: Commit**

```bash
git add src/core/save/ src/tests/core/save/
git commit -m "feat(core/save): add JSON serialization, localStorage save/load"
```

---

## Chunk 3: UI Shell + Zustand Store

### Task 10: Zustand Store + Game Loop

**Files:**
- Create: `src/store/game-store.ts`
- Create: `src/store/use-game-loop.ts`

- [ ] **Step 1: Create src/store/game-store.ts**

```ts
import { create } from 'zustand';
import type { GameState, ActivePanel } from '@/types/game-state';
import { createInitialState } from '@/core/state';
import { tick, calculateOfflineProgress } from '@/core/engine/tick';
import { clickMine, buyMiner, tickMining } from '@/core/departments/mining';
import { setSmeltingRecipe } from '@/core/departments/smelting';
import { setFabricationRecipe } from '@/core/departments/fabrication';
import { sellResource } from '@/core/departments/credits';
import { saveToLocalStorage, loadFromLocalStorage } from '@/core/save/save';

type GameStore = GameState & {
  tickOnce(): void;
  load(): void;
  save(): void;
  setActivePanel(panel: ActivePanel): void;
  clickMine(): void;
  buyMiner(): void;
  setSmeltingRecipe(recipeId: string | null): void;
  setFabricationRecipe(recipeId: string | null): void;
  sellResource(resourceId: string, amount: number): void;
};

function withPlanet(state: GameStore, fn: (planet: ReturnType<typeof createInitialState>['planets'][string]) => typeof planet): Partial<GameStore> {
  const planet = state.planets[state.activePlanetId];
  const updated = fn(planet);
  return { planets: { ...state.planets, [state.activePlanetId]: updated } };
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...createInitialState(),

  tickOnce() {
    set((s) => tick(s as GameState) as GameStore);
  },

  load() {
    const saved = loadFromLocalStorage();
    if (saved) {
      const planet = saved.planets[saved.activePlanetId];
      const withOffline = calculateOfflineProgress(saved, planet?.lastSavedAt ?? Date.now());
      set({ ...(withOffline as GameStore), ui: { ...withOffline.ui, loaded: true } });
    } else {
      set((s) => ({ ...s, ui: { ...s.ui, loaded: true } }));
    }
  },

  save() {
    const s = get();
    const planet = s.planets[s.activePlanetId];
    const toSave: GameState = {
      ...s,
      planets: { ...s.planets, [s.activePlanetId]: { ...planet, lastSavedAt: Date.now() } },
    };
    saveToLocalStorage(toSave);
  },

  setActivePanel(panel: ActivePanel) {
    set((s) => ({ ...s, ui: { ...s.ui, activePanel: panel } }));
  },

  clickMine() {
    set((s) => ({ ...s, ...withPlanet(s, (p) => clickMine(p)) }));
  },

  buyMiner() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const updated = buyMiner(planet);
      if (!updated) return s;
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  setSmeltingRecipe(recipeId: string | null) {
    set((s) => ({ ...s, ...withPlanet(s, (p) => setSmeltingRecipe(p, recipeId)) }));
  },

  setFabricationRecipe(recipeId: string | null) {
    set((s) => ({ ...s, ...withPlanet(s, (p) => setFabricationRecipe(p, recipeId)) }));
  },

  sellResource(resourceId: string, amount: number) {
    set((s) => ({ ...s, ...withPlanet(s, (p) => sellResource(p, resourceId, amount)) }));
  },
}));
```

- [ ] **Step 2: Create src/store/use-game-loop.ts**

```ts
import { useEffect, useRef } from 'react';
import { useGameStore } from './game-store';
import { TICK_MS, AUTO_SAVE_MS } from '@/core/constants';

/** Starts the game loop: load → tick every 1s → auto-save every 30s */
export function useGameLoop() {
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const saveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return; // React Strict Mode guard
    initRef.current = true;

    useGameStore.getState().load();

    tickRef.current = setInterval(() => useGameStore.getState().tickOnce(), TICK_MS);
    saveRef.current = setInterval(() => useGameStore.getState().save(), AUTO_SAVE_MS);

    return () => {
      initRef.current = false;
      useGameStore.getState().save();
      if (tickRef.current) clearInterval(tickRef.current);
      if (saveRef.current) clearInterval(saveRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
```

- [ ] **Step 3: Commit**

```bash
git add src/store/
git commit -m "feat(store): add Zustand game store and 1s tick game loop hook"
```

---

### Task 11: UI Shared Components

**Files:**
- Create: `src/ui/shared/Panel.tsx`
- Create: `src/ui/shared/Button.tsx`
- Create: `src/ui/shared/ProgressBar.tsx`
- Create: `src/ui/shared/BigNumberDisplay.tsx`

- [ ] **Step 1: Create shared UI components**

`src/ui/shared/Panel.tsx`:
```tsx
import React from 'react';

export function Panel({ title, children, className = '' }: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-slate-800 border border-slate-700 rounded-lg p-4 ${className}`}>
      {title && <h2 className="text-xl font-semibold text-slate-200 mb-4">{title}</h2>}
      {children}
    </div>
  );
}
```

`src/ui/shared/Button.tsx`:
```tsx
import React from 'react';

const VARIANTS = {
  primary: 'bg-blue-600 hover:bg-blue-500 text-white disabled:bg-slate-700 disabled:text-slate-500',
  secondary: 'bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600 hover:border-slate-500',
  accent: 'bg-orange-600 hover:bg-orange-500 text-white disabled:bg-slate-700 disabled:text-slate-500',
} as const;

export function Button({ onClick, disabled, variant = 'primary', children, className = '' }: {
  onClick: () => void;
  disabled?: boolean;
  variant?: keyof typeof VARIANTS;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
```

`src/ui/shared/ProgressBar.tsx`:
```tsx
import React from 'react';

export function ProgressBar({ value, color = 'bg-blue-500', label }: {
  value: number; // 0..1
  color?: string;
  label?: string;
}) {
  return (
    <div className="w-full">
      {label && <div className="text-xs text-slate-400 mb-1">{label}</div>}
      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-300`}
          style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }}
        />
      </div>
    </div>
  );
}
```

`src/ui/shared/BigNumberDisplay.tsx`:
```tsx
import React from 'react';
import Decimal from 'break_infinity.js';

/** Display a number using break_infinity.js formatting.
 *  Values < 1000 shown as integer. Larger values as "1.23e5" format. */
export function BigNumberDisplay({ value, className = '' }: {
  value: number | Decimal;
  className?: string;
}) {
  const d = value instanceof Decimal ? value : new Decimal(value);
  const formatted = d.lt(1000) ? d.toFixed(0) : d.toExponential(2);
  return (
    <span className={`font-mono font-bold text-emerald-400 ${className}`}>
      {formatted}
    </span>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/shared/
git commit -m "feat(ui/shared): add Panel, Button, ProgressBar, BigNumberDisplay components"
```

---

### Task 12: UI Layout — App, Sidebar, Layout

**Files:**
- Create: `src/ui/layout/Sidebar.tsx`
- Create: `src/ui/layout/Layout.tsx`
- Create: `src/ui/layout/App.tsx`

- [ ] **Step 1: Create Sidebar.tsx**

`src/ui/layout/Sidebar.tsx`:
```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import type { ActivePanel } from '@/types/game-state';

const NAV = [
  { id: 'mining' as ActivePanel, label: 'Mining', icon: '⛏', activeClass: 'text-blue-400 bg-blue-950 border-blue-500' },
  { id: 'smelting' as ActivePanel, label: 'Smelting', icon: '🔥', activeClass: 'text-orange-400 bg-orange-950 border-orange-500' },
  { id: 'fabrication' as ActivePanel, label: 'Fabrication', icon: '⚙', activeClass: 'text-slate-200 bg-slate-700 border-slate-500' },
];

export function Sidebar() {
  const activePanel = useGameStore((s) => s.ui.activePanel);
  const setActivePanel = useGameStore((s) => s.setActivePanel);

  return (
    <aside className="w-52 flex-shrink-0 bg-slate-800 border-r border-slate-700 flex flex-col">
      <div className="px-4 py-5 border-b border-slate-700">
        <div className="text-lg font-bold text-slate-100 tracking-tight">⭐ Star Foundry</div>
        <div className="text-xs text-slate-500 font-mono mt-0.5">Kepler Prime</div>
      </div>
      <nav className="flex-1 px-2 py-3 space-y-1">
        {NAV.map((item) => {
          const isActive = activePanel === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePanel(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium border transition-colors duration-150 ${
                isActive ? item.activeClass : 'text-slate-400 border-transparent hover:bg-slate-700 hover:text-slate-200'
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="px-4 py-3 border-t border-slate-700">
        <div className="text-xs text-slate-600 font-mono">v0.1.0-alpha</div>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Create Layout.tsx**

`src/ui/layout/Layout.tsx`:
```tsx
import React from 'react';
import { Sidebar } from './Sidebar';
import { useGameStore } from '@/store/game-store';
import { BigNumberDisplay } from '@/ui/shared/BigNumberDisplay';
import { MiningPanel } from '@/ui/panels/MiningPanel';
import { SmeltingPanel } from '@/ui/panels/SmeltingPanel';
import { FabricationPanel } from '@/ui/panels/FabricationPanel';

export function Layout() {
  const activePanel = useGameStore((s) => s.ui.activePanel);
  const credits = useGameStore((s) => s.planets[s.activePlanetId]?.credits ?? 0);

  return (
    <div className="flex h-screen bg-[#0B0F19] text-slate-300">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-12 bg-slate-800 border-b border-slate-700 flex items-center px-6 flex-shrink-0">
          <span className="text-sm text-slate-400">Credits:</span>
          <BigNumberDisplay value={credits} className="ml-2 text-base" />
          <span className="ml-1 text-sm text-slate-500">C</span>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          {activePanel === 'mining' && <MiningPanel />}
          {activePanel === 'smelting' && <SmeltingPanel />}
          {activePanel === 'fabrication' && <FabricationPanel />}
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create App.tsx**

`src/ui/layout/App.tsx`:
```tsx
import React, { useEffect } from 'react';
import { Layout } from './Layout';
import { useGameLoop } from '@/store/use-game-loop';
import { useGameStore } from '@/store/game-store';

function LoadingScreen() {
  return (
    <div className="flex items-center justify-center h-screen bg-[#0B0F19]">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-slate-700 border-t-blue-500 rounded-full animate-spin mx-auto mb-3" />
        <div className="text-sm text-slate-500 font-mono tracking-widest">INITIALIZING COLONY...</div>
      </div>
    </div>
  );
}

export function App() {
  useEffect(() => { document.documentElement.classList.add('dark'); }, []);
  useGameLoop();
  const loaded = useGameStore((s) => s.ui.loaded);
  if (!loaded) return <LoadingScreen />;
  return <Layout />;
}
```

- [ ] **Step 4: Commit**

```bash
git add src/ui/layout/
git commit -m "feat(ui/layout): add App, Layout, Sidebar with Melvor-style department navigation"
```

---

## Chunk 4: Department Panels

### Task 13: Mining Panel

**Files:**
- Create: `src/ui/panels/MiningPanel.tsx`

- [ ] **Step 1: Implement MiningPanel.tsx**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { BigNumberDisplay } from '@/ui/shared/BigNumberDisplay';
import { RESOURCES } from '@/data/resources';
import { FIRST_MINER_COST } from '@/core/constants';

const MINING_RESOURCES = ['iron_ore', 'coal'] as const;

export function MiningPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const clickMine = useGameStore((s) => s.clickMine);
  const buyMiner = useGameStore((s) => s.buyMiner);
  const sell = useGameStore((s) => s.sellResource);

  const { mining, inventory, credits } = planet;
  const canBuyMiner = credits >= FIRST_MINER_COST && mining.workers < mining.maxWorkers;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Mining Operations</h1>
      <p className="text-sm text-slate-400">Extract raw materials from Kepler Prime's crust.</p>

      <Panel title="Manual Extraction">
        <div className="flex items-center gap-4">
          <Button onClick={clickMine} variant="primary" className="text-base px-8 py-3">
            ⛏ Mine
          </Button>
          <span className="text-xs text-slate-500">+{1} Iron Ore per click</span>
        </div>
      </Panel>

      <Panel title="Workforce">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-slate-300">
              Miners:{' '}
              <span className="font-mono font-bold text-blue-400">
                {mining.workers}/{mining.maxWorkers}
              </span>
            </div>
            {mining.workers > 0 && (
              <div className="text-xs text-slate-500 mt-0.5">
                +{mining.workers} iron ore/sec · coal every 3s
              </div>
            )}
          </div>
          {mining.workers < mining.maxWorkers ? (
            <Button onClick={buyMiner} disabled={!canBuyMiner} variant="secondary">
              Hire Miner ({FIRST_MINER_COST}C)
            </Button>
          ) : (
            <span className="text-xs text-slate-500">Full capacity</span>
          )}
        </div>
      </Panel>

      <Panel title="Stockpile">
        <div className="space-y-1">
          {MINING_RESOURCES.map((id) => {
            const def = RESOURCES[id];
            const qty = inventory[id] ?? 0;
            return (
              <div key={id} className="flex items-center justify-between py-2 border-b border-slate-700 last:border-0">
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-medium ${def.color}`}>{def.name}</span>
                  <BigNumberDisplay value={qty} />
                </div>
                {qty > 0 && def.sellPrice > 0 && (
                  <div className="flex gap-2">
                    <Button onClick={() => sell(id, 1)} variant="secondary" className="text-xs py-1 px-2">
                      Sell 1 ({def.sellPrice}C)
                    </Button>
                    <Button onClick={() => sell(id, qty)} variant="secondary" className="text-xs py-1 px-2">
                      Sell All
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
```

- [ ] **Step 2: Run dev server and verify Mining panel**

```bash
npm run dev
```

Open `http://localhost:3001`. Verify:
- Mining panel loads with deep space background
- "Mine" button adds Iron Ore to Stockpile on click
- "Hire Miner" disabled at 0C
- Mine until 50C (sell ore), then Hire Miner → "+1 iron ore/sec" visible

- [ ] **Step 3: Commit**

```bash
git add src/ui/panels/MiningPanel.tsx
git commit -m "feat(ui/panels): add MiningPanel with click-mine, miner hire, inventory, sell"
```

---

### Task 14: Smelting Panel

**Files:**
- Create: `src/ui/panels/SmeltingPanel.tsx`

- [ ] **Step 1: Implement SmeltingPanel.tsx**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { ProgressBar } from '@/ui/shared/ProgressBar';
import { BigNumberDisplay } from '@/ui/shared/BigNumberDisplay';
import { SMELTING_RECIPES } from '@/data/departments';
import { RESOURCES } from '@/data/resources';

export function SmeltingPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const setRecipe = useGameStore((s) => s.setSmeltingRecipe);
  const sell = useGameStore((s) => s.sellResource);

  const { smelting, inventory } = planet;
  const activeRecipe = SMELTING_RECIPES.find((r) => r.id === smelting.activeRecipeId);
  const progress = activeRecipe && smelting.progressTicks > 0
    ? smelting.progressTicks / activeRecipe.durationTicks : 0;

  function canStart(recipe: typeof SMELTING_RECIPES[0]) {
    return Object.entries(recipe.inputs).every(([id, qty]) => (inventory[id as keyof typeof inventory] ?? 0) >= (qty ?? 0));
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Smelting Operations</h1>
      <p className="text-sm text-slate-400">Refine raw ore into usable ingots.</p>

      <Panel title="Recipes">
        {SMELTING_RECIPES.map((recipe) => {
          const isActive = smelting.activeRecipeId === recipe.id;
          return (
            <div
              key={recipe.id}
              className={`p-3 rounded border mb-2 last:mb-0 ${isActive ? 'border-orange-500 bg-orange-950/20' : 'border-slate-600 hover:border-slate-500'}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-slate-200">{recipe.name}</span>
                <Button onClick={() => setRecipe(isActive ? null : recipe.id)} variant={isActive ? 'accent' : 'secondary'} className="text-xs py-1">
                  {isActive ? 'Stop' : 'Start'}
                </Button>
              </div>
              <div className="text-xs text-slate-500 space-x-2">
                <span>In: {Object.entries(recipe.inputs).map(([id, q]) => `${q}× ${RESOURCES[id as keyof typeof RESOURCES]?.name}`).join(', ')}</span>
                <span>→</span>
                <span>Out: {Object.entries(recipe.outputs).map(([id, q]) => `${q}× ${RESOURCES[id as keyof typeof RESOURCES]?.name}`).join(', ')}</span>
                <span>· {recipe.durationTicks}s</span>
              </div>
              {!canStart(recipe) && !isActive && (
                <div className="text-xs text-red-400 mt-1">Insufficient inputs</div>
              )}
            </div>
          );
        })}
      </Panel>

      {activeRecipe && (
        <Panel title="Active Production">
          <div className="space-y-3">
            <div className="text-sm text-slate-300">
              Smelting: <span className="font-medium text-orange-400">{activeRecipe.name}</span>
            </div>
            <ProgressBar
              value={progress}
              color="bg-orange-500"
              label={smelting.progressTicks > 0 ? `${smelting.progressTicks} / ${activeRecipe.durationTicks}s` : 'Waiting for inputs...'}
            />
          </div>
        </Panel>
      )}

      <Panel title="Output">
        {(['iron_ingot'] as const).map((id) => {
          const def = RESOURCES[id];
          const qty = inventory[id] ?? 0;
          return (
            <div key={id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={`text-sm font-medium ${def.color}`}>{def.name}</span>
                <BigNumberDisplay value={qty} />
              </div>
              {qty > 0 && (
                <div className="flex gap-2">
                  <Button onClick={() => sell(id, 1)} variant="secondary" className="text-xs py-1 px-2">Sell 1 ({def.sellPrice}C)</Button>
                  <Button onClick={() => sell(id, qty)} variant="secondary" className="text-xs py-1 px-2">Sell All</Button>
                </div>
              )}
            </div>
          );
        })}
      </Panel>
    </div>
  );
}
```

- [ ] **Step 2: Verify smelting flow in browser**

Mine 20+ iron ore + 10+ coal → Smelting tab → Start "Iron Ingot" → progress bar advances → receives Iron Ingot after 3s.

- [ ] **Step 3: Commit**

```bash
git add src/ui/panels/SmeltingPanel.tsx
git commit -m "feat(ui/panels): add SmeltingPanel with recipe selector and progress bar"
```

---

### Task 15: Fabrication Panel + Full Loop Verification

**Files:**
- Create: `src/ui/panels/FabricationPanel.tsx`

- [ ] **Step 1: Implement FabricationPanel.tsx**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { ProgressBar } from '@/ui/shared/ProgressBar';
import { BigNumberDisplay } from '@/ui/shared/BigNumberDisplay';
import { FABRICATION_RECIPES } from '@/data/departments';
import { RESOURCES } from '@/data/resources';

export function FabricationPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const setRecipe = useGameStore((s) => s.setFabricationRecipe);
  const sell = useGameStore((s) => s.sellResource);

  const { fabrication, inventory } = planet;
  const activeRecipe = FABRICATION_RECIPES.find((r) => r.id === fabrication.activeRecipeId);
  const progress = activeRecipe && fabrication.progressTicks > 0
    ? fabrication.progressTicks / activeRecipe.durationTicks : 0;

  function canStart(recipe: typeof FABRICATION_RECIPES[0]) {
    return Object.entries(recipe.inputs).every(([id, qty]) => (inventory[id as keyof typeof inventory] ?? 0) >= (qty ?? 0));
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Fabrication</h1>
      <p className="text-sm text-slate-400">Manufacture industrial components from refined materials.</p>

      <Panel title="Recipes">
        {FABRICATION_RECIPES.map((recipe) => {
          const isActive = fabrication.activeRecipeId === recipe.id;
          return (
            <div
              key={recipe.id}
              className={`p-3 rounded border mb-2 last:mb-0 ${isActive ? 'border-slate-400 bg-slate-700/30' : 'border-slate-600 hover:border-slate-500'}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-slate-200">{recipe.name}</span>
                <Button onClick={() => setRecipe(isActive ? null : recipe.id)} variant="secondary" className="text-xs py-1">
                  {isActive ? 'Stop' : 'Start'}
                </Button>
              </div>
              <div className="text-xs text-slate-500 space-x-2">
                <span>In: {Object.entries(recipe.inputs).map(([id, q]) => `${q}× ${RESOURCES[id as keyof typeof RESOURCES]?.name}`).join(', ')}</span>
                <span>→</span>
                <span>Out: {Object.entries(recipe.outputs).map(([id, q]) => `${q}× ${RESOURCES[id as keyof typeof RESOURCES]?.name}`).join(', ')}</span>
                <span>· {recipe.durationTicks}s</span>
              </div>
              {!canStart(recipe) && !isActive && (
                <div className="text-xs text-red-400 mt-1">Insufficient inputs</div>
              )}
            </div>
          );
        })}
      </Panel>

      {activeRecipe && (
        <Panel title="Active Production">
          <div className="space-y-3">
            <div className="text-sm text-slate-300">
              Fabricating: <span className="font-medium text-slate-200">{activeRecipe.name}</span>
            </div>
            <ProgressBar
              value={progress}
              color="bg-slate-400"
              label={fabrication.progressTicks > 0 ? `${fabrication.progressTicks} / ${activeRecipe.durationTicks}s` : 'Waiting for inputs...'}
            />
          </div>
        </Panel>
      )}

      <Panel title="Output">
        {(['iron_gear'] as const).map((id) => {
          const def = RESOURCES[id];
          const qty = inventory[id] ?? 0;
          return (
            <div key={id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={`text-sm font-medium ${def.color}`}>{def.name}</span>
                <BigNumberDisplay value={qty} />
              </div>
              {qty > 0 && (
                <div className="flex gap-2">
                  <Button onClick={() => sell(id, 1)} variant="secondary" className="text-xs py-1 px-2">Sell 1 ({def.sellPrice}C)</Button>
                  <Button onClick={() => sell(id, qty)} variant="secondary" className="text-xs py-1 px-2">Sell All</Button>
                </div>
              )}
            </div>
          );
        })}
      </Panel>
    </div>
  );
}
```

- [ ] **Step 2: Full Alpha loop verification**

```bash
npm run dev
```

Play through the complete loop:
1. Mining → click Mine 20+ times → Iron Ore in stockpile
2. Sell 50+ ore → credits ≥ 50C → Hire Miner → passive ore production starts
3. Coal appears every 3s passively
4. Smelting → Start Iron Ingot → watch progress bar tick 3s → Iron Ingot in output
5. Sell Iron Ingot → +10C each
6. Fabrication → Start Iron Gear → 5s progress → Iron Gear in output
7. Sell Iron Gear → +50C each
8. Refresh browser → offline progress applies (test with small wait)

Expected: All steps work. Credits accumulate. Page reload restores state.

- [ ] **Step 3: Run full test suite**

```bash
npm test
```

Expected: PASS — all ~22 tests.

- [ ] **Step 4: Production build passes**

```bash
npm run build
```

Expected: No TypeScript errors. `dist/` produced.

- [ ] **Step 5: Final commit**

```bash
git add src/ui/panels/FabricationPanel.tsx
git commit -m "feat: Alpha v0.1.0 complete — Mining→Smelting→Fabrication loop with credits and save/load"
```

---

## Test Commands Reference

```bash
npm test                    # All unit tests (Vitest)
npm run dev                 # Dev server at localhost:3001
npm run build               # TypeScript check + Vite build
npm run test:watch          # Tests in watch mode (TDD)
```

---

## What's NOT in Alpha (do not add)

- `break_infinity.js` advanced features — it's included but basic `.toFixed()` / `.toExponential()` only
- Multiple planets or planet selector
- Research department / tech tree
- Colony, Power, Logistics, Defense, Exploration
- Multiple worker slots
- Auto-sell toggle
- Offline progress summary modal
- Prestige system (any layer)
- Challenge modes
- Sound effects

---

## Known Edge Cases

1. **Coal accumulation**: Player must stockpile coal (passively every 3s with a miner, or by clicking) before smelting starts. UI shows "Insufficient inputs" — correctly handled.
2. **Sell All at 0**: `sellResource` clamps to available quantity, no-op on empty inventory.
3. **Offline on fresh install**: `loadFromLocalStorage()` returns null → fresh state → no offline calc. Correct.
4. **React Strict Mode double-invoke**: `useGameLoop` guards with `initRef` to prevent duplicate intervals. Same proven pattern from idle-arpg.
5. **break_infinity.js Decimal in store**: State stores `credits` as `number` (JSON-serializable). Decimal only used in computation (credits.ts) and display (BigNumberDisplay). No Decimal instances in saved state.
