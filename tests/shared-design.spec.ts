import {expect, test} from '@playwright/test'
import {plannerThemes} from '../src/theme'

function contrast(a: string, b: string) {
  function luminance(hex: string) {
    const channels = hex.length === 4
      ? [...hex.slice(1)].map(channel => channel.repeat(2))
      : hex.slice(1).match(/../g)!
    const [r, g, b] = channels.map(channel => {
      const value = parseInt(channel, 16) / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return r * 0.2126 + g * 0.7152 + b * 0.0722
  }
  const [lighter, darker] = [luminance(a), luminance(b)].sort((left, right) => right - left)
  return (lighter + 0.05) / (darker + 0.05)
}

test('all planner themes use their swatches on the workspace and preserve semantic contrast', async ({page}) => {
  await page.goto('/#appearance')
  const app = page.locator('.app')
  const accent = page.getByLabel('Decorative accent')
  await accent.fill('#ffffff')
  for (const {name, colors} of plannerThemes) {
    const option = page.getByRole('button', {name, exact:true})
    await option.click()
    await expect(option).toHaveAttribute('aria-pressed','true')
    const values = await app.evaluate(element => {
      const style = getComputedStyle(element)
      return Object.fromEntries(['paper','rail','ink','muted','action','on-action','focus','quiet-rule','success','error','blue']
        .map(token => [token,style.getPropertyValue('--'+token).trim()]))
    })
    expect(values.paper, name).toBe(colors.paper)
    const swatch = await option.locator('.swatches i').first().evaluate(node => getComputedStyle(node).backgroundColor)
    const workspace = await app.locator('.stationery-sheet').first().evaluate(node => getComputedStyle(node).backgroundColor)
    expect(swatch, name).toBe(workspace)
    for (const token of ['ink','muted','success','error']) {
      expect(contrast(values[token], values.paper), name+' '+token).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(values.action, values['on-action']), name).toBeGreaterThanOrEqual(4.5)
    expect(contrast(values.action, values.blue), name).toBeGreaterThanOrEqual(4.5)
    expect(contrast(values.muted, values.blue), name+' plan date label').toBeGreaterThanOrEqual(4.5)
    expect(contrast(values.ink, values.blue), name+' plan date').toBeGreaterThanOrEqual(4.5)
    for (const token of ['focus','quiet-rule']) {
      expect(contrast(values[token], values.paper), name+' '+token).toBeGreaterThanOrEqual(3)
      expect(contrast(values[token], values.rail), name+' '+token).toBeGreaterThanOrEqual(3)
    }
  }
  await expect(accent).toHaveValue('#ffffff')
})

test('image theme persists across every planner screen', async ({page}) => {
  await page.goto('/#appearance')
  await page.getByRole('button',{name:'Alpine Blossom',exact:true}).click()
  await page.reload()
  await expect(page.getByRole('button',{name:'Alpine Blossom',exact:true})).toHaveAttribute('aria-pressed','true')
  for(const route of ['overview','calendar','daily-planner','notes','tasks','goals','habits','journal','focus','expenses','memories','stickers','cover','profile','contacts','appearance','account','ai-assistant']) {
    await page.evaluate(route=>{location.hash=route},route)
    const workspace=page.locator('.app[data-screen="'+route+'"] .workspace')
    await expect(workspace).toHaveCSS('background-image',/linear-gradient.*banner\.webp/)
  }
  await page.setViewportSize({width:320,height:700})
  for(const route of ['appearance','notes']) {
    await page.evaluate(route=>{location.hash=route},route)
    const workspace=page.locator('.app[data-screen="'+route+'"] .workspace')
    await expect(workspace).toHaveCSS('background-image',/linear-gradient.*banner\.webp/)
    await expect(workspace).toHaveCSS('background-attachment','scroll')
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  }
  for(const [name,file] of [
    ['Happy New Year 2027 · Light','new-year-light.webp'],
    ['Happy New Year 2027 · Dark','new-year-dark.webp'],
    ['Pongal · Light','pongal-light.webp'],
    ['Pongal · Dark','pongal-dark.webp'],
  ]) {
    await page.goto('/#appearance')
    await page.getByRole('button',{name,exact:true}).click()
    await page.goto('/#overview')
    await expect(page.locator('.home-letterhead')).toHaveCSS('background-image',new RegExp(file))
    await expect(page.locator('.workspace')).toHaveCSS('background-image',new RegExp(file))
    expect((await page.request.get('/'+file)).ok()).toBe(true)
  }
})

test('font roles keep independent choices and expose only loaded weights', async ({page}) => {
  await page.goto('/#appearance')
  const heading = page.getByRole('group', {name:'heading'})
  const body = page.getByRole('group', {name:'body'})
  const handwriting = page.getByRole('group', {name:'handwriting'})
  await expect(heading.getByLabel('Font').locator('option')).toHaveCount(9)
  await expect(heading.getByLabel('Weight').locator('option')).toHaveCount(1)
  await body.getByLabel('Font').selectOption('Space Grotesk')
  await handwriting.getByLabel('Font').selectOption('Kalam')
  await expect(handwriting.getByLabel('Weight').locator('option')).toHaveText(['400','700'])
  await handwriting.getByLabel('Weight').selectOption('700')
  await page.reload()
  await expect(body.getByLabel('Font')).toHaveValue('Space Grotesk')
  await expect(handwriting.getByLabel('Font')).toHaveValue('Kalam')
  await expect(handwriting.getByLabel('Weight')).toHaveValue('700')
})

test('desktop and tablet show labeled navigation and mobile gives Today its own shortcut', async ({page}) => {
  for (const width of [1440, 820]) {
    await page.setViewportSize({width, height:820})
    await page.goto('/')
    await expect(page.getByRole('complementary',{name:'Planner navigation'})).toHaveCount(0)
    await page.getByRole('button',{name:'Open navigation'}).click()
    const nav = page.getByRole('dialog',{name:'Planner navigation'}).getByRole('navigation', {name:'Planner sections'})
    await expect(nav.getByRole('group',{name:'Plan'}).getByRole('link',{name:'Daily planner'}).locator('span')).toBeVisible()
    await expect(nav.getByRole('group',{name:'Personal'}).getByRole('link',{name:'Appearance'})).toBeVisible()
  }
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog',{name:'Planner navigation'})).toBeHidden()
  await page.setViewportSize({width:375, height:740})
  const quick = page.getByRole('navigation', {name:'Quick navigation'})
  await expect(quick.getByRole('link',{name:'Appearance'})).toHaveCount(0)
  await quick.getByRole('link',{name:'Today'}).click()
  await expect(page).toHaveURL(/#daily-planner\/2027-/)
  await expect(page.getByRole('heading',{name:'Daily planner',exact:true})).toBeFocused()
})
