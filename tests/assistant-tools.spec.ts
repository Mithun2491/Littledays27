import {expect,test} from '@playwright/test'
import parseTask from '../api/ai/parse-task'
import review from '../api/ai/weekly-review'
import reshuffle from '../api/ai/reshuffle'
import explain from '../api/ai/explain-day'

const date='2027-01-08'
const fixed={id:'event-meeting',title:'Meeting',time:'10:00',duration:60,fixed:true}
const urgent={id:'urgent',title:'Call supplier',duration:30}
const captured={title:'Call supplier',date,time:'11:30',durationMinutes:30}
const weekly={summary:'One task was completed.',suggestions:['Leave a buffer.']}
const spoken={narration:'Your meeting starts at 10:00.'}
const moves={moves:[{id:'urgent',time:'09:00'},{id:'hour-09:00',time:'11:00'}]}
const schedule=[{id:'hour-09:00',title:'Desk work',time:'09:00',duration:60,fixed:false},fixed]

test('the four endpoints validate structured OpenRouter output and reject unsafe moves',async ()=>{
  const oldFetch=globalThis.fetch
  const saved={key:process.env.OPENROUTER_API_KEY,model:process.env.OPENROUTER_MODEL}
  process.env.OPENROUTER_API_KEY='test-key'
  process.env.OPENROUTER_MODEL='test-model'
  type Handler=typeof parseTask
  async function run(handler:Handler,body:unknown,output:unknown) {
    globalThis.fetch=async (url,options)=>{
      expect(url).toBe('https://openrouter.ai/api/v1/chat/completions')
      expect(JSON.parse(String(options?.body)).model).toBe('test-model')
      return Response.json({choices:[{message:{content:JSON.stringify(output)}}]})
    }
    const req={method:'POST',headers:{'content-type':'application/json'},body} as Parameters<Handler>[0]
    let payload=''
    const res={statusCode:0,setHeader:()=>{},end:(value:string)=>{payload=value}} as unknown as Parameters<Handler>[1]
    await handler(req,res)
    return [res.statusCode,JSON.parse(payload)]
  }
  try {
    expect(await run(parseTask,{text:'Call supplier today at 11:30',referenceDate:date},captured)).toEqual([200,captured])
    expect(await run(review,{start:date,end:date,tasks:[]},weekly)).toEqual([200,weekly])
    expect(await run(explain,{date,schedule},spoken)).toEqual([200,spoken])
    expect(await run(reshuffle,{date,schedule,urgent},moves)).toEqual([200,moves])
    for(const time of ['09:15','10:30'])expect((await run(reshuffle,{date,schedule,urgent},{moves:[{id:'urgent',time}]}))[0]).toBe(502)
    expect((await run(reshuffle,{date,schedule,urgent},{moves:[{id:'urgent',time:'11:30'},{id:fixed.id,time:'12:00'}]}))[0]).toBe(502)
  } finally {
    globalThis.fetch=oldFetch
    if(saved.key===undefined)delete process.env.OPENROUTER_API_KEY
    else process.env.OPENROUTER_API_KEY=saved.key
    if(saved.model===undefined)delete process.env.OPENROUTER_MODEL
    else process.env.OPENROUTER_MODEL=saved.model
  }
})

test('assistant previews task capture and schedule moves, and leaves reviews read-only',async ({page})=>{
  await page.setViewportSize({width:375,height:760})
  await page.clock.setFixedTime(new Date(date+'T07:00:00Z'))
  await page.addInitScript(({date})=>{
    const key='little-days-planner-v2:guest'
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
      tasks:[
        {id:'urgent',label:'Call supplier',date:'',done:false,priority:'High'},
        {id:'completed',label:'File notes',date:'2027-01-07',done:true},
        {id:'missed',label:'Read report',date:'2027-01-07',done:false},
      ],
      events:[{id:'meeting',title:'Meeting',date,time:'10:00',kind:'appointment',repeat:'none',until:'',reminder:''}],
      days:{[date]:{priorities:[],habits:[],notes:'',mood:'',water:0,schedule:{'09:00':'Desk work'},photos:[],stickers:[]}},
    }))
  },{date})
  const records=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('little-days-planner-v2:guest')!))
  await page.route('**/api/ai/parse-task',route=>route.fulfill({json:captured}))
  await page.route('**/api/ai/weekly-review',route=>{
    expect(route.request().postDataJSON().tasks.map((item:{status:string})=>item.status)).toEqual(['completed','missed'])
    return route.fulfill({json:weekly})
  })
  await page.route('**/api/ai/reshuffle',route=>route.fulfill({json:moves}))
  await page.route('**/api/ai/explain-day',route=>route.fulfill({json:spoken}))
  await page.goto('/#ai-assistant/'+date)
  await page.getByRole('button',{name:'Natural language entry'}).click()
  await page.getByLabel('Describe a task').fill('Call supplier today at 11:30')
  await page.getByRole('button',{name:'Preview task'}).click()
  const preview=page.getByRole('form',{name:'Task preview'})
  await expect(preview.getByLabel('Task title')).toHaveValue(captured.title)
  expect((await records()).tasks).toHaveLength(3)
  await preview.getByLabel('Task title').fill('Call another supplier')
  await preview.getByRole('button',{name:'Save task'}).click()
  await expect(page.getByText('Task added.')).toBeVisible()
  expect((await records()).tasks.at(-1)).toMatchObject({label:'Call another supplier',scheduledTime:'11:30',estimatedMinutes:30})
  await page.getByRole('button',{name:'Weekly review',exact:true}).click()
  await page.getByRole('button',{name:'Generate weekly review'}).click()
  await expect(page.getByRole('region',{name:'Weekly summary'})).toContainText(weekly.summary)
  expect((await records()).tasks).toHaveLength(4)
  await page.getByRole('button',{name:'Re-shuffle today',exact:true}).click()
  await page.getByLabel('Urgent task').selectOption('urgent')
  await page.getByRole('button',{name:'Preview schedule changes'}).click()
  const changes=page.getByRole('region',{name:'Schedule changes'})
  await expect(changes).toContainText('09:00 → 11:00')
  expect((await records()).days[date].schedule['09:00']).toBe('Desk work')
  // Move the parsed task away so the proposed 11:00 hour has room.
  await page.evaluate(()=>{
    const key='little-days-planner-v2:guest'
    const data=JSON.parse(localStorage.getItem(key)!)
    data.tasks.at(-1).scheduledTime='12:00'
    localStorage.setItem(key,JSON.stringify(data))
  })
  await changes.getByRole('button',{name:'Confirm schedule changes'}).click()
  await expect(page.getByRole('alert')).toContainText('overlap')
  await page.reload()
  await page.getByRole('button',{name:'Re-shuffle today',exact:true}).click()
  await page.getByLabel('Urgent task').selectOption('urgent')
  await page.getByRole('button',{name:'Preview schedule changes'}).click()
  await changes.getByRole('button',{name:'Confirm schedule changes'}).click()
  await expect(page.getByText('Schedule updated.')).toBeVisible()
  expect((await records()).days[date].schedule).toEqual({'11:00':'Desk work'})
  expect((await records()).tasks.find((item:{id:string})=>item.id==='urgent')).toMatchObject({date,scheduledTime:'09:00'})
  await page.goto('/#daily-planner/'+date)
  await expect(page.getByRole('region',{name:'Day timeline'})).toContainText('Call supplier')
  await page.getByRole('button',{name:'Explain my day'}).click()
  await expect(page.getByRole('status')).toContainText(spoken.narration)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
