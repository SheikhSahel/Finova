import { expect, test } from '@playwright/test'

test.describe('visual regression', () => {
  test('dashboard overview', async ({ page }) => {
    await page.goto('/')
    await page.waitForSelector('main')
    await expect(page).toHaveScreenshot('dashboard.png', { fullPage: true })
  })

  test('transactions page', async ({ page }) => {
    await page.goto('/transactions')
    await page.waitForSelector('main')
    await expect(page).toHaveScreenshot('transactions.png', { fullPage: true })
  })

  test('insights page', async ({ page }) => {
    await page.goto('/insights')
    await page.waitForSelector('main')
    await expect(page).toHaveScreenshot('insights.png', { fullPage: true })
  })

  test('budgets page', async ({ page }) => {
    await page.goto('/budgets')
    await page.waitForSelector('main')
    await expect(page).toHaveScreenshot('budgets.png', { fullPage: true })
  })

  test('settings page', async ({ page }) => {
    await page.goto('/settings')
    await page.waitForSelector('main')
    await expect(page).toHaveScreenshot('settings.png', { fullPage: true })
  })
})
