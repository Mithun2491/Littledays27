import {z} from 'zod'
import {createPlannerEndpoint} from '../../server/openrouter.ts'
import {dayTime,duration,shortTitle} from '../../src/ai-schedule.ts'

const result=z.object({title:shortTitle,date:z.iso.date().nullable(),time:dayTime.nullable(),durationMinutes:duration.nullable()})
export default createPlannerEndpoint(
  z.object({text:z.string().trim().min(1).max(500),referenceDate:z.iso.date()}),
  'Parse the task as JSON with title, date (YYYY-MM-DD), time (HH:MM, 24-hour Chennai local time), and durationMinutes. The supplied referenceDate represents today in Chennai. Use null for any unspecified or ambiguous field other than the title.',
  'Enter a task description of up to 500 characters.',
  (_,output)=>result.parse(output),
)
