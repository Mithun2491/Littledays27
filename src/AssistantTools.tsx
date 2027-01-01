import {useState,type FormEvent} from 'react'
import {dateTitle,firstDate,isEdition,lastDate,localDate,occurs,shiftDate,todayInEdition} from './calendar'
import {EmptyState,FieldError,SaveStatus} from './Interaction'
import {emptyDay,usePlanner,type PlannerData} from './planner-store'
import {taskDone,taskOccurs} from './phase4/model'
import {StationerySurface} from './Stationery'
import {validateMoves} from './ai-schedule'

function useAssistantRequest<T>(feature:string) {
  const [result,setResult]=useState<T|null>(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  async function run(body:unknown) {
    setBusy(true);setResult(null);setError('')
    try {
      const response=await fetch('/api/ai/'+feature,{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20_000),
      })
      const data=await response.json()
      if(!response.ok){setError(data.error??'Suggestions are unavailable.');return}
      setResult(data)
    } catch {setError('The planning service could not be reached. Try again.')}
    finally {setBusy(false)}
  }
  return {result,error,busy,run,setResult,setError}
}

function scheduleFor(data:PlannerData,date:string,excludedTask?:string) {
  return [
    ...Object.entries(data.days[date]?.schedule??{}).filter(([,title])=>title.trim()).map(([time,title])=>({
      id:'hour-'+time,title,time,duration:60,fixed:false,
    })),
    ...data.events.filter(event=>event.time&&event.kind!=='reminder'&&occurs(date,event)).map(event=>({
      id:'event-'+event.id,title:event.title,time:event.time,duration:60,fixed:true,
    })),
    ...data.tasks.filter(task=>task.id!==excludedTask&&task.scheduledTime&&taskOccurs(task,date)).map(task=>({
      id:'task-'+task.id,title:task.label,time:task.scheduledTime!,duration:task.estimatedMinutes??60,fixed:true,
    })),
  ]
}

type ParsedTask={title:string;date:string|null;time:string|null;durationMinutes:number|null}
export function NaturalTaskEntry() {
  const {save}=usePlanner()
  const [text,setText]=useState('')
  const [saved,setSaved]=useState(false)
  const request=useAssistantRequest<ParsedTask>('parse-task')
  const draft=request.result
  function saveTask(event:FormEvent) {
    event.preventDefault()
    if(!draft?.title.trim()||(draft.date&&!isEdition(draft.date))) {
      request.setError('Choose a valid date in the 2027 planner or clear the date.')
      return
    }
    if(draft.time&&!draft.date){request.setError('Choose a date for the scheduled time.');return}
    if(!save(previous=>({...previous,tasks:[...previous.tasks,{
      id:crypto.randomUUID(),label:draft.title.trim(),done:false,date:draft.date??'',
      scheduledTime:draft.time??undefined,estimatedMinutes:draft.durationMinutes??undefined,
    }]}))){request.setError('The task could not be saved.');return}
    request.setResult(null);request.setError('');setText('');setSaved(true)
  }
  return <StationerySurface kind="stationery-sheet" className="stack assistant-feature">
    <h2>Natural language task entry</h2>
    <form className="stack" onSubmit={event=>{event.preventDefault();setSaved(false);void request.run({text,referenceDate:localDate()})}}>
      <label>Describe a task<input required maxLength={500} value={text} onChange={event=>setText(event.target.value)} placeholder="Call supplier tomorrow after lunch, 30 min"/></label>
      <button className="primary fit" disabled={request.busy||!text.trim()}>{request.busy?'Reading…':'Preview task'}</button>
    </form>
    {draft&&<form className="stack assistant-preview" aria-label="Task preview" onSubmit={saveTask}>
      <label>Task title<input required maxLength={140} value={draft.title} onChange={event=>request.setResult({...draft,title:event.target.value})}/></label>
      <div className="plan-ai-hours">
        <label>Task date<input type="date" min={firstDate} max={lastDate} value={draft.date??''} onChange={event=>request.setResult({...draft,date:event.target.value||null})}/></label>
        <label>Task time<input type="time" value={draft.time??''} onChange={event=>request.setResult({...draft,time:event.target.value||null})}/></label>
        <label>Duration (minutes)<input type="number" min={1} max={720} value={draft.durationMinutes??''} onChange={event=>request.setResult({...draft,durationMinutes:event.target.valueAsNumber||null})}/></label>
      </div>
      <button className="primary fit">Save task</button>
    </form>}
    {request.error&&<FieldError>{request.error}</FieldError>}
    {saved&&<SaveStatus>Task added.</SaveStatus>}
  </StationerySurface>
}

