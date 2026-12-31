import { test, expect } from '@playwright/test'
import { injectSession } from './helpers.js'

test.describe('Single-entry orb navigation', () => {
  test('one tap opens the category panel and category tools stay inside that panel', async ({ page }) => {
    await injectSession(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/dashboard')

    const trigger = page.getByTestId('orb-single-trigger')
    await expect(trigger).toBeVisible()
    await trigger.click()
    const panel = page.getByTestId('orb-navigation-panel')
    await expect(panel).toBeVisible()
    await expect(page.getByRole('button', { name: /^money$/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /^work$/i })).toBeVisible()

    // The retired left/right shortcut rails must not be rendered beside the orb.
    await expect(page.locator('.sa-orb-shortcut-rail, .sa-orb-left-shortcuts, .sa-orb-right-shortcuts')).toHaveCount(0)
    await expect(page.locator('[data-testid="orb-single-trigger"]')).toHaveCount(1)

    await page.getByRole('button', { name: /^money$/i }).click()
    await expect(page.getByRole('link', { name: /^invoices$/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /create invoice/i })).toBeVisible()
    await page.getByRole('button', { name: /back to all navigation categories/i }).click()
    await expect(page.getByRole('button', { name: /^money$/i })).toBeVisible()
  })

  test('Smart Navigation Dock keeps categories and selected tools inside the same panel', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('sa_nav_prefs', JSON.stringify({ layout: 'bottom', navigationStyle: 'smart-dock' }))
    })
    await injectSession(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/dashboard')

    await page.getByTestId('orb-single-trigger').click()
    const panel = page.getByTestId('orb-navigation-panel')
    await expect(panel).toHaveClass(/sa-orb-layout-dock/)
    await page.getByRole('button', { name: /^work$/i }).click()
    await expect(page.getByRole('link', { name: /job cards/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /^work$/i })).toBeVisible()
  })
})
