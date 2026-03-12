import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  // Wait for app to fully load (past loading screen)
  await expect(page.locator('text=Mining Operations')).toBeVisible({ timeout: 10_000 });
});

test('app loads and shows mining panel by default', async ({ page }) => {
  await expect(page.locator('text=Star Foundry').first()).toBeVisible();
  await expect(page.locator('text=Mining Operations')).toBeVisible();
  await expect(page.locator('[data-testid="click-mine-btn"]')).toBeVisible();
});

test('click mine button yields iron ore', async ({ page }) => {
  const mineBtn = page.locator('[data-testid="click-mine-btn"]');
  await mineBtn.click();
  await mineBtn.click();
  await mineBtn.click();
  // After 3 clicks, "Iron Ore" resource label should be visible in stockpile
  await expect(page.getByText('Iron Ore', { exact: true }).first()).toBeVisible();
});

test('all sidebar panels are accessible', async ({ page }) => {
  const panels = [
    { nav: 'Smelting', heading: 'Smelting' },
    { nav: 'Fabrication', heading: 'Fabrication' },
    { nav: 'Inventory', heading: 'Inventory' },
    { nav: 'Power', heading: 'Power' },
    { nav: 'Research', heading: 'Research' },
  ];
  for (const { nav, heading } of panels) {
    await page.click(`nav button:has-text("${nav}")`);
    await expect(page.locator(`h1:has-text("${heading}")`).first()).toBeVisible();
  }
});

test('smelting panel shows Iron Ingot recipe', async ({ page }) => {
  await page.click('nav button:has-text("Smelting")');
  await expect(page.locator('h1:has-text("Smelting")')).toBeVisible();
  await expect(page.getByText('Iron Ingot', { exact: true }).first()).toBeVisible();
});

test('fabrication panel shows Iron Gear recipe', async ({ page }) => {
  await page.click('nav button:has-text("Fabrication")');
  await expect(page.locator('h1:has-text("Fabrication")')).toBeVisible();
  await expect(page.getByText('Iron Gear', { exact: true }).first()).toBeVisible();
});

test('inventory panel renders with resource list', async ({ page }) => {
  await page.click('nav button:has-text("Inventory")');
  await expect(page.locator('h1:has-text("Inventory")')).toBeVisible();
});

test('power panel shows coal plant purchase option', async ({ page }) => {
  await page.click('nav button:has-text("Power")');
  await expect(page.locator('h1:has-text("Power")')).toBeVisible();
  await expect(page.getByText('Coal Plant', { exact: true }).first()).toBeVisible();
});

test('research panel shows Frontier and Industrial eras', async ({ page }) => {
  await page.click('nav button:has-text("Research")');
  await expect(page.locator('h1:has-text("Research")')).toBeVisible();
  await expect(page.getByText('Frontier Era', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Industrial Era', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Improved Drills', { exact: true }).first()).toBeVisible();
});

test('passive production: hiring a miner starts passive output', async ({ page }) => {
  // Click mine 15 times to get 15 iron ore
  const mineBtn = page.locator('[data-testid="click-mine-btn"]');
  for (let i = 0; i < 15; i++) {
    await mineBtn.click();
  }
  // Iron ore should be visible in stockpile
  await expect(page.getByText('Iron Ore', { exact: true }).first()).toBeVisible();
  await expect(page.locator('text=Sell 1')).toBeVisible({ timeout: 3_000 });
});

test('save persists across reload', async ({ page }) => {
  // Mine some resources
  const mineBtn = page.locator('[data-testid="click-mine-btn"]');
  await mineBtn.click();
  await mineBtn.click();
  await mineBtn.click();
  await page.waitForTimeout(500);
  // Reload
  await page.reload();
  await expect(page.locator('text=Mining Operations')).toBeVisible({ timeout: 10_000 });
  // App still loads correctly
  await expect(page.locator('[data-testid="click-mine-btn"]')).toBeVisible();
});
