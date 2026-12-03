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
  await page.getByRole('link', { name: 'Control', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Approval history' })).toBeVisible()
  await expect(page.getByText('No approval attempts in this session.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pause ambient motion' })).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await expectNoSeriousAccessibilityViolations(page)

  const animationDuration = await page.locator('.signal-blob').first().evaluate((element) => getComputedStyle(element).animationDuration)
  expect(animationDuration === '0s' || Number.parseFloat(animationDuration) <= 0.01).toBeTruthy()
})

test('CMMC navigation keeps emergency stop reachable on every view', async ({ page }) => {
  test.setTimeout(150_000) // four full-page axe scans
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open development preview' }).click()

  const views = [
    ['Manage', 'Your project at a glance'],
    ['Merge', 'Everything reported, in one place'],
    ['Connect', 'Your connections'],
    ['Control', 'You stay in control'],
  ] as const
  for (const [link, heading] of views) {
    await page.getByRole('link', { name: link, exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    await expect(page.getByRole('link', { name: link, exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('button', { name: /Emergency stop/ })).toBeInViewport()
    await expectNoHorizontalOverflow(page)
    await expectNoSeriousAccessibilityViolations(page)
  }

  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Your connections' })).toBeVisible()
})

test('memory is encrypted, survives reload, refuses secrets, and can be corrected and deleted', async ({ page }) => {
  test.setTimeout(120_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const openMemory = async () => {
    await page.goto('/#merge')
    await page.getByRole('button', { name: 'Open development preview' }).click()
  }
  await openMemory()
  await page.getByLabel('New memory passphrase').fill('correct horse battery')
  await page.getByLabel('Repeat the passphrase').fill('correct horse battery')
  await page.getByRole('button', { name: 'Create memory' }).click()

  await page.getByLabel('Something to remember').fill('password: hunter2hunter2')
  await page.getByLabel('Why keep it').fill('Test')
  await page.getByRole('button', { name: 'Remember', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('looks like a credential')

  await page.getByLabel('Something to remember').fill('Run the linter before committing')
  await page.getByRole('button', { name: 'Remember', exact: true }).click()
  await expect(page.getByText('Run the linter before committing')).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await expectNoSeriousAccessibilityViolations(page)

  const stored = await page.evaluate(() => new Promise<string>((resolve, reject) => {
    const open = indexedDB.open('mindedge-memory')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const request = open.result.transaction('vaults').objectStore('vaults').getAll()
      request.onsuccess = () => resolve(JSON.stringify(request.result))
    }
  }))
  expect(stored).toContain('ciphertext')
  expect(stored).not.toContain('linter')

  await page.reload()
  await openMemory()
  await expect(page.getByText('Run the linter before committing')).toHaveCount(0)
  await page.getByLabel('Memory passphrase').fill('wrong horse battery')
  await page.getByRole('button', { name: 'Unlock memory' }).click()
  await expect(page.getByRole('alert')).toContainText('passphrase is wrong')
  await page.getByLabel('Memory passphrase').fill('correct horse battery')
  await page.getByRole('button', { name: 'Unlock memory' }).click()

  await page.getByRole('button', { name: 'Correct', exact: true }).click()
  await page.getByLabel('Corrected memory').fill('Run tests before committing')
  await page.getByRole('button', { name: 'Save correction' }).click()
  await expect(page.getByText(/Corrections: 1/)).toBeVisible()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.getByRole('button', { name: 'Delete permanently' }).click()
  await expect(page.getByText('Nothing is stored yet.')).toBeVisible()
})
