import {z} from 'zod'
import {createPlannerEndpoint} from '../../server/openrouter.ts'

const task=z.object({
  title:z.string().trim().min(1).max(240),
  description:z.string().trim().max(2000).optional(),
  dueDate:z.iso.date().optional(),
  duration:z.number().int().min(1).max(720).optional(),
})

const breakdown=z.object({steps:z.array(z.object({
  title:z.string().trim().min(1).max(140),
  estimatedMinutes:z.number().int().min(1).max(720).nullish().transform(value=>value??undefined),
})).min(3).max(6)}).refine(value=>new Set(value.steps.map(step=>step.title.toLowerCase())).size===value.steps.length)

export default createPlannerEndpoint(
  task,
  'Split the supplied task into 3 to 6 actionable steps in order. Return only JSON in the form {"steps":[{"title":"Short action","estimatedMinutes":15}]}. Use unique titles of 140 characters or fewer. Omit the integer estimate when unsure. If a total duration is given, keep the estimates within it.',
  'Choose a task with a valid title, due date or duration.',
  (_,output)=>breakdown.parse(output),
)
