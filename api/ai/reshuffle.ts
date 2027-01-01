import {createPlannerEndpoint} from '../../server/openrouter.ts'
import {reshuffleInput,validateMoves} from '../../src/ai-schedule.ts'

export default createPlannerEndpoint(reshuffleInput,
  'Fit the urgent task into the provided day without overlapping any blocks. Items marked fixed cannot move. Other existing items can move only to exact hours and keep their durations. Return only JSON {"moves":[{"id":"supplied id","time":"HH:MM"}]}. Include the urgent task ID and only changed items. Prefer free gaps over moving existing blocks.',
  'Choose an urgent task and provide a valid schedule.',validateMoves)
