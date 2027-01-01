import {z} from 'zod'
import {createPlannerEndpoint} from '../../server/openrouter.ts'

const input=z.object({start:z.iso.date(),end:z.iso.date(),tasks:z.array(z.object({
  title:z.string().min(1).max(240),date:z.iso.date(),status:z.enum(['completed','missed']),
})).max(200)}).refine(value=>value.start<=value.end&&value.tasks.every(task=>task.date>=value.start&&task.date<=value.end))
const result=z.object({summary:z.string().trim().min(1).max(700),suggestions:z.array(z.string().trim().min(1).max(200)).min(1).max(3)})
export default createPlannerEndpoint(input,
  'Write a short review of the supplied past seven days and 1 to 3 practical suggestions for next week. Return only JSON with summary and suggestions. Do not infer completion or activity not supplied.',
  'The weekly review needs valid dated task records.',(_,output)=>result.parse(output))
