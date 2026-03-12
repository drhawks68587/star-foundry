import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('text=Star Foundry').first()).toBeVisible({ timeout: 10_000 });
});

test('assembly panel is accessible in sidebar', async ({ page }) => {
  await page.click('nav button:has-text("Assembly")');
  await expect(page.locator('h1:has-text("Assembly")').first()).toBeVisible();
  await expect(page.getByText('Automation Unit', { exact: true }).first()).toBeVisible();
});

test('colony panel shows population', async ({ page }) => {
  await page.click('nav button:has-text("Colony")');
  await expect(page.locator('h1:has-text("Colony")').first()).toBeVisible();
  await expect(page.getByText('Population', { exact: false }).first()).toBeVisible();
});

test('planets panel shows colonization options', async ({ page }) => {
  await page.click('nav button:has-text("Planets")');
  await expect(page.locator('text=Planets').first()).toBeVisible();
  await expect(page.getByText('Kepler Prime', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Mineral-Rich World', { exact: true }).first()).toBeVisible();
});

test('research panel shows Electric era', async ({ page }) => {
  await page.click('nav button:has-text("Research")');
  await expect(page.getByText('Electric Era', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Copper Seams', { exact: true }).first()).toBeVisible();
});

test('prestige panel is accessible', async ({ page }) => {
  await page.click('nav button:has-text("Prestige")');
  await expect(page.getByText('Solar System Expansion', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Swift Mining', { exact: true }).first()).toBeVisible();
});

test('settings panel shows game modes', async ({ page }) => {
  await page.click('nav button:has-text("Settings")');
  await expect(page.getByText('Standard', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Peaceful', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Sandbox', { exact: true }).first()).toBeVisible();
});

test('all Alpha panels still accessible in Beta', async ({ page }) => {
  const panels = ['Mining', 'Smelting', 'Fabrication', 'Inventory', 'Power', 'Research', 'Assembly', 'Colony'];
  for (const panel of panels) {
    await page.click(`nav button:has-text("${panel}")`);
    await expect(page.locator(`text=${panel}`).first()).toBeVisible();
  }
});
