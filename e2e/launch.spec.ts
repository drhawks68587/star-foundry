import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('text=Star Foundry').first()).toBeVisible({ timeout: 10_000 });
});

test('logistics panel shows storage stats and upgrade buttons', async ({ page }) => {
  await page.click('nav button:has-text("Logistics")');
  await expect(page.locator('h1:has-text("Logistics")').first()).toBeVisible();
  await expect(page.getByText('Storage Capacity', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Conveyor Speed', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Warehouse', { exact: true }).first()).toBeVisible();
});

test('defense panel shows defense rating and upgrade buttons', async ({ page }) => {
  await page.click('nav button:has-text("Defense")');
  await expect(page.locator('h1:has-text("Defense")').first()).toBeVisible();
  await expect(page.getByText('Defense Rating', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Turret Systems', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Wall Fortifications', { exact: true }).first()).toBeVisible();
});

test('exploration panel shows expedition launch button', async ({ page }) => {
  await page.click('nav button:has-text("Exploration")');
  await expect(page.locator('h1:has-text("Exploration")').first()).toBeVisible();
  await expect(page.getByText('Expeditions', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Discovery Log', { exact: true }).first()).toBeVisible();
});

test('prestige panel shows sector conquest section', async ({ page }) => {
  await page.click('nav button:has-text("Prestige")');
  await expect(page.getByText('Sector Conquest', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Sector Points', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Sector Mining Boost', { exact: true }).first()).toBeVisible();
});

test('all launch panels accessible from sidebar', async ({ page }) => {
  const panels = ['Logistics', 'Defense', 'Exploration'];
  for (const panel of panels) {
    await page.click(`nav button:has-text("${panel}")`);
    await expect(page.locator(`h1:has-text("${panel}")`).first()).toBeVisible();
  }
});
