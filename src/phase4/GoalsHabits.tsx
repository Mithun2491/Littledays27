import {playInteraction} from '../sound'
import {useState,type FormEvent} from 'react'
import {ChevronLeft,ChevronRight,Pencil,Plus} from 'lucide-react'
import {dateTitle,isEdition,localDate,shiftDate,weekDates} from '../calendar'
import {goalProgress,habitStreak,isHabitDay,type Goal,type GoalStep,type Habit} from './model'
import {StationerySurface} from '../Stationery'
import {DateInput,Meter,Remove,usePhase4} from './shared'

type StepGroup='milestones'|'weekly'
const weekDays=[['Mon',1],['Tue',2],['Wed',3],['Thu',4],['Fri',5],['Sat',6],['Sun',0]] as const
function GoalSteps({goal,group,change}:{goal:Goal;group:StepGroup;change:(patch:(goal:Goal)=>Goal)=>boolean}) {
  const [label,setLabel]=useState('')
  const [date,setDate]=useState('')
  const [edited,setEdited]=useState('')
  const [draft,setDraft]=useState<GoalStep|null>(null)
  const title=group==='milestones'?'Milestones':'Weekly targets'
  const noun=group==='milestones'?'milestone':'weekly target'
  function add(event:FormEvent) {
    event.preventDefault()
    const value=label.trim()
    if(!value)return
    if(change(current=>({...current,[group]:[...current[group],{id:crypto.randomUUID(),label:value,date,done:false}]}))) {setLabel('');setDate('')}
  }
  const steps=[...goal[group]].sort((first,second)=>(first.date||'9999').localeCompare(second.date||'9999'))
  return <section className={'goal-steps stack goal-'+group} aria-label={title}>
    <h3>{title}</h3>
    <ol className="goal-step-list">{steps.map(item=><li className="module-row" key={item.id}>
      {draft&&edited===item.id?<form className="module-editor stack" onSubmit={event=>{
        event.preventDefault()
        if(draft.label.trim()&&change(current=>({...current,[group]:current[group].map(step=>step.id===draft.id?{...draft,label:draft.label.trim(),done:step.done}:step)}))) {setDraft(null);setEdited('')}
      }}>
        <label>{noun} name<input required value={draft.label} maxLength={140} onChange={event=>setDraft({...draft,label:event.target.value})}/></label>
        <DateInput label={group==='weekly'?'Week of':'Target date'} value={draft.date} change={value=>setDraft({...draft,date:value})} required={group==='weekly'}/>
        <div className="actions"><button className="primary">Save {noun}</button><button type="button" className="secondary" onClick={()=>setDraft(null)}>Cancel</button></div>
      </form>:<>
        <div className="module-row-main"><label className="check-label"><input type="checkbox" checked={item.done} onChange={event=>{const done=event.target.checked;change(current=>({...current,[group]:current[group].map(step=>step.id===item.id?{...step,done}:step)}))}}/><span>{item.label}</span></label>
          {item.date&&<p className="module-meta">{group==='weekly'?'Week of ':''}{dateTitle(item.date,{month:'short',day:'numeric'})}</p>}</div>
        <div className="actions"><button type="button" className="icon" aria-label={'Edit '+item.label} onClick={()=>{setDraft(item);setEdited(item.id)}}><Pencil size={15}/></button>
          <Remove label={item.label} remove={()=>change(current=>({...current,[group]:current[group].filter(step=>step.id!==item.id)}))}/></div>
      </>}
    </li>)}</ol>
    <form className="module-inline" onSubmit={add}>
      <label>{noun==='milestone'?'New milestone':'New weekly target'}<input required maxLength={140} value={label} onChange={event=>setLabel(event.target.value)}/></label>
      <DateInput label={group==='weekly'?'Week of':'Target date'} value={date} change={setDate} required={group==='weekly'}/>
      <button className="secondary"><Plus size={15}/> Add {noun}</button>
    </form>
  </section>
}