export function WeeklyReview({date}:{date:string}) {
  const {data}=usePlanner()
  const request=useAssistantRequest<{summary:string;suggestions:string[]}>('weekly-review')
  const end=todayInEdition()??date
  const start=shiftDate(end,-6)
  function review() {
    const tasks=Array.from({length:7},(_,index)=>shiftDate(start,index)).flatMap(day=>data.tasks.flatMap(task=>{
      if(task.completedOn) return task.done&&task.completedOn===day?[{title:task.label,date:day,status:'completed'}]:[]
      if(!taskOccurs(task,day))return []
      if(taskDone(task,day))return [{title:task.label,date:day,status:'completed'}]
      return day<end?[{title:task.label,date:day,status:'missed'}]:[]
    }))
    void request.run({start,end,tasks})
  }
  return <StationerySurface kind="agenda-sheet" className="stack assistant-feature">
    <h2>Weekly review</h2>
    <p className="muted">{dateTitle(start)} – {dateTitle(end)}</p>
    <button className="primary fit" disabled={request.busy} onClick={review}>{request.busy?'Reviewing…':'Generate weekly review'}</button>
    {request.error&&<FieldError>{request.error}</FieldError>}
    {request.result&&<section className="assistant-preview" aria-label="Weekly summary">
      <p>{request.result.summary}</p><ul className="plan-ai-list">{request.result.suggestions.map((item,index)=><li key={index}>{item}</li>)}</ul>
    </section>}
  </StationerySurface>
}

export function ExplainDay({date}:{date:string}) {
  const {data}=usePlanner()
  const request=useAssistantRequest<{narration:string}>('explain-day')
  return <div className="stack no-print">
    <button className="secondary fit" disabled={request.busy} onClick={()=>void request.run({date,schedule:scheduleFor(data,date)})}>
      {request.busy?'Reading the schedule…':'Explain my day'}
    </button>
    {request.error&&<FieldError>{request.error}</FieldError>}
    {request.result&&<p className="assistant-preview" role="status">{request.result.narration}</p>}
  </div>
}

