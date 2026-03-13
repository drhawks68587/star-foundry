import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('text=Mining Operations')).toBeVisible({ timeout: 10_000 });
});

async function openDevTools(page: import('@playwright/test').Page) {
  const devBtn = page.locator('nav button:has-text("Dev Tools")');
  await devBtn.scrollIntoViewIfNeeded();
  await devBtn.click();
  await expect(page.locator('text=Dev Testing Panel').first()).toBeVisible();
}

// ── Sell mechanic ──────────────────────────────────────────────────

test('sell all clears iron ore stockpile', async ({ page }) => {
  const mineBtn = page.locator('[data-testid="click-mine-btn"]');
  await mineBtn.click();
  await mineBtn.click();
  await mineBtn.click();
  await expect(page.locator('button:has-text("Sell All")').first()).toBeVisible();
  await page.locator('button:has-text("Sell All")').first().click();
  await expect(page.locator('button:has-text("Sell All")')).not.toBeVisible({ timeout: 2_000 });
});

test('sell 1 button sells individual unit and leaves remainder', async ({ page }) => {
  const mineBtn = page.locator('[data-testid="click-mine-btn"]');
  // Mine 3 ore
  await mineBtn.click();
  await mineBtn.click();
  await mineBtn.click();
  const sellOne = page.locator('button:has-text("Sell 1")').first();
  await expect(sellOne).toBeVisible();
  await sellOne.click();
  // Sell button still visible (2 ore remain)
  await expect(page.locator('button:has-text("Sell All")')).toBeVisible({ timeout: 1_000 });
});

// ── Hire miner / click-to-automation ──────────────────────────────

test('hire miner button is disabled with zero credits', async ({ page }) => {
  const hireBtn = page.locator('button:has-text("Hire Miner (50C)")');
  await expect(hireBtn).toBeVisible();
  await expect(hireBtn).toBeDisabled();
});

test('hiring a miner with sufficient credits shows passive production rate', async ({ page }) => {
  await openDevTools(page);
  await page.click('button:has-text("+100 C")');
  await page.click('nav button:has-text("Mining")');
  await expect(page.locator('text=Mining Operations')).toBeVisible();
  const hireBtn = page.locator('button:has-text("Hire Miner (50C)")');
  await expect(hireBtn).toBeEnabled();
  await hireBtn.click();
  // Passive rate text appears once a miner is working
  await expect(page.getByText(/iron ore\/sec/).first()).toBeVisible({ timeout: 2_000 });
});

