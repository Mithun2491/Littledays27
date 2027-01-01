import {z} from 'zod'
import {createPlannerEndpoint} from '../../server/openrouter.ts'
import {scheduleItem} from '../../src/ai-schedule.ts'

const result=z.object({narration:z.string().trim().min(1).max(850)})
export default createPlannerEndpoint(z.object({date:z.iso.date(),schedule:z.array(scheduleItem).max(64)}),
  'Describe this day in plain language, highlighting gaps, overlaps, and the busiest stretch when supported by the supplied schedule. Fixed events may have an assumed duration. Do not invent events. Return only JSON with a narration string.',
  'Choose a date with a valid schedule.',(_,output)=>result.parse(output))
