import {useState} from 'react'
import {PlanMyDay} from './PlanMyDay'
import {TaskBreakdown} from './TaskBreakdown'
import {ExplainDay,NaturalTaskEntry,ReshuffleDay,WeeklyReview} from './AssistantTools'
import {todayInEdition} from './calendar'

const modes=[
  ['plan','Plan my day'],['breakdown','Break down a task'],['entry','Natural language entry'],
  ['review','Weekly review'],['reshuffle','Re-shuffle today'],['explain','Explain my day'],
] as const

export function AssistantPage({date}:{date:string}) {
  const requestedTask=location.hash.split('/')[2]
  const [mode,setMode]=useState<typeof modes[number][0]>(requestedTask?'reshuffle':'plan')
  const activeDate=todayInEdition()??date
  return <div className="stack">
    <div className="segments fit assistant-modes" role="group" aria-label="Assistant feature">
      {modes.map(([id,label])=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}
    </div>
    <div hidden={mode!=='plan'}><PlanMyDay initialDate={date}/></div>
    <div hidden={mode!=='breakdown'}><TaskBreakdown/></div>
    <div hidden={mode!=='entry'}><NaturalTaskEntry/></div>
    <div hidden={mode!=='review'}><WeeklyReview date={activeDate}/></div>
    <div hidden={mode!=='reshuffle'}><ReshuffleDay date={activeDate} initialTask={requestedTask}/></div>
    <div hidden={mode!=='explain'}><ExplainDay date={activeDate}/></div>
  </div>
}
