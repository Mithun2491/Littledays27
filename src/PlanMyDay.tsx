import {useState,type FormEvent} from 'react'
import {Sparkles} from 'lucide-react'
import type {scheduleDay} from '../api/ai/plan-day'
import {StationerySurface} from './Stationery'
import {FieldError} from './Interaction'
import {firstDate,lastDate} from './calendar'

const appointments=[
  {title:'Project check-in',start:'10:00',end:'10:30'},
  {title:'Lunch appointment',start:'12:30',end:'13:15'},
]
const tasks=[
  {id:'draft',title:'Draft the project outline',priority:'High',duration:90},
  {id:'review',title:'Review the reading notes',priority:'Normal',duration:45},
  {id:'reply',title:'Reply to pending messages',priority:'Normal',duration:25},
  {id:'tidy',title:'Organize the workspace',priority:'Low',duration:30},
]

export function PlanMyDay({initialDate}:{initialDate:string}) {
  const [date,setDate]=useState(initialDate)
  const [start,setStart]=useState('09:00')
  const [end,setEnd]=useState('16:00')
  const [selected,setSelected]=useState(tasks.map(task=>task.id))
  const [plan,setPlan]=useState<ReturnType<typeof scheduleDay>|null>(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPlan(null)
    if(start>=end){setError('End time must be after start time.');return}
    setBusy(true)
    try {
      const response=await fetch('/api/ai/plan-day',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({date,available:{start,end},appointments,tasks:tasks.filter(task=>selected.includes(task.id))}),
        signal:AbortSignal.timeout(20_000),
      })
      const result=await response.json()
      if(!response.ok){setError(result.error??'The plan could not be created.');return}
      setPlan(result)
    } catch {
      setError('The planning service could not be reached. Try again.')
    } finally {setBusy(false)}
  }
  return <div className="plan-ai">
    <StationerySurface kind="stationery-sheet" className="stack">
      <h2>Plan my day</h2>
      <p className="muted">Uses sample appointments and tasks.</p>
      <form className="stack" onSubmit={submit}>
        <fieldset className="stack" disabled={busy}>
          <div className="plan-ai-hours">
            <label>Date<input type="date" min={firstDate} max={lastDate} value={date} onChange={event=>setDate(event.target.value)} required/></label>
            <label>Available from<input type="time" value={start} onChange={event=>setStart(event.target.value)} required/></label>
            <label>Available until<input type="time" value={end} onChange={event=>setEnd(event.target.value)} required/></label>
          </div>
          <div><h3>Appointments</h3><ul className="plan-ai-list">{appointments.map(item=><li key={item.title}><strong>{item.start}–{item.end}</strong> {item.title}</li>)}</ul></div>
          <div><h3>Tasks</h3><ul className="plan-ai-list">{tasks.map(task=><li key={task.id}>
            <label className="check-label"><input type="checkbox" checked={selected.includes(task.id)} onChange={event=>{
              const checked=event.target.checked
              setSelected(current=>checked?[...current,task.id]:current.filter(id=>id!==task.id))
            }}/><span>{task.title}<small className="muted">{task.priority} · {task.duration} min</small></span></label>
          </li>)}</ul></div>
          <button className="primary fit" disabled={!selected.length}><Sparkles size={16}/>{busy?'Planning…':'Generate plan'}</button>
        </fieldset>
      </form>
      {error&&<FieldError>{error}</FieldError>}
    </StationerySurface>
    {plan&&<StationerySurface kind="agenda-sheet" className="stack" aria-label="Suggested plan">
      <h2>Suggested plan</h2>
      <p className="muted">{plan.date}</p>
      <h3>Priorities</h3>
      <ol className="plan-ai-list">{plan.priorities.map(item=><li key={item.id}><strong>{item.title}</strong><p>{item.reason}</p></li>)}</ol>
      <h3>Time blocks</h3>
      {plan.blocks.length?<ul className="plan-ai-list">{plan.blocks.map(item=><li key={item.id}><strong>{item.start}–{item.end}</strong> {item.title}</li>)}</ul>:<p>No tasks fit in the available hours.</p>}
      {plan.unscheduled.length>0&&<><h3>Unscheduled</h3><ul className="plan-ai-list">{plan.unscheduled.map(item=><li key={item.id}><strong>{item.title}</strong><p>{item.reason}</p></li>)}</ul></>}
      {plan.warnings.length>0&&<><h3>Scheduling conflicts</h3><ul className="plan-ai-list">{plan.warnings.map((warning,index)=><li key={index}>{warning}</li>)}</ul></>}
    </StationerySurface>}
  </div>
}