test('after hiring miner, miner count increments', async ({ page }) => {
  await openDevTools(page);
  await page.click('button:has-text("+100 C")');
  await page.click('nav button:has-text("Mining")');
  await expect(page.locator('text=Mining Operations')).toBeVisible();
  await page.locator('button:has-text("Hire Miner (50C)")').click();
  // Miner count changes from 0/N to 1/N
  await expect(page.locator('text=Miners:').first()).toBeVisible();
  await expect(page.getByText(/Miners:\s*1\//).first()).toBeVisible({ timeout: 2_000 });
});

// ── Smelting production chain ──────────────────────────────────────

test('smelting shows insufficient inputs warning with no resources', async ({ page }) => {
  await page.click('nav button:has-text("Smelting")');
  await expect(page.locator('h1:has-text("Smelting Operations")')).toBeVisible();
  await expect(page.getByText('Insufficient inputs', { exact: true }).first()).toBeVisible();
});

test('smelting Iron Ingot starts with iron ore and coal present', async ({ page }) => {
  await openDevTools(page);
  // Iron Ore: index 0 in resource list → +10 button at nth(0)
  // Coal: index 1 → +10 button at nth(2)
  await page.getByRole('button', { name: '+10', exact: true }).nth(0).click();
  await page.getByRole('button', { name: '+10', exact: true }).nth(2).click();

  await page.click('nav button:has-text("Smelting")');
  const startBtn = page.locator('button:has-text("Start")').first();
  await expect(startBtn).toBeEnabled();
  await startBtn.click();
  await expect(page.locator('text=Active Production').first()).toBeVisible();
  await expect(page.getByText(/Smelting:/).first()).toBeVisible();
});

test('smelting Start becomes Stop while active', async ({ page }) => {
  await openDevTools(page);
  await page.getByRole('button', { name: '+10', exact: true }).nth(0).click();
  await page.getByRole('button', { name: '+10', exact: true }).nth(2).click();
  await page.click('nav button:has-text("Smelting")');
  await page.locator('button:has-text("Start")').first().click();
  await expect(page.locator('button:has-text("Stop")').first()).toBeVisible();
});

test('smelting Stop button halts active production', async ({ page }) => {
  await openDevTools(page);
  await page.getByRole('button', { name: '+10', exact: true }).nth(0).click();
  await page.getByRole('button', { name: '+10', exact: true }).nth(2).click();
  await page.click('nav button:has-text("Smelting")');
  await page.locator('button:has-text("Start")').first().click();
  await expect(page.locator('text=Active Production').first()).toBeVisible();
  await page.locator('button:has-text("Stop")').first().click();
  await expect(page.locator('text=Active Production')).not.toBeVisible({ timeout: 2_000 });
});

// ── Fabrication production chain ───────────────────────────────────

test('fabrication shows insufficient inputs without iron ingot', async ({ page }) => {
  await page.click('nav button:has-text("Fabrication")');
  await expect(page.locator('h1:has-text("Fabrication")')).toBeVisible();
  await expect(page.getByText('Insufficient inputs', { exact: true }).first()).toBeVisible();
});

test('fabrication Iron Gear starts when iron ingot is available', async ({ page }) => {
  await openDevTools(page);
  // Iron Ingot: index 2 in resource list → +10 button at nth(4)
  await page.getByRole('button', { name: '+10', exact: true }).nth(4).click();

  await page.click('nav button:has-text("Fabrication")');
  const startBtn = page.locator('button:has-text("Start")').first();
  await expect(startBtn).toBeEnabled();
  await startBtn.click();
  await expect(page.locator('text=Active Production').first()).toBeVisible();
  await expect(page.getByText(/Fabricating:/).first()).toBeVisible();
});

// ── Save and persistence ───────────────────────────────────────────

test('iron ore count persists in stockpile after page reload', async ({ page }) => {
  const mineBtn = page.locator('[data-testid="click-mine-btn"]');
  for (let i = 0; i < 5; i++) await mineBtn.click();
  await expect(page.getByText('Iron Ore', { exact: true }).first()).toBeVisible();
  await page.waitForTimeout(200);
  // Reload triggers the cleanup handler which saves state
  await page.reload();
  await expect(page.locator('text=Mining Operations')).toBeVisible({ timeout: 10_000 });
  // Ore should still be present (sell buttons confirm non-zero count)
  await expect(page.locator('button:has-text("Sell 1")').first()).toBeVisible({ timeout: 3_000 });
});

// ── DevPanel ───────────────────────────────────────────────────────

test('DevPanel credits grant is reflected immediately', async ({ page }) => {
  await openDevTools(page);
  await expect(page.locator('text=Credits (0').first()).toBeVisible();
  await page.click('button:has-text("+100 C")');
  await expect(page.locator('text=Credits (100').first()).toBeVisible({ timeout: 2_000 });
});

test('DevPanel tick speed can be changed to 5x', async ({ page }) => {
  await openDevTools(page);
  await page.click('button:has-text("5x")');
  await expect(page.locator('text=Tick Speed (5x)').first()).toBeVisible();
});

test('DevPanel Unlock All Tech does not crash the app', async ({ page }) => {
  await openDevTools(page);
  await page.click('button:has-text("Unlock All Tech")');
  // No crash — can still navigate
  await page.click('nav button:has-text("Research")');
  await expect(page.locator('nav button:has-text("Research")')).toBeVisible();
});
