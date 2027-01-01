import {z} from 'zod'

export const dayTime=z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
export const shortTitle=z.string().trim().min(1).max(140)
export const duration=z.number().int().min(1).max(720)
export const scheduleItem=z.object({
  id:z.string().min(1).max(150),title:z.string().min(1).max(240),
  time:dayTime,duration:z.number().int().min(1).max(1440),fixed:z.boolean(),
})
const minutes=(time:string)=>Number(time.slice(0,2))*60+Number(time.slice(3))

export const reshuffleInput=z.object({
  date:z.iso.date(),schedule:z.array(scheduleItem).max(64),
  urgent:z.object({id:z.string().min(1).max(150),title:shortTitle,duration}),
}).refine(({schedule,urgent})=>!schedule.some(item=>item.id===urgent.id)&&new Set(schedule.map(item=>item.id)).size===schedule.length)
export const reshuffleOutput=z.object({moves:z.array(z.object({id:z.string(),time:dayTime})).min(1).max(25)})

export function validateMoves(input:z.infer<typeof reshuffleInput>,output:unknown) {
  const {moves}=reshuffleOutput.parse(output)
  const byId=new Map(moves.map(move=>[move.id,move.time]))
  const movable=new Set(input.schedule.filter(item=>!item.fixed).map(item=>item.id))
  const urgentTime=byId.get(input.urgent.id)
  if(!urgentTime||byId.size!==moves.length||moves.some(move=>move.id!==input.urgent.id&&(!movable.has(move.id)||!move.time.endsWith(':00')))) {
    throw new Error('Invalid schedule changes')
  }
  const original=[...input.schedule,{...input.urgent,time:urgentTime,fixed:false}]
  const final=original.map(item=>({...item,start:minutes(byId.get(item.id)??item.time)})).sort((a,b)=>a.start-b.start)
  for(const [index,item] of final.entries()) {
    if(byId.has(item.id)&&item.start+item.duration>1440)throw new Error('Block outside the date')
    for(const next of final.slice(index+1)) {
      if(next.start>=item.start+item.duration)break
      if(byId.has(item.id)||byId.has(next.id))throw new Error('Scheduling overlap')
    }
  }
  return {moves:moves.filter(move=>move.id===input.urgent.id||original.find(item=>item.id===move.id)?.time!==move.time)}
}
