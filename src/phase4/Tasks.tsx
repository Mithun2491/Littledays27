import {playInteraction} from '../sound'
import {ConfirmButton,EmptyState,FieldError} from '../Interaction'
import {useId,useLayoutEffect,useRef,useState,type FormEvent,type ReactNode} from 'react'
import {ArrowUpRight,CalendarDays,Check,Pencil,Plus,Trash2,X} from 'lucide-react'
import {FeedbackFade} from '../feedback/FeedbackFade'
import {dateTitle,isEdition,lastDate,shiftDate,weekDates} from '../calendar'
import {usePlanner,type Task} from '../planner-store'
import {plannerDate,priorities,repeats,setTaskDone,taskDone,taskOccurs} from './model'
import {DateInput,Meter,Remove} from './shared'
import {Art} from '../Art'
import {StationerySurface} from '../Stationery'

const repeatLabels={none:'Does not repeat',daily:'Daily',weekly:'Weekly',monthly:'Monthly',yearly:'Yearly'} as const
const taskMime='application/x-little-days-task'
function TaskDialog({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null)
  const titleId=useId()
  useLayoutEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog ref={ref} className="stationery-sheet task-editor-dialog no-print" aria-labelledby={titleId} onCancel={event=>{event.preventDefault();close()}}>
    <div className="module-heading"><h2 id={titleId}>{title}</h2><button type="button" className="icon bordered" aria-label="Close task editor" onClick={close}><X size={16}/></button></div>
    {children}
  </dialog>
}
export function taskOccurrence(task:Task,date:string) {
  if(!task.date||!task.repeat||task.repeat==='none')return task.date||date
  const start=task.date>date?task.date:date
  const end=task.until||lastDate
  for(let cursor=start;cursor<=end;cursor=shiftDate(cursor,1))if(taskOccurs(task,cursor))return cursor
  for(let cursor=date>end?end:date;cursor>=task.date;cursor=shiftDate(cursor,-1))if(taskOccurs(task,cursor))return cursor
  return task.date
}
export function useTasks() {
  const {data,save}=usePlanner()
  return {tasks:data.tasks,
    upsert:(task:Task)=>save(previous=>({...previous,tasks:previous.tasks.some(item=>item.id===task.id)?
      previous.tasks.map(item=>item.id===task.id?task:item):[...previous.tasks,task]})),
    change:(id:string,update:(task:Task)=>Task)=>save(previous=>({...previous,tasks:previous.tasks.map(task=>task.id===id?update(task):task)})),
    remove:(id:string)=>save(previous=>({...previous,tasks:previous.tasks.filter(task=>task.id!==id)})),
  }
}
export function DashboardTasks({showForm,setShowForm,date}:{showForm:boolean;setShowForm:(open:boolean)=>void;date:string}) {
  const {tasks,upsert,change,remove}=useTasks()
  const [draft,setDraft]=useState('')
  const active=tasks.filter(task=>!task.date||taskOccurs(task,date))
  const completed=active.filter(task=>taskDone(task,date)).length
  const displayed=active.slice(0,5)
  function submit(event:FormEvent) {
    event.preventDefault()
    if(draft.trim()&&upsert({id:crypto.randomUUID(),label:draft.trim(),done:false,date:''})) {setDraft('');setShowForm(false)}
  }
  return <section className="checklist">
    <div className="leaf-heading">
      <div className="leaf-title"><Art sprite={0}/><h2 className="section-title">Checklist</h2></div>
      <button className="icon bordered" aria-label="Add a task" aria-haspopup="dialog" onClick={()=>setShowForm(true)}><Plus size={19}/></button></div>
    {showForm&&<TaskDialog title="Add a task" close={()=>setShowForm(false)}><form className="stack" onSubmit={submit}><label>Task name<input autoFocus value={draft} onChange={event=>setDraft(event.target.value)} maxLength={140} required placeholder="What needs doing?"/></label><div className="actions"><button className="primary">Add</button><button type="button" className="secondary" onClick={()=>setShowForm(false)}>Cancel</button></div></form></TaskDialog>}
    <ul className="task-cards">{displayed.map(task=>{
      const done=taskDone(task,date)
      return <li className="task-card" key={task.id}><label className={done?'done':''}><input type="checkbox" checked={done} onChange={event=>{const checked=event.target.checked;if(change(task.id,item=>setTaskDone(item,date,checked))&&checked)playInteraction('completion')}}/><span className="checkmark"><Check size={13}/></span><span>{task.label}</span></label>
        {!task.date&&<ConfirmButton className="icon delete" aria-label={'Delete '+task.label} title={'Delete '+task.label+'?'} description="This removes the task from the planner." confirmLabel="Delete task" onConfirm={()=>remove(task.id)}><Trash2 size={15}/></ConfirmButton>}</li>
    })}</ul>
    {active.length>0?<div className="checklist-footer"><div className="progress" role="progressbar" aria-label="Checklist completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(completed/active.length*100)}><span style={{width:completed/active.length*100+'%'}}/></div><span>{completed}/{active.length}</span></div>:<p className="muted">No tasks</p>}
    <a className="text-button module-link" href="#tasks">All tasks <ArrowUpRight size={13}/></a>
  </section>
}

export function ScheduledTaskSummary({date}:{date:string}) {
  const {tasks,change}=useTasks()
  const scheduled=tasks.filter(task=>task.date&&!taskOccurs(task,date)).map(task=>({task,occurrence:taskOccurrence(task,date)}))
    .sort((a,b)=>a.occurrence.localeCompare(b.occurrence)).slice(0,6)
  if(!scheduled.length)return null
  return <div className="section-break">
    <h3>Coming up</h3>
    {scheduled.map(({task,occurrence})=>{
      const done=taskDone(task,occurrence)
      return <div className="agenda-line task-card" key={task.id}>
        <span className="time">{dateTitle(occurrence,{month:'short',day:'numeric'})}</span>
        <label className={done?'done':''}><input type="checkbox" checked={done} onChange={event=>{
          const next=event.target.checked
          change(task.id,item=>setTaskDone(item,occurrence,next))
        }}/><span>{task.label}</span></label>
        <a className="text-button" href={'#daily-planner/'+occurrence} aria-label={'Open '+dateTitle(occurrence,{month:'long',day:'numeric'})+' plan for '+task.label}>{dateTitle(occurrence,{month:'short',day:'numeric'})} <ArrowUpRight size={13}/></a>
      </div>
    })}
  </div>
}

type Filter='All'|'Open'|'Completed'
export function TasksPage({date}:{date:string}) {
  const {tasks,upsert,change,remove}=useTasks()
  const [draft,setDraft]=useState<Task|null>(null)
  const [filter,setFilter]=useState<Filter>('All')
  const [category,setCategory]=useState('')
  const [priority,setPriority]=useState('')
  const [query,setQuery]=useState('')
  const [week,setWeek]=useState(date)
  const [laneDate,setLaneDate]=useState(date)
  const [moving,setMoving]=useState<{id:string;date:string}|null>(null)
  const moveDialog=useRef<HTMLDialogElement>(null)
  const moveOpen=moving!==null
  useLayoutEffect(()=>{
    if(!moveOpen) return
    const dialog=moveDialog.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[moveOpen])
  const lanes=['',...weekDates(week)]
  const [board,setBoard]=useState(false)
  const [editError,setEditError]=useState('')
  const [addedUrgent,setAddedUrgent]=useState('')
  const [dragOver,setDragOver]=useState<string|null>(null)
  const categories=[...new Set(tasks.map(task=>task.category).filter(Boolean))].sort()
  function updateDraft(patch:Partial<Task>) {setDraft(previous=>previous?{...previous,...patch}:null);setEditError('')}
  function edit(task?:Task) {setDraft(task??{id:crypto.randomUUID(),date:'',label:'',done:false});setEditError('')}
  function submit(event:FormEvent) {
    event.preventDefault()
    if(!draft?.label.trim())return
    if(draft.until&&draft.until<draft.date) {setEditError('End recurrence on or after its first scheduled date.');return}
    const repeat=draft.date?draft.repeat??'none':'none'
    const label=draft.label.trim()
    const newUrgent=draft.priority==='High'&&repeat==='none'&&!tasks.some(task=>task.id===draft.id)
    if(upsert({...draft,label,category:draft.category?.trim(),repeat,until:repeat==='none'?'':draft.until})) {
      setAddedUrgent(newUrgent?draft.id:'')
      setDraft(null)
    }
  }
  function schedule(id:string,nextDate:string) {
    change(id,task=>{
      if(!nextDate)return {...task,date:'',scheduledTime:undefined,repeat:'none',until:''}
      return {...task,date:nextDate,until:task.until&&task.until<nextDate?nextDate:task.until}
    })
  }
  const matches=(task:Task,occurrence:string)=>{
    const completed=taskDone(task,occurrence)
    return (!category||task.category===category)&&(!priority||(task.priority??'Normal')===priority)
      &&(!query||[task.label,task.category].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
      &&(filter==='All'||completed===(filter==='Completed'))
  }
  function taskRow(task:Task,occurrence:string,compact=false) {
    const completed=taskDone(task,occurrence)
    const parent=task.parentTaskId?tasks.find(item=>item.id===task.parentTaskId):undefined
    return <li className="module-row task-row task-card" key={task.id} draggable onDragStart={event=>{event.dataTransfer.setData(taskMime,task.id);event.dataTransfer.effectAllowed='move'}}>
      <div className="module-row-main"><label className="check-label"><input type="checkbox" checked={completed} onChange={event=>{const done=event.target.checked;if(change(task.id,item=>setTaskDone(item,occurrence,done))&&done)playInteraction('completion')}}/>
        <span className={completed?'checked-item':''}>{task.label}</span></label>
        <div className="module-meta">{[parent?'Step of '+parent.label:'',task.estimatedMinutes?task.estimatedMinutes+' min':'',task.priority&&task.priority!=='Normal'?task.priority+' priority':'',task.category,task.date&&!compact?'Scheduled '+dateTitle(occurrence,{month:'short',day:'numeric'}):'',task.deadline?'Due '+dateTitle(task.deadline,{month:'short',day:'numeric'}):'',task.repeat&&task.repeat!=='none'?repeatLabels[task.repeat]:''].filter(Boolean).join(' · ')}</div>
      </div>
      <div className="actions">{task.date&&!compact&&<a className="icon bordered" aria-label={'Open daily plan for '+task.label} href={'#daily-planner/'+occurrence}><ArrowUpRight size={15}/></a>}
        <button className="secondary task-move" type="button" aria-haspopup="dialog" aria-label={'Move '+task.label} onClick={()=>setMoving({id:task.id,date:task.date})}><CalendarDays size={15}/>Move</button>
        <button className="icon bordered" type="button" aria-label={'Edit '+task.label} onClick={()=>edit(task)}><Pencil size={15}/></button>
        {!compact&&<Remove label={task.label} remove={()=>remove(task.id)}/>}
      </div>
    </li>
  }
  const displayed=tasks.filter(task=>matches(task,taskOccurrence(task,date)))
  return <div className="stack">
    <StationerySurface kind="ruled-ledger" className="page-panel stack tasks-workbench">
      <div className="module-heading"><div className="segments" aria-label="Task view">
        <button aria-pressed={!board} onClick={()=>setBoard(false)}>List</button><button aria-pressed={board} onClick={()=>setBoard(true)}>Week board</button></div>
        <button className="primary" aria-haspopup="dialog" onClick={()=>edit()}><Plus size={17}/> Add task</button></div>
      {tasks.some(task=>task.id===addedUrgent&&task.priority==='High'&&!task.done)&&
        <a className="secondary fit" href={'#ai-assistant/'+date+'/'+addedUrgent}>Re-shuffle today <ArrowUpRight size={15}/></a>}
      <div className="module-filters">
        <label>Search tasks<input type="search" value={query} onChange={event=>setQuery(event.target.value)}/></label>
        <label>Status<select aria-label="Task status" value={filter} onChange={event=>setFilter(event.target.value as Filter)}>{['All','Open','Completed'].map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Priority<select aria-label="Filter priority" value={priority} onChange={event=>setPriority(event.target.value)}><option value="">All priorities</option>{priorities.map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Category<select aria-label="Filter task category" value={category} onChange={event=>setCategory(event.target.value)}><option value="">All categories</option>{categories.map(value=><option key={value}>{value}</option>)}</select></label>
        {board&&<DateInput label="Week containing" value={week} change={value=>{if(isEdition(value)){setWeek(value);setLaneDate(value)}}}/>}
      </div>
      {draft&&<TaskDialog title={tasks.some(task=>task.id===draft.id)?'Edit task':'New task'} close={()=>setDraft(null)}><form className="stack" onSubmit={submit}>
        <div className="fields">
          <label>Task name<input autoFocus required maxLength={140} value={draft.label} onChange={event=>updateDraft({label:event.target.value})}/></label>
          <label>Category<input maxLength={80} value={draft.category??''} onChange={event=>updateDraft({category:event.target.value})}/></label>
          <label>Priority<select aria-label="Task priority" value={draft.priority??'Normal'} onChange={event=>updateDraft({priority:event.target.value as Task['priority']})}>{priorities.map(value=><option key={value}>{value}</option>)}</select></label>
          <DateInput label="Scheduled date" value={draft.date} change={value=>updateDraft({date:value})}/>
          <DateInput label="Deadline" value={draft.deadline??''} change={value=>updateDraft({deadline:value})}/>
          <label>Repeat<select aria-label="Task recurrence" value={draft.date?draft.repeat??'none':'none'} disabled={!draft.date} onChange={event=>updateDraft({repeat:event.target.value as Task['repeat']})}>{repeats.map(value=><option key={value} value={value}>{repeatLabels[value]}</option>)}</select></label>
          {draft.date&&draft.repeat&&draft.repeat!=='none'&&<DateInput label="Repeat until" value={draft.until??''} change={value=>updateDraft({until:value})}/>}
        </div>
        {editError&&<FieldError>{editError}</FieldError>}
        <div className="actions"><button className="primary">Save task</button><button type="button" className="secondary" onClick={()=>setDraft(null)}>Cancel</button></div>
      </form></TaskDialog>}
      {moving&&<dialog ref={moveDialog} className="stationery-sheet task-move-dialog no-print" aria-labelledby="move-task-heading" onCancel={event=>{event.preventDefault();setMoving(null)}}>
      <form className="stack" onSubmit={event=>{
        event.preventDefault()
        if(moving.date&&!isEdition(moving.date)) return
        schedule(moving.id,moving.date)
        if(moving.date) setWeek(moving.date)
        setLaneDate(moving.date)
        const movedTask=tasks.find(task=>task.id===moving.id)
        setMoving(null)
        requestAnimationFrame(()=>Array.from(document.querySelectorAll<HTMLButtonElement>('.task-move')).find(button=>button.getAttribute('aria-label')==='Move '+movedTask?.label&&button.getClientRects().length)?.focus())
      }}>
        <FeedbackFade><h2 id="move-task-heading">Move task</h2></FeedbackFade>
        <DateInput label="Move task to date" value={moving.date} change={value=>setMoving({...moving,date:value})}/>
        <div className="actions">
        <button className="primary">Move task</button>
        <button type="button" className="secondary" onClick={()=>setMoving({...moving,date:''})}>Clear date</button>
        <button type="button" className="secondary" onClick={()=>setMoving(null)}>Cancel</button>
        </div>
      </form></dialog>}
      {board?<><label className="task-day-picker">Board day<select value={laneDate} onChange={event=>setLaneDate(event.target.value)}>{lanes.map(lane=><option key={lane} value={lane}>{lane?dateTitle(lane,{weekday:'short',month:'short',day:'numeric'}):'Inbox'}</option>)}</select></label>
      <div className="task-board tasks-week-strip">{lanes.map(lane=>{
        const items=tasks.filter(task=>(lane?taskOccurs(task,lane):!task.date)&&matches(task,lane||date))
        return <section key={lane} className={'task-lane '+(dragOver===lane?'drag-over ':'')+(laneDate===lane?'task-lane-active':'')} aria-label={lane?dateTitle(lane):'Inbox'} onDragOver={event=>{
          if(event.dataTransfer.types.includes(taskMime)){event.preventDefault();setDragOver(lane)}
        }} onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setDragOver(null)}} onDrop={event=>{
          event.preventDefault();setDragOver(null);const id=event.dataTransfer.getData(taskMime)
          if(id&&tasks.some(task=>task.id===id))schedule(id,lane)
        }}><h3>{lane?dateTitle(lane,{weekday:'short',day:'numeric'}):'Inbox'}</h3>{items.length?<ul>{items.map(task=>taskRow(task,lane||date,true))}</ul>:<p className="muted">No tasks</p>}</section>
      })}</div></>:<>{displayed.length?<ul className="module-list task-cards">{displayed.map(task=>taskRow(task,taskOccurrence(task,date)))}</ul>:<EmptyState>No tasks match this view.</EmptyState>}
        <Meter label="Task completion" value={displayed.length?displayed.filter(task=>taskDone(task,taskOccurrence(task,date))).length/displayed.length*100:0}/></>}
    </StationerySurface>
  </div>
}
