import {useState,type FormEvent} from 'react'
import {ListTree,Sparkles} from 'lucide-react'
import {StationerySurface} from './Stationery'
import {EmptyState,FieldError,SaveStatus} from './Interaction'
import {usePlanner,type Task} from './planner-store'

type Step={title:string;estimatedMinutes?:number}

export function TaskBreakdown() {
  const {data,save}=usePlanner()
  const [taskId,setTaskId]=useState('')
  const task=data.tasks.find(item=>item.id===taskId)
  const [steps,setSteps]=useState<Step[]>([])
  const [checked,setChecked]=useState<boolean[]>([])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [status,setStatus]=useState('')

  async function generate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if(!task||busy)return
    setSteps([])
    setError('')
    setStatus('')
    setBusy(true)
    try {
      const response=await fetch('/api/ai/breakdown',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({title:task.label,description:task.description,dueDate:task.deadline||undefined,duration:task.estimatedMinutes}),
        signal:AbortSignal.timeout(20_000),
      })
      const result=await response.json()
      if(!response.ok){setError(result.error??'The task could not be broken down.');return}
      const suggestions:Step[]=result.steps
      setSteps(suggestions)
      setChecked(suggestions.map(()=>true))
    } catch {
      setError('The planning service could not be reached. Try again.')
    } finally {setBusy(false)}
  }

  function saveSteps() {
    if(!task){setError('The original task is no longer available.');return}
    const chosen=steps.filter((_,index)=>checked[index])
    if(!chosen.length)return
    let foundParent=false
    const saved=save(previous=>{
      const parent=previous.tasks.find(item=>item.id===task.id)
      if(!parent)return previous
      foundParent=true
      const children=chosen.map((step):Task=>({
        id:crypto.randomUUID(),label:step.title,done:false,date:'',
        deadline:parent.deadline,parentTaskId:parent.id,estimatedMinutes:step.estimatedMinutes,
      }))
      return {...previous,tasks:[...previous.tasks,...children]}
    })
    if(!foundParent||!saved) {
      setError(foundParent?'The steps could not be saved. Try again.':'The original task is no longer available.')
      return
    }
    setError('')
    setSteps([])
    setChecked([])
    setStatus(chosen.length===1?'1 step added to Tasks.':chosen.length+' steps added to Tasks.')
  }

  return <div className="plan-ai">
    <StationerySurface kind="stationery-sheet" className="stack">
      <h2>Break down a task</h2>
      {data.tasks.length?<form className="stack" onSubmit={generate}>
        <label className="breakdown-picker">Task<select value={taskId} disabled={busy} onChange={event=>{
          setTaskId(event.target.value);setSteps([]);setChecked([]);setError('');setStatus('')
        }}>
          <option value="">Choose a task</option>
          {data.tasks.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
        </select></label>
        <button className="primary fit" disabled={!task||busy}><Sparkles size={16}/>{busy?'Breaking down…':'Break down this task'}</button>
      </form>:<EmptyState><p>Add a planner task to get started.</p><a className="text-button" href="#tasks">Open Tasks</a></EmptyState>}
      {error&&<FieldError>{error}</FieldError>}
      {status&&<SaveStatus>{status}</SaveStatus>}
    </StationerySurface>
    {steps.length>0&&<StationerySurface kind="agenda-sheet" className="stack" aria-label="Suggested steps">
      <h2>Suggested steps</h2>
      <p className="muted">{task?.label}</p>
      <ol className="plan-ai-list">{steps.map((step,index)=><li key={step.title}>
        <label className="check-label"><input type="checkbox" checked={checked[index]} onChange={event=>{
          const value=event.target.checked
          setChecked(current=>current.map((item,i)=>i===index?value:item))
        }}/><span>{step.title}{step.estimatedMinutes&&<small className="muted">{step.estimatedMinutes} min</small>}</span></label>
      </li>)}</ol>
      <button className="primary fit" disabled={!task||!checked.some(Boolean)} onClick={saveSteps}><ListTree size={16}/> Save selected steps</button>
    </StationerySurface>}
  </div>
}