export function GoalsPage() {
  const {phase,update}=usePhase4()
  const [draft,setDraft]=useState<Goal|null>(null)
  const [selected,setSelected]=useState('')
  const goal=phase.goals.find(item=>item.id===selected)??phase.goals[0]
  function changeGoal(id:string,patch:(goal:Goal)=>Goal) {
    return update(previous=>({...previous,goals:previous.goals.map(item=>item.id===id?patch(item):item)}))
  }
  function submit(event:FormEvent) {
    event.preventDefault()
    if(!draft?.title.trim())return
    const title=draft.title.trim()
    if(update(previous=>({...previous,goals:previous.goals.some(item=>item.id===draft.id)?
      previous.goals.map(item=>item.id===draft.id?{...item,title,notes:draft.notes,due:draft.due}:item):[...previous.goals,{...draft,title}]}))) {
      setSelected(draft.id)
      setDraft(null)
    }
  }
  const milestones=goal?.milestones.filter(step=>step.done).length??0
  return <div className="goal-folio">
    <div className="goal-index">
      {goal?<label>Goal<select value={goal.id} onChange={event=>{setSelected(event.target.value);setDraft(null)}}>{phase.goals.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>:
        <p className="muted">Add an annual goal, then break it into milestones and weekly targets.</p>}
      <button className="primary" onClick={()=>setDraft({id:crypto.randomUUID(),title:'',notes:'',due:'',milestones:[],weekly:[]})}><Plus size={16}/> Add goal</button>
    </div>
    <div className="stack">
      {draft&&<form className="stationery-sheet page-panel stack" onSubmit={submit}><h2>{phase.goals.some(item=>item.id===draft.id)?'Edit goal':'New goal'}</h2>
        <div className="fields"><label>Goal title<input autoFocus required maxLength={140} value={draft.title} onChange={event=>setDraft({...draft,title:event.target.value})}/></label>
          <DateInput label="Goal deadline" value={draft.due} change={value=>setDraft({...draft,due:value})}/>
          <label className="wide">Goal notes<textarea rows={3} maxLength={2000} value={draft.notes} onChange={event=>setDraft({...draft,notes:event.target.value})}/></label></div>
        <div className="actions"><button className="primary">Save goal</button><button type="button" className="secondary" onClick={()=>setDraft(null)}>Cancel</button></div>
      </form>}
      {!draft&&goal&&<StationerySurface kind="stationery-sheet" className="goal-sheet stack">
        <div className="module-heading"><div><h2>{goal.title}</h2>{goal.due&&<p className="muted">Due <time dateTime={goal.due}>{dateTitle(goal.due,{month:'long',day:'numeric'})}</time></p>}</div><div className="actions"><button className="secondary" onClick={()=>setDraft(goal)}><Pencil size={15}/> Edit goal</button>
          <Remove label={goal.title} remove={()=>update(previous=>({...previous,goals:previous.goals.filter(item=>item.id!==goal.id)}))}/></div></div>
        {goal.notes&&<p className="notes-print">{goal.notes}</p>}
        <p className="goal-milestone-count">{milestones} of {goal.milestones.length} milestones complete</p>
        <Meter label="Goal progress" value={goalProgress(goal)}>Overall step progress · {goalProgress(goal)}%</Meter>
        <GoalSteps key={goal.id+'-milestones'} goal={goal} group="milestones" change={patch=>changeGoal(goal.id,patch)}/>
        <GoalSteps key={goal.id+'-weekly'} goal={goal} group="weekly" change={patch=>changeGoal(goal.id,patch)}/>
      </StationerySurface>}
    </div>
  </div>
}

function useHabitLogs() {
  const {phase,update}=usePhase4()
  return {habits:phase.habits,log:(id:string,date:string,state:'done'|'skip'|undefined)=>{
    const saved=update(previous=>({...previous,habits:previous.habits.map(habit=>{
    if(habit.id!==id||!isHabitDay(habit,date))return habit
    const logs={...habit.logs}
    if(state)logs[date]=state
    else delete logs[date]
    return {...habit,logs}
  })}))
    if(saved&&state==='done')playInteraction('completion')
    return saved
  }}
}
export function HabitChecks({date}:{date:string}) {
  const {habits,log}=useHabitLogs()
  const active=habits.filter(habit=>isHabitDay(habit,date))
  if(!active.length)return null
  return <section className="panel page-panel"><h2>Habit tracker</h2><ul className="module-list">{active.map(habit=><li className="module-row" key={habit.id}>
    <label className="check-label"><input type="checkbox" checked={habit.logs[date]==='done'} onChange={event=>log(habit.id,date,event.target.checked?'done':undefined)}/><span>{habit.title}</span></label>
    <button className="text-button" type="button" aria-pressed={habit.logs[date]==='skip'} onClick={()=>log(habit.id,date,habit.logs[date]==='skip'?undefined:'skip')}>{habit.logs[date]==='skip'?'Skipped':'Skip'}</button>
  </li>)}</ul></section>
}

export function HabitsPage({date}:{date:string}) {
  const {habits,log}=useHabitLogs()
  const {update}=usePhase4()
  const [selected,setSelected]=useState(date)
  const [draft,setDraft]=useState<Habit|null>(null)
  const [frequency,setFrequency]=useState('Daily')
  const week=weekDates(selected)
  const month=selected.slice(0,7)
  function edit(habit?:Habit) {
    const next=habit??{id:crypto.randomUUID(),title:'',start:selected,days:[0,1,2,3,4,5,6],logs:{}}
    setDraft(next)
    setFrequency(next.days.length===7?'Daily':next.days.join(',')==='1,2,3,4,5'?'Weekdays':'Custom')
  }
  function submit(event:FormEvent) {
    event.preventDefault()
    if(!draft?.title.trim()||!draft.days.length||!isEdition(draft.start))return
    const title=draft.title.trim()
    if(update(previous=>({...previous,habits:previous.habits.some(item=>item.id===draft.id)?
      previous.habits.map(item=>item.id===draft.id?{...draft,title,logs:item.logs}:item):[...previous.habits,{...draft,title}]})))setDraft(null)
  }
  const move=(amount:number)=>{
    const boundary=amount<0?shiftDate(week[0],-1):shiftDate(week.at(-1)!,1)
    if(isEdition(boundary))setSelected(boundary)
  }
  return <div className="stack">
    <StationerySurface kind="ruled-ledger" className="page-panel stack habit-register">
      <div className="module-heading"><div><h2>Habit week</h2><p className="muted">{dateTitle(week[0],{month:'short',day:'numeric'})} – {dateTitle(week.at(-1)!,{month:'short',day:'numeric'})}</p></div>
        <div className="actions"><button className="icon bordered" aria-label="Previous habit week" disabled={!isEdition(shiftDate(week[0],-1))} onClick={()=>move(-1)}><ChevronLeft size={17}/></button>
          <button className="icon bordered" aria-label="Next habit week" disabled={!isEdition(shiftDate(week.at(-1)!,1))} onClick={()=>move(1)}><ChevronRight size={17}/></button>
          <DateInput label="Week containing" value={selected} change={value=>{if(isEdition(value))setSelected(value)}}/>
          <button className="primary" onClick={()=>edit()}><Plus size={17}/> Add habit</button></div>
      </div>
      {draft&&<form className="module-editor stack" onSubmit={submit}>
        <h2>{habits.some(item=>item.id===draft.id)?'Edit habit':'New habit'}</h2>
        <div className="fields"><label>Habit name<input autoFocus required maxLength={140} value={draft.title} onChange={event=>setDraft({...draft,title:event.target.value})}/></label>
          <DateInput label="Start date" value={draft.start} change={value=>setDraft({...draft,start:value})} required/>
          <label>Frequency<select aria-label="Habit frequency" value={frequency} onChange={event=>{
            const value=event.target.value
            setFrequency(value)
            setDraft({...draft,days:value==='Daily'?[0,1,2,3,4,5,6]:value==='Weekdays'?[1,2,3,4,5]:draft.days})
          }}><option>Daily</option><option>Weekdays</option><option>Custom</option></select></label></div>
        {frequency==='Custom'&&<div className="actions" aria-label="Habit weekdays">{weekDays.map(([label,day])=><label key={day} className="check-label">
          <input type="checkbox" checked={draft.days.includes(day)} onChange={event=>setDraft({...draft,days:event.target.checked?[...draft.days,day].sort():draft.days.filter(value=>value!==day)})}/>{label}</label>)}</div>}
        <div className="actions"><button className="primary" disabled={!draft.days.length}>Save habit</button><button type="button" className="secondary" onClick={()=>setDraft(null)}>Cancel</button></div>
      </form>}
      <div className="habit-period-note muted">Streak counts consecutive scheduled completions as of the selected day. Skipped days are recorded separately from missed days.</div>
      <label className="habit-day-selector">Habit day<select value={selected} onChange={event=>setSelected(event.target.value)}>{week.map(day=><option key={day} value={day}>{dateTitle(day)}</option>)}</select></label>
      {!habits.length&&<p className="muted">Add a habit to start logging your week.</p>}
      {habits.map(habit=><article className="habit-card" key={habit.id}>
        <div className="module-heading"><div><h3>{habit.title}</h3><p className="muted">{habitStreak(habit,selected)}-day streak · {Object.entries(habit.logs).filter(([day,status])=>day.startsWith(month)&&status==='done').length} completed in {dateTitle(selected,{month:'long'})}</p></div>
          <div className="actions"><button className="icon bordered" aria-label={'Edit '+habit.title} onClick={()=>edit(habit)}><Pencil size={16}/></button>
            <Remove label={habit.title} remove={()=>update(previous=>({...previous,habits:previous.habits.filter(item=>item.id!==habit.id)}))}/></div></div>
        <div className="habit-week" style={{gridTemplateColumns:'repeat('+week.length+',minmax(0,1fr))'}}>
          {week.map(day=>{
            const state=habit.logs[day]
            const active=isHabitDay(habit,day)
            const label=dateTitle(day,{month:'short',day:'numeric'})
            const status=!active?'Not scheduled':state==='done'?'Done':state==='skip'?'Skipped':day<localDate()?'Missed':'Pending'
            return <div className={'habit-day '+(day===selected?'habit-day-active':'')} key={day}>
              <span>{dateTitle(day,{weekday:'short',day:'numeric'})}</span>
              <strong className="habit-state" data-status={status}>{status}</strong>
              <button className="secondary" disabled={!active} aria-label={'Mark '+habit.title+' on '+label} aria-pressed={state==='done'}
                onClick={()=>log(habit.id,day,state==='done'?undefined:'done')}>{state==='done'?'Undo done':'Mark done'}</button>
              {active&&<button className="text-button" aria-label={(state==='skip'?'Clear skip for ':'Skip ')+habit.title+' on '+label}
                onClick={()=>log(habit.id,day,state==='skip'?undefined:'skip')}>{state==='skip'?'Clear':'Skip'}</button>}
            </div>
          })}
        </div>
        {Object.keys(habit.logs).some(day=>day.startsWith(month))&&<details className="module-history"><summary>{dateTitle(selected,{month:'long'})} log</summary><ul className="module-list">{Object.entries(habit.logs).filter(([day])=>day.startsWith(month)).sort(([a],[b])=>b.localeCompare(a)).map(([day,state])=><li className="module-row" key={day}><a href={'#daily-planner/'+day}>{dateTitle(day)}</a><span>{state==='done'?'Completed':'Skipped'}</span></li>)}</ul></details>}
      </article>)}
    </StationerySurface>
  </div>
}
