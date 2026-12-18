import { test, expect } from '@playwright/test'
import { injectSession } from './helpers.js'

test.describe('Orb navigation layouts', () => {
  test('settings saves both layouts and the orb keeps category navigation in one frame', async ({ page }) => {
    await injectSession(page)
    await page.goto('/settings')
    await expect(page.getByRole('heading', { name: /^settings$/i })).toBeVisible()
    await page.getByTestId('settings-tab-navigation').click()
    await expect(page.getByRole('radiogroup', { name: /choose navigation layout/i })).toBeVisible()

    await page.locator('#navigation-smart-dock').check()
    await page.getByRole('button', { name: /save navigation preference/i }).click()
    await expect(page.locator('.sa-orb-layout-dock')).toHaveCount(0)

    await page.getByRole('button', { name: /open navigation menu/i }).click()
    await expect(page.getByRole('dialog', { name: /main navigation menu/i })).toHaveClass(/sa-orb-layout-dock/)
    await page.getByRole('button', { name: /invoicing & quotes/i }).click()
    await expect(page.getByRole('link', { name: /invoices/i }).first()).toBeVisible()
    await page.getByRole('button', { name: /back to all navigation categories/i }).click()
    await expect(page.getByRole('button', { name: /overview/i })).toBeVisible()

    await page.getByRole('button', { name: /close navigation menu/i }).click()
    await page.goto('/settings')
    await page.getByTestId('settings-tab-navigation').click()
    await page.locator('#navigation-command-hub').check()
    await page.getByRole('button', { name: /save navigation preference/i }).click()
    await page.getByRole('button', { name: /open navigation menu/i }).click()
    await expect(page.getByRole('dialog', { name: /main navigation menu/i })).toHaveClass(/sa-orb-layout-hub/)
    await expect(page.getByRole('button', { name: /invoicing & quotes/i })).toBeVisible()
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sa_nav_prefs') || '{}').navigationStyle)).toBe('command-hub')
  })
})
