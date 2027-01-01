import {expect,test} from '@playwright/test'
import breakdown from '../api/ai/breakdown'
import {taskSchema} from '../src/phase4/schema'

test('breakdown accepts only 3–6 distinct structured steps',async ()=>{
  const originalFetch=globalThis.fetch
  const key=process.env.OPENROUTER_API_KEY
  const model=process.env.OPENROUTER_MODEL
  process.env.OPENROUTER_API_KEY='test-key'
  process.env.OPENROUTER_MODEL='test-model'
  const request={method:'POST',headers:{'content-type':'application/json'},body:{title:'Prepare a draft'}} as Parameters<typeof breakdown>[0]
  async function run(steps:{title:string;estimatedMinutes?:number}[]) {
    globalThis.fetch=async ()=>Response.json({choices:[{message:{content:JSON.stringify({steps})}}]})
    let payload=''
    const response={statusCode:0,setHeader:()=>{},end:(value:string)=>{payload=value}} as unknown as Parameters<typeof breakdown>[1]
    await breakdown(request,response)
    return {status:response.statusCode,body:JSON.parse(payload)}
  }
  try {
    const steps=[{title:'Collect notes',estimatedMinutes:10},{title:'Outline sections'},{title:'Write draft',estimatedMinutes:30}]
    expect(await run(steps)).toEqual({status:200,body:{steps}})
    expect((await run(steps.slice(0,2))).status).toBe(502)
    expect((await run([...steps,steps[0]])).status).toBe(502)
  } finally {
    globalThis.fetch=originalFetch
    if(key===undefined)delete process.env.OPENROUTER_API_KEY
    else process.env.OPENROUTER_API_KEY=key
    if(model===undefined)delete process.env.OPENROUTER_MODEL
    else process.env.OPENROUTER_MODEL=model
  }
})

test('task breakdown saves only confirmed steps with their parent and estimate',async ({page})=>{
  await page.setViewportSize({width:375,height:740})
  await page.addInitScript(()=>{
    const key='little-days-planner-v2:guest'
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
      tasks:[{id:'draft',label:'Prepare a draft',description:'Use the meeting notes.',deadline:'2027-01-08',estimatedMinutes:45,done:false,date:''}],
    }))
  })
  const readTasks=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('little-days-planner-v2:guest')!).tasks)
  await page.route('**/api/ai/breakdown',route=>{
    expect(route.request().postDataJSON()).toEqual({
      title:'Prepare a draft',description:'Use the meeting notes.',dueDate:'2027-01-08',duration:45,
    })
    return route.fulfill({json:{steps:[{title:'Collect notes',estimatedMinutes:10},{title:'Outline sections'},{title:'Write draft',estimatedMinutes:30}]}})
  })
  await page.goto('/#ai-assistant')
  await page.getByRole('button',{name:'Break down a task',exact:true}).click()
  await page.getByRole('combobox',{name:'Task',exact:true}).selectOption('draft')
  await page.getByRole('button',{name:'Break down this task'}).click()
  const preview=page.getByRole('region',{name:'Suggested steps'})
  await expect(preview.getByRole('checkbox')).toHaveCount(3)
  expect(await readTasks()).toHaveLength(1)
  await preview.getByRole('checkbox',{name:'Outline sections'}).uncheck()
  await preview.getByRole('button',{name:'Save selected steps'}).click()
  await expect(page.getByRole('status')).toHaveText('2 steps added to Tasks.')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.goto('/#tasks')
  await expect(page.getByText('Step of Prepare a draft · 10 min · Due Jan 8')).toBeVisible()
  await expect(page.getByRole('checkbox',{name:'Outline sections'})).toHaveCount(0)
  const tasks=await readTasks()
  expect(tasks).toHaveLength(3)
  expect(taskSchema.parse(tasks[1])).toMatchObject({parentTaskId:'draft',estimatedMinutes:10,deadline:'2027-01-08'})
  expect(taskSchema.parse(tasks[2])).toMatchObject({parentTaskId:'draft',estimatedMinutes:30})
})
