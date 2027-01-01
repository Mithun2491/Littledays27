import {createPlannerEndpoint} from '../../server/openrouter.ts'
import {z} from 'zod'

const time=z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
const interval=z.object({start:time,end:time}).refine(value=>value.start<value.end)
const input=z.object({
  date:z.iso.date(),
  available:interval,
  appointments:z.array(interval.and(z.object({title:z.string().trim().min(1).max(120)}))).max(24),
  tasks:z.array(z.object({
    id:z.string().min(1).max(60),title:z.string().trim().min(1).max(120),
    priority:z.enum(['High','Normal','Low']),duration:z.number().int().min(5).max(720),
  })).min(1).max(15),
}).refine(value=>new Set(value.tasks.map(task=>task.id)).size===value.tasks.length)

const priorities=z.object({priorities:z.array(z.object({
  id:z.string(),reason:z.string().trim().min(1).max(240),
})).min(1).max(3)})

const minutes=(value:string)=>Number(value.slice(0,2))*60+Number(value.slice(3))
const clock=(value:number)=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0')

export function scheduleDay(day:z.infer<typeof input>, ranked:z.infer<typeof priorities>['priorities']) {
  const start=minutes(day.available.start)
  const end=minutes(day.available.end)
  const appointments=day.appointments.map(item=>({...item,from:minutes(item.start),to:minutes(item.end)})).sort((a,b)=>a.from-b.from)
  const warnings:string[]=[]
  const gaps:{start:number;end:number}[]=[]
  let cursor=start
  let latest:typeof appointments[number]|undefined
  for(const appointment of appointments) {
    if(latest&&latest.to>appointment.from)warnings.push(latest.title+' overlaps '+appointment.title+'.')
    if(!latest||appointment.to>latest.to)latest=appointment
    if(appointment.from<start||appointment.to>end)warnings.push(appointment.title+' extends outside the available hours.')
    if(appointment.to<=start||appointment.from>=end)continue
    if(appointment.from>cursor)gaps.push({start:cursor,end:appointment.from})
    cursor=Math.max(cursor,appointment.to)
  }
  if(cursor<end)gaps.push({start:cursor,end})
  const order=new Map(ranked.map((item,index)=>[item.id,index]))
  const scale={High:0,Normal:1,Low:2}
  const tasks=[...day.tasks].sort((a,b)=>(order.get(a.id)??3)-(order.get(b.id)??3)||scale[a.priority]-scale[b.priority])
  const blocks=[] as {id:string;title:string;start:string;end:string}[]
  const unscheduled=[] as {id:string;title:string;reason:string}[]
  for(const task of tasks) {
    const gap=gaps.find(item=>item.end-item.start>=task.duration)
    if(!gap) {
      unscheduled.push({id:task.id,title:task.title,reason:'No remaining uninterrupted '+task.duration+'-minute slot.'})
      continue
    }
    blocks.push({id:task.id,title:task.title,start:clock(gap.start),end:clock(gap.start+task.duration)})
    gap.start+=task.duration
  }
  return {date:day.date,priorities:ranked.map(item=>({...item,title:day.tasks.find(task=>task.id===item.id)!.title})),
    blocks:blocks.sort((a,b)=>a.start.localeCompare(b.start)),unscheduled,warnings}
}

export default createPlannerEndpoint(
  input,
  'Rank the selected tasks for this day. Consider priority, duration and availability. Return only JSON with a priorities array containing exactly min(3, number of tasks) entries, each with a unique supplied task id and a short reason under 240 characters. Do not generate any schedule or appointments.',
  'Check the dates, available hours and selected tasks.',
  (day,output)=>{
    const ranked=priorities.parse(output).priorities
    const ids=new Set(ranked.map(item=>item.id))
    if(ids.size!==Math.min(3,day.tasks.length)||ids.size!==ranked.length||
      [...ids].some(id=>!day.tasks.some(task=>task.id===id)))throw new Error('Invalid task ranking.')
    return scheduleDay(day,ranked)
  },
)
