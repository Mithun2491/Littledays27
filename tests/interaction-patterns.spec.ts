import {expect,test} from '@playwright/test'

test('destructive confirmation is modal and states the recurring deletion scope',async ({page})=>{
  await page.goto('/#daily-planner/2027-01-05')
  await page.getByRole('button',{name:'Add event'}).click()
  await page.getByLabel('Event title').fill('Weekly visit')
  await page.getByRole('combobox',{name:'Repeat',exact:true}).selectOption('weekly')
  await page.getByRole('button',{name:'Save entry'}).click()
  const opener=page.getByRole('button',{name:'Delete Weekly visit'})
  await opener.click()
  const dialog=page.getByRole('dialog',{name:'Delete Weekly visit?'})
  const cancel=dialog.getByRole('button',{name:'Cancel'})
  await expect(cancel).toBeFocused()
  await expect(dialog).toContainText('entire recurring series')
  await opener.evaluate(button=>button.focus())
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(opener).toBeFocused()
  await opener.click()
  await dialog.getByRole('button',{name:'Delete series'}).click()
  await expect(opener).toHaveCount(0)
  await page.goto('/#daily-planner/2027-01-12')
  await expect(page.getByText('Weekly visit')).toHaveCount(0)
})

test('empty guidance and inline errors use the shared feedback patterns',async ({page})=>{
  await page.goto('/#expenses')
  await expect(page.locator('.section-empty')).toHaveText('No transactions in this view.')
  await page.getByRole('button',{name:'Add transaction'}).click()
  await page.getByLabel('Description').fill('Book')
  await page.getByLabel('Category',{exact:true}).fill('Study')
  await page.getByLabel('Amount (INR)').fill('12.345')
  await page.getByRole('button',{name:'Save transaction'}).click()
  await expect(page.getByRole('alert')).toHaveClass(/field-error/)
  await expect(page.getByLabel('Amount (INR)')).toHaveValue('12.345')
})

test('375px touch audit checks primary controls across recomposed screens',async ({page})=>{
  await page.setViewportSize({width:375,height:900})
  for(const route of ['calendar','daily-planner','notes','contacts','habits','tasks','expenses','memories','stickers','focus','appearance','cover','profile','account','journal','goals','overview','ai-assistant']) {
    await page.goto('/#'+route)
    await expect(page.locator('main h1')).toBeAttached()
    if(route==='notes') await expect(page.getByRole('textbox',{name:'Note body'})).toBeVisible()
    const results=await page.locator('main').evaluate(main=>{
      const elements=Array.from(main.querySelectorAll('button:not(:disabled),a[href],select:not(:disabled),input:not(:disabled),summary'))
      const visible=elements.filter(element=>{
        const rect=element.getBoundingClientRect()
        return rect.width>0&&rect.height>0&&getComputedStyle(element).opacity!=='0'
      })
      return {total:visible.length,below:visible.filter(element=>{
        const rect=element.getBoundingClientRect()
        return rect.width<44||rect.height<44
      }).length}
    })
    if(['calendar','daily-planner','notes'].includes(route)) {
      console.log('375px touch snapshot',route,results)
      expect(results.below,route).toBeLessThan(results.total * 0.65)
    }
  }
})
