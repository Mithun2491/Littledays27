import {expect,test} from '@playwright/test'

const armed=(page:import('@playwright/test').Page)=>page.evaluate(()=>(window as unknown as{__ldSoundArmed?:boolean}).__ldSoundArmed??false)

test('sounds default off, panel renders, and no audio starts on load',async({page})=>{
  await page.goto('/')
  expect(await armed(page)).toBe(false)
  await page.getByRole('button',{name:'Open navigation'}).click()
  await page.getByRole('dialog',{name:'Planner navigation'}).getByRole('link',{name:'Appearance'}).first().click()
  await expect(page.getByRole('heading',{name:'Sounds',exact:true})).toBeVisible()
  await expect(page.getByRole('checkbox',{name:'Typing sounds'})).not.toBeChecked()
  await expect(page.getByRole('checkbox',{name:'Ambience sounds'})).not.toBeChecked()
  await expect(page.getByRole('checkbox',{name:'Interaction sounds'})).not.toBeChecked()
  await expect(page.getByRole('checkbox',{name:'Mute all sounds'})).not.toBeChecked()
  await expect(page.getByLabel('Typing sound',{exact:true})).toHaveValue('Mechanical')
  await expect(page.getByLabel('Ambience sound',{exact:true})).toHaveValue('Rain')
  await expect(page.getByLabel('Interaction sound',{exact:true})).toHaveValue('Click')
  await expect(page.getByLabel('Typing volume',{exact:true})).toBeVisible()
  await expect(page.getByRole('button',{name:'Preview typing'})).toBeVisible()
  expect(await armed(page)).toBe(false)
  await page.getByRole('button',{name:'Preview typing'}).click()
  expect(await armed(page)).toBe(true)
  await page.reload()
  expect(await armed(page)).toBe(false)
  await expect(page.getByRole('heading',{name:'Sounds',exact:true})).toBeVisible()
  await expect(page.getByRole('checkbox',{name:'Typing sounds'})).not.toBeChecked()
  await expect(page.getByRole('checkbox',{name:'Ambience sounds'})).not.toBeChecked()
  const stored=await page.evaluate(()=>localStorage.getItem('little-days-sounds-v1'))
  expect(stored===null||!JSON.parse(stored).state.typing.enabled).toBe(true)
  expect(stored===null||!JSON.parse(stored).state.ambience.enabled).toBe(true)
  expect(stored===null||!JSON.parse(stored).state.interaction.enabled).toBe(true)
})

test('enabled audio remains silent until a trusted action and mute survives reload',async ({page})=>{
  await page.addInitScript(()=>{
    const key='little-days-sounds-v1'
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:0,state:{
      masterMuted:false,
      typing:{enabled:true,sound:'Pencil',volume:0.25},
      ambience:{enabled:true,sound:'Rain',volume:0.4},
      interaction:{enabled:true,sound:'Click',volume:0.35},
    }}))
  })
  await page.goto('/#journal/2027-01-05')
  await expect(page.getByRole('button',{name:'Write entry'})).toBeVisible()
  expect(await armed(page)).toBe(false)
  await page.evaluate(()=>document.querySelector<HTMLButtonElement>('main button.primary')?.click())
  expect(await armed(page)).toBe(false)
  const body=page.getByRole('textbox',{name:'Journal body'})
  await body.click()
  await body.pressSequentially('A small note')
  expect(await armed(page)).toBe(true)
  await page.goto('/#appearance')
  await expect(page.getByLabel('Typing volume',{exact:true})).toHaveValue('0.25')
  await expect(page.getByLabel('Interaction volume',{exact:true})).toHaveValue('0.35')
  await page.getByRole('checkbox',{name:'Mute all sounds'}).check()
  await page.reload()
  await expect(page.getByRole('checkbox',{name:'Mute all sounds'})).toBeChecked()
  for(const name of ['typing','ambience','interaction']) {
    await expect(page.getByRole('button',{name:'Preview '+name})).toBeDisabled()
  }
  expect(await armed(page)).toBe(false)
})

test('ambience can be previewed while disabled and mute stops the preview loop',async ({page})=>{
  await page.addInitScript(()=>{
    const playback={starts:0,stops:0}
    Object.assign(window,{previewPlayback:playback})
    const start=AudioBufferSourceNode.prototype.start
    const stop=AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof start>){
      if(this.loop)playback.starts++
      return start.apply(this,args)
    }
    AudioBufferSourceNode.prototype.stop=function(...args:Parameters<typeof stop>){
      if(this.loop)playback.stops++
      return stop.apply(this,args)
    }
  })
  await page.goto('/#appearance')
  await page.getByLabel('Ambience sound',{exact:true}).selectOption('Birds')
  await page.getByRole('button',{name:'Preview ambience'}).click()
  const playback=()=>page.evaluate(()=>(window as unknown as {previewPlayback:{starts:number;stops:number}}).previewPlayback)
  expect(await playback()).toEqual({starts:1,stops:0})
  await expect(page.getByRole('checkbox',{name:'Ambience sounds'})).not.toBeChecked()
  await page.getByRole('checkbox',{name:'Mute all sounds'}).check()
  expect(await playback()).toEqual({starts:1,stops:1})
})

test('an uploaded collection track plays through Sounds and pauses on mute',async ({page})=>{
  await page.goto('/#appearance')
  const collection=page.getByRole('region',{name:/BLACKPINK/})
  const play=collection.getByRole('button',{name:'Play',exact:true})
  await expect(play).toBeDisabled()
  const samples=8000*4
  const wav=Buffer.alloc(44+samples*2)
  wav.write('RIFF',0)
  wav.writeUInt32LE(wav.length-8,4)
  wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16)
  wav.writeUInt16LE(1,20)
  wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(8000,24)
  wav.writeUInt32LE(16000,28)
  wav.writeUInt16LE(2,32)
  wav.writeUInt16LE(16,34)
  wav.write('data',36)
  wav.writeUInt32LE(samples*2,40)
  await collection.getByLabel('Add audio file').setInputFiles({name:'test.wav',mimeType:'audio/wav',buffer:wav})
  await expect(collection.getByRole('slider',{name:'Music progress'})).toBeEnabled()
  await play.click()
  await expect(collection.getByRole('button',{name:'Pause'})).toBeVisible()
  await expect.poll(()=>collection.locator('audio').evaluate(audio=>audio.currentTime)).toBeGreaterThan(0)
  await page.getByRole('checkbox',{name:'Mute all sounds'}).check()
  await expect(play).toBeDisabled()
})

test('reduced motion keeps selection feedback and the timer readable without animation',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/#calendar/2027-01-05')
  const day=page.getByRole('button',{name:/January 6, 2027/})
  await day.click()
  await expect(day).toHaveAttribute('aria-pressed','true')
  await expect(day).toHaveCSS('transition-duration','0s')
  await page.getByRole('button',{name:'Open navigation'}).click()
  await page.getByRole('dialog',{name:'Planner navigation'}).getByRole('link',{name:'Focus',exact:true}).click()
  await expect(page.locator('main')).toBeVisible()
  expect(await page.locator('main').evaluate(main=>main.getAnimations().length)).toBe(0)
  await expect(page.getByText('25:00',{exact:true})).toBeVisible()
  await expect(page.locator('.clock')).toHaveCSS('transition-duration','0s')
  await page.goto('/#cover')
  for(const fade of await page.locator('.feedback-fade').all()) {
    await expect(fade).toHaveCSS('opacity','1')
    await expect(fade).toHaveCSS('transform','none')
    await expect(fade).not.toHaveAttribute('style',/opacity/)
  }
})
