import {expect,test} from '@playwright/test'
import handler,{scheduleDay} from '../api/ai/plan-day'

test('the JSON endpoint rejects invalid schedules before contacting OpenRouter',async ({request})=>{
  const response=await request.post('/api/ai/plan-day',{
    data:{date:'2027-01-05',available:{start:'17:00',end:'09:00'},appointments:[],tasks:[]},
  })
  expect(response.status()).toBe(400)
})

test('the server uses OpenRouter rankings and constructs safe time blocks',async ()=>{
  const previousKey=process.env.OPENROUTER_API_KEY
  const previousModel=process.env.OPENROUTER_MODEL
  const fetchOriginal=globalThis.fetch
  process.env.OPENROUTER_API_KEY='test-only-key'
  process.env.OPENROUTER_MODEL='test-model'
  globalThis.fetch=async (url,options)=>{
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions')
    expect(JSON.parse(String(options?.body)).model).toBe('test-model')
    return Response.json({choices:[{message:{content:JSON.stringify({priorities:[{id:'read',reason:'Fits the free hour.'}]})}}]})
  }
  try {
    const request={method:'POST',headers:{'content-type':'application/json'},body:{
      date:'2027-01-05',available:{start:'09:00',end:'11:00'},
      appointments:[{title:'Check-in',start:'09:00',end:'10:00'}],
      tasks:[{id:'read',title:'Read',priority:'Normal',duration:60}],
    }} as Parameters<typeof handler>[0]
    let payload=''
    const response={statusCode:0,setHeader:()=>{},end:(value:string)=>{payload=value}} as unknown as Parameters<typeof handler>[1]
    await handler(request,response)
    expect(response.statusCode).toBe(200)
    expect(JSON.parse(payload).blocks).toEqual([{id:'read',title:'Read',start:'10:00',end:'11:00'}])
  } finally {
    globalThis.fetch=fetchOriginal
    if(previousKey===undefined)delete process.env.OPENROUTER_API_KEY
    else process.env.OPENROUTER_API_KEY=previousKey
    if(previousModel===undefined)delete process.env.OPENROUTER_MODEL
    else process.env.OPENROUTER_MODEL=previousModel
  }
})

test('task blocks preserve duration and skip conflicting appointments',()=>{
  const result=scheduleDay({
    date:'2027-01-05',available:{start:'09:00',end:'12:00'},
    appointments:[{title:'Check-in',start:'09:30',end:'10:30'},{title:'Review',start:'10:00',end:'11:00'}],
    tasks:[
      {id:'draft',title:'Draft',priority:'High',duration:60},
      {id:'review',title:'Read',priority:'Low',duration:30},
      {id:'other',title:'Other task',priority:'Normal',duration:45},
    ],
  },[{id:'draft',reason:'Due first.'}])
  expect(result.blocks).toEqual([
    {id:'review',title:'Read',start:'09:00',end:'09:30'},
    {id:'draft',title:'Draft',start:'11:00',end:'12:00'},
  ])
  expect(result.unscheduled.map(item=>item.id)).toEqual(['other'])
  expect(result.warnings).toEqual(['Check-in overlaps Review.'])
})

test('assistant sends only selected sample tasks and renders the result',async ({page})=>{
  await page.setViewportSize({width:375,height:760})
  await page.route('**/api/ai/plan-day',route=>{
    const data=route.request().postDataJSON()
    expect(data.tasks.map((item:{id:string})=>item.id)).toEqual(['draft','review','reply'])
    return route.fulfill({json:{date:data.date,
      priorities:[{id:'draft',title:'Draft the project outline',reason:'It has high priority.'}],
      blocks:[{id:'draft',title:'Draft the project outline',start:'10:30',end:'12:00'}],unscheduled:[],warnings:[],
    }})
  })
  await page.goto('/#ai-assistant/2027-01-05')
  await page.getByRole('checkbox',{name:/Organize the workspace/}).uncheck()
  await page.getByRole('button',{name:'Generate plan'}).click()
  await expect(page.getByRole('region',{name:'Suggested plan'})).toContainText('It has high priority.')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
