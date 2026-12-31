import {expect, test} from '@playwright/test'

test.use({viewport: {width: 375, height: 740}, isMobile: true, hasTouch: true})

test('mobile drawer contains keyboard focus and restores its opening control', async ({page}) => {
  await page.goto('/#daily-planner/2027-01-01')
  const trigger = page.getByRole('button', {name: 'Open navigation'})
  await trigger.focus()
  await page.keyboard.press('Enter')

  const drawer = page.getByRole('dialog', {name: 'Planner navigation'})
  const close = drawer.getByRole('button', {name: 'Close menu'})
  await expect(close).toBeFocused()
  await trigger.evaluate((button) => button.focus())
  await expect(close).toBeFocused()
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')

  await page.keyboard.press('Shift+Tab')
  const first = drawer.getByRole('link', {name: 'Little Days home'})
  const last = drawer.getByRole('link', {name: 'Account', exact: true})
  await expect(first).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(last).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(first).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(drawer).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')
})

test('the More drawer restores focus on dismissal and hands focus to a new route', async ({page}) => {
  await page.goto('/#tasks')
  const more = page.getByRole('button', {name: 'More', exact: true})
  const drawer = page.getByRole('dialog', {name: 'Planner navigation'})
  await more.tap()
  await drawer.getByRole('button', {name: 'Close menu'}).tap()
  await expect(more).toBeFocused()

  await more.tap()
  await page.touchscreen.tap(360, 100)
  await expect(drawer).toHaveCount(0)
  await expect(more).toBeFocused()

  await more.tap()
  await drawer.getByRole('link', {name: 'Contacts', exact: true}).tap()
  await expect(drawer).toHaveCount(0)
  await expect(page.getByRole('heading', {name: 'Contacts', exact: true})).toBeFocused()
})