type ReshuffleInput=Parameters<typeof validateMoves>[0]
export function ReshuffleDay({date,initialTask=''}:{date:string;initialTask?:string}) {
  const {data,save}=usePlanner()
  const [selected,setSelected]=useState(initialTask)
  const [estimate,setEstimate]=useState(30)
  const [submitted,setSubmitted]=useState<ReshuffleInput|null>(null)
  const [checked,setChecked]=useState<string[]|null>(null)
  const [saved,setSaved]=useState(false)
  const request=useAssistantRequest<ReturnType<typeof validateMoves>>('reshuffle')
  const eligible=data.tasks.filter(task=>task.priority==='High'&&!task.done&&(!task.repeat||task.repeat==='none'))
  const urgent=eligible.find(task=>task.id===selected)
  function generate(event:FormEvent) {
    event.preventDefault()
    if(!urgent)return
    const input={date,schedule:scheduleFor(data,date,urgent.id),urgent:{id:urgent.id,title:urgent.label,duration:urgent.estimatedMinutes??estimate}}
    setSubmitted(input);setSaved(false);setChecked(null)
    void request.run(input)
  }
  function apply() {
    if(!submitted||!request.result)return
    let accepted=false
    let moves:ReturnType<typeof validateMoves>['moves']
    try {
      moves=validateMoves(submitted,{moves:request.result.moves.filter(move=>!checked||checked.includes(move.id))}).moves
    } catch {request.setError('These selected changes would overlap. Select the required moves or generate a new plan.');return}
    const savedPlan=save(previous=>{
      const task=previous.tasks.find(item=>item.id===submitted.urgent.id)
      if(!task||task.done||task.priority!=='High'||task.label!==submitted.urgent.title||
        (task.repeat&&task.repeat!=='none')||(task.estimatedMinutes!==undefined&&task.estimatedMinutes!==submitted.urgent.duration)||
        JSON.stringify(scheduleFor(previous,date,task.id))!==JSON.stringify(submitted.schedule))return previous
      const day=previous.days[date]??emptyDay
      const schedule={...day.schedule}
      for(const move of moves)if(move.id.startsWith('hour-'))delete schedule[move.id.slice(5)]
      for(const move of moves)if(move.id.startsWith('hour-'))schedule[move.time]=submitted.schedule.find(item=>item.id===move.id)!.title
      const time=moves.find(move=>move.id===task.id)!.time
      accepted=true
      return {...previous,days:{...previous.days,[date]:{...day,schedule}},tasks:previous.tasks.map(item=>item.id===task.id?{
        ...item,date,scheduledTime:time,estimatedMinutes:submitted.urgent.duration,
      }:item)}
    })
    if(!accepted||!savedPlan){request.setError(accepted?'The schedule could not be saved.':'The planner changed. Generate a fresh preview.');return}
    request.setResult(null);request.setError('');setSaved(true)
  }
  return <StationerySurface kind="agenda-sheet" className="stack assistant-feature">
    <h2>Re-shuffle today</h2>
    <p className="muted">{dateTitle(date)} · Existing appointments stay in place.</p>
    {eligible.length?<form className="stack" onSubmit={generate}>
      <label>Urgent task<select value={selected} disabled={request.busy} onChange={event=>{
        setSelected(event.target.value);request.setResult(null);request.setError('');setSaved(false)
      }}><option value="">Choose a high-priority task</option>{eligible.map(task=><option key={task.id} value={task.id}>{task.label}</option>)}</select></label>
      {urgent?.estimatedMinutes===undefined&&<label>Duration (minutes)<input type="number" min={1} max={720} required value={estimate||''} onChange={event=>setEstimate(event.target.valueAsNumber||0)}/></label>}
      <button className="primary fit" disabled={!urgent||request.busy}>{request.busy?'Re-shuffling…':'Preview schedule changes'}</button>
    </form>:<EmptyState><p>Add a high-priority task in Tasks to re-shuffle the day.</p><a className="text-button" href="#tasks">Open Tasks</a></EmptyState>}
    {submitted&&request.result&&<section className="stack assistant-preview" aria-label="Schedule changes">
      <h3>Proposed changes</h3>
      <ul className="plan-ai-list">{request.result.moves.map(move=>{
        const existing=submitted.schedule.find(item=>item.id===move.id)
        const selectedMoves=checked??request.result!.moves.map(item=>item.id)
        return <li key={move.id}><label className="check-label"><input type="checkbox" checked={selectedMoves.includes(move.id)} disabled={!existing} onChange={event=>{
          setChecked(event.target.checked?[...selectedMoves,move.id]:selectedMoves.filter(id=>id!==move.id))
        }}/><span>{existing?.title??submitted.urgent.title}<small>{existing?.time??(urgent?.date===date?urgent.scheduledTime:undefined)??'Unscheduled'} → {move.time}</small></span></label></li>
      })}</ul>
      <button className="primary fit" onClick={apply}>Confirm schedule changes</button>
    </section>}
    {request.error&&<FieldError>{request.error}</FieldError>}
    {saved&&<SaveStatus>Schedule updated.</SaveStatus>}
  </StationerySurface>
}
