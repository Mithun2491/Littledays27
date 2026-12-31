import {expect,test} from '@playwright/test'
import {monthDays} from '../src/calendar'

test('2027 starts on a Friday and contains 365 dates',()=>{
  expect(monthDays(0).slice(0,5)).toEqual([null,null,null,null,1])
  expect(monthDays(1).at(-1)).toBe(28)
  expect(Array.from({length:12},(_,month)=>monthDays(month).filter(day=>day!==null).length).reduce((a,b)=>a+b)).toBe(365)
})

test('checklist edits and appearance survive reload',async ({page})=>{
  await page.goto('/')
  await page.getByRole('button',{name:'Quick capture'}).click()
  await page.getByRole('textbox',{name:'Task name'}).fill('Pick a notebook')
  await page.getByRole('button',{name:'Add',exact:true}).click()
  await page.getByRole('checkbox',{name:'Pick a notebook'}).check()
  await page.getByRole('button',{name:'Open navigation'}).click()
  await page.getByRole('dialog',{name:'Planner navigation'}).getByRole('link',{name:'Appearance'}).first().click()
  await page.getByRole('button',{name:'Olive Garden'}).click()
  await page.getByLabel('Font',{exact:true}).first().selectOption('Fraunces')
  await page.reload()
  await expect(page.getByRole('button',{name:'Olive Garden'})).toHaveAttribute('aria-pressed','true')
  await expect(page.getByLabel('Font',{exact:true}).first()).toHaveValue('Fraunces')
  await page.getByRole('button',{name:'Overview'}).click()
  await expect(page.getByRole('checkbox',{name:'Pick a notebook'})).toBeChecked()
})

test('calendar month and day selection work across the year',async ({page})=>{
  await page.goto('/#calendar')
  await expect(page.getByRole('button',{name:'Previous month'})).toBeDisabled()
  await page.getByRole('button',{name:'Next month'}).click()
  await page.getByRole('button',{name:/^February 28, 2027/}).click()
  await expect(page).toHaveURL(/#calendar\/2027-02-28$/)
  await page.getByRole('link',{name:'Open day'}).click()
  await expect(page.getByRole('heading',{name:'Sunday, February 28, 2027'})).toBeVisible()
})

test('focus can start, pause, and reset',async ({page})=>{
  await page.clock.install()
  await page.goto('/#focus')
  await page.getByRole('button',{name:'Start focus'}).click()
  await expect(page.getByRole('button',{name:'Pause'})).toBeVisible()
  await page.clock.runFor(1000)
  await expect(page.getByText('24:59')).toBeVisible()
  await page.getByRole('button',{name:'Pause'}).click()
  await expect(page.getByRole('button',{name:'Resume'})).toBeVisible()
  await page.getByRole('button',{name:'Reset timer'}).click()
  await expect(page.getByText('25:00')).toBeVisible()
})

for (const width of [320,360,390,768,1024,1440]) {
  test('planner fits '+width+'px',async ({page})=>{
    await page.setViewportSize({width,height:900})
    await page.goto('/')
    for (const [route,name] of [['overview',/^Good (morning|afternoon|evening)/],['appearance','Appearance']] as const) {
      await page.goto('/#'+route)
      await expect(page.getByRole('heading',{name,level:1})).toBeVisible()
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
    if (width<=760) {
      await page.getByRole('button',{name:'More'}).click()
      await page.getByRole('link',{name:'Contacts'}).click()
      await expect(page.getByRole('heading',{name:'Contacts',exact:true})).toBeVisible()
      await expect(page.getByRole('button',{name:'Add contact'})).toBeVisible()
    }
  })
}
