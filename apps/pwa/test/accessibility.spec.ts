import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function expectNoSeriousAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations.filter((item) => item.impact === 'serious' || item.impact === 'critical')).toEqual([])
}

async function expectNoHorizontalOverflow(page: Page) {
  const sizes = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }))
  expect(sizes.content).toBeLessThanOrEqual(sizes.viewport)
}

test('access screen is keyboard reachable, bilingual, installable, and accessible', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Stay connected to work running on your Windows devices' })).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await expectNoSeriousAccessibilityViolations(page)

  await page.keyboard.press('Tab')
  await expect(page.locator(':focus')).not.toHaveJSProperty('tagName', 'BODY')

  await page.getByRole('button', { name: 'Install app' }).click()
  await expect(page.getByText(/On Android or desktop/)).toBeVisible()
  await page.getByRole('button', { name: 'ID' }).click()
  await expect(page.getByRole('heading', { name: 'Pantau pekerjaan di perangkat Windows Anda' })).toBeVisible()
})

test('dashboard preview preserves reduced motion and accessible status history', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open development preview' }).click()

  await expect(page.getByRole('heading', { name: 'Your project at a glance' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Approval history' })).toBeVisible()
  await expect(page.getByText('No approval attempts in this session.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pause ambient motion' })).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await expectNoSeriousAccessibilityViolations(page)

  const animationDuration = await page.locator('.signal-blob').first().evaluate((element) => getComputedStyle(element).animationDuration)
  expect(animationDuration === '0s' || Number.parseFloat(animationDuration) <= 0.01).toBeTruthy()
})
