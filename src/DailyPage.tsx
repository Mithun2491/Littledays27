import {playInteraction} from './sound'
import {ConfirmButton} from './Interaction'
import {useState,type FormEvent} from 'react'
import {CalendarDays, Droplet, Minus, Pencil, Plus, Trash2, X} from 'lucide-react'
import {isEdition,shiftDate} from './calendar'
import {DateContext} from './DateContext'
import {StationerySurface} from './Stationery'
import {CalendarLabels,entriesFor} from './CalendarPage'
import {EventEditor,eventNames} from './EventEditor'
import {DateControls,PhotoField,PrintButton} from './PlannerUI'
import {emptyDay,usePlanner,type Day,type DayItem,type Event} from './planner-store'
import {HabitChecks} from './phase4/GoalsHabits'
import {moodOptions,setTaskDone,taskDone,taskOccurs} from './phase4/model'
import {ExplainDay} from './AssistantTools'

const stickers=['🌷','⭐','🌿','☕','📚','🌙','🐈','💌','🎈','🦋']
const hours=Array.from({length:24},(_,index)=>String(index).padStart(2,'0')+':00')

function DayChecklist({title,singular,items,add,update,remove}:{title:string;singular:string;items:DayItem[];add:(label:string)=>boolean;update:(id:string,change:Partial<DayItem>)=>boolean;remove:(id:string)=>void}) {
  const [draft,setDraft]=useState('')
  const [edited,setEdited]=useState('')
  const [text,setText]=useState('')
  function submit(event:FormEvent) {
    event.preventDefault()
    if(draft.trim()&&add(draft.trim())) setDraft('')
  }
  return <StationerySurface kind="ruled-ledger" className="page-panel day-checklist">
    <h2>{title}</h2>
    {!items.length&&<p className="muted">Nothing added yet.</p>}
    <ul>{items.map(item=><li key={item.id}>
      {edited===item.id?<form className="inline-add no-print" onSubmit={event=>{event.preventDefault();if(text.trim()&&update(item.id,{label:text.trim()}))setEdited('')}}>
        <input autoFocus aria-label={'Edit '+singular+' name'} required maxLength={140} value={text} onChange={event=>setText(event.target.value)}/>
        <button className="primary">Save</button><button type="button" className="icon bordered" aria-label="Cancel edit" onClick={()=>setEdited('')}><X size={16}/></button>
      </form>:<>
        <label className="check-label"><input type="checkbox" checked={item.done} onChange={event=>{const done=event.target.checked;if(update(item.id,{done})&&done)playInteraction('completion')}}/><span className={item.done?'checked-item':''}>{item.label}</span></label>
        <div className="actions no-print"><button className="icon" aria-label={'Edit '+item.label} onClick={()=>{setEdited(item.id);setText(item.label)}}><Pencil size={15}/></button><ConfirmButton className="icon" aria-label={'Remove '+item.label} title={'Remove '+item.label+'?'} description="This removes the item from this date. Other occurrences are kept." confirmLabel="Remove from this day" onConfirm={()=>remove(item.id)}><Trash2 size={15}/></ConfirmButton></div>
      </>}
    </li>)}</ul>
    <form className="inline-add no-print" onSubmit={submit}><input aria-label={'New '+singular} placeholder={'Add a '+singular} required maxLength={140} value={draft} onChange={event=>setDraft(event.target.value)}/><button className="icon bordered" aria-label={'Add '+singular}><Plus size={18}/></button></form>
  </StationerySurface>
}

export function DailyPage({date,change}:{date:string;change:(date:string)=>void}) {
  const {data,save}=usePlanner()
  const [expanded,setExpanded]=useState(false)
  const [mode,setMode]=useState<'Plan'|'Reflect'>('Plan')
  const [eventEditor,setEventEditor]=useState<Event|'new'|null>(null)
  const day=data.days[date]??emptyDay
  const events=entriesFor(date,data.events,data.contacts)
  const dateBefore=shiftDate(date,-1)
  const dateAfter=shiftDate(date,1)
  const setDay=(mutate:(current:Day)=>Day)=>save(previous=>({...previous,days:{...previous.days,[date]:mutate(previous.days[date]??emptyDay)}}))
  const newItem=(label:string):DayItem=>({id:crypto.randomUUID(),label,done:false})
  const dailyList=(key:'priorities'|'habits',title:string,singular:string)=><DayChecklist title={title} singular={singular} items={day[key]}
    add={label=>setDay(current=>({...current,[key]:[...current[key],newItem(label)]}))}
    update={(id,patch)=>setDay(current=>({...current,[key]:current[key].map(item=>item.id===id?{...item,...patch}:item)}))}
    remove={id=>setDay(current=>({...current,[key]:current[key].filter(item=>item.id!==id)}))}/>
  const timeline=[
    ...hours.map(time=>({key:time,time,event:null,task:null})),
    ...events.flatMap(item=>item.event?[{key:item.key,time:item.event.time,event:item.event,task:null}]:[]),
    ...data.tasks.flatMap(task=>task.scheduledTime&&taskOccurs(task,date)?[{key:'task-'+task.id,time:task.scheduledTime,event:null,task}]:[]),
  ].sort((first,second)=>first.time.localeCompare(second.time))
  const showingHour=(time:string)=>expanded||Boolean(day.schedule[time])||(time>='06:00'&&time<='21:00')
  const eventRow=(event:Event)=><div className="event-row" key={event.id}>
            <div><strong>{event.title}</strong><p className="muted">{eventNames[event.kind]}{event.time?' · '+event.time+' IST':''}{event.repeat!=='none'?' · Repeats '+event.repeat:''}{event.reminder!==''?' · Reminder '+(event.reminder==='0'?'at start':event.reminder+' min before'):''}</p></div>
            <div className="actions no-print"><button className="icon" aria-label={'Edit '+event.title} onClick={()=>setEventEditor(event)}><Pencil size={16}/></button><ConfirmButton className="icon" aria-label={'Delete '+event.title} title={'Delete '+event.title+'?'}
              description={event.repeat==='none'?'This removes the entry from the planner.':'This deletes the entire recurring series, including all occurrences.'}
              confirmLabel={event.repeat==='none'?'Delete entry':'Delete series'} onConfirm={()=>{
                if(!save(previous=>({...previous,events:previous.events.filter(item=>item.id!==event.id)})))return false
                if(eventEditor!=='new'&&eventEditor?.id===event.id)setEventEditor(null)
                return true
              }}><Trash2 size={16}/></ConfirmButton></div>
          </div>
  return <div className="daily-page stack">
    <section className="stationery-sheet daily-masthead">
      <DateContext date={date}/>
      <div className="actions no-print"><DateControls date={date} change={change} previous={isEdition(dateBefore)?dateBefore:null} next={isEdition(dateAfter)?dateAfter:null}/>
        <a className="secondary" href={'#calendar/'+date}><CalendarDays size={16}/> Calendar</a><PrintButton/></div>
    </section>
    <div className="segments daily-modes no-print" aria-label="Daily planner sections">
      {(['Plan','Reflect'] as const).map(item=><button key={item} aria-controls={'daily-'+item.toLowerCase()} aria-pressed={mode===item} onClick={()=>setMode(item)}>{item}</button>)}
    </div>
    <div className={'daily-layout daily-mode-'+mode.toLowerCase()}>
      <div className="stack daily-plan" id="daily-plan">
        {dailyList('priorities','Priorities','priority')}
        <StationerySurface kind="agenda-sheet" className="page-panel daily-timeline" aria-labelledby="daily-timeline-heading">
          <div className="panel-head"><h2 id="daily-timeline-heading">Day timeline</h2><button className="icon bordered no-print" aria-label="Add event" onClick={()=>setEventEditor('new')}><Plus size={19}/></button></div>
          <ExplainDay date={date}/>
          {eventEditor&&<EventEditor key={eventEditor==='new'?'new':eventEditor.id} date={date} event={eventEditor==='new'?undefined:eventEditor} onClose={()=>setEventEditor(null)}/>}
          <CalendarLabels items={events.filter(item=>!item.event)} labeled/>
          <ol className={'timeline-entries '+(expanded?'timeline-expanded':'')}>
            {timeline.map(({key,time,event,task})=>event?<li key={key} className="timeline-entry">
              <span className="timeline-time">{time?<time dateTime={time}>{time}</time>:'Anytime'}</span>{eventRow(event)}
            </li>:task?<li key={key} className="timeline-entry">
              <time className="timeline-time" dateTime={time}>{time}</time><div><strong>{task.label}</strong>{task.estimatedMinutes&&<p className="muted">{task.estimatedMinutes} min</p>}</div>
            </li>:showingHour(time)&&<li key={key} className={'timeline-entry timeline-hour '+(day.schedule[time]?'':'timeline-empty')}>
              <label className="no-print"><time dateTime={time}>{time}</time><input aria-label={'Schedule at '+time} maxLength={160} value={day.schedule[time]??''} onChange={input=>{const value=input.target.value;setDay(current=>({...current,schedule:{...current.schedule,[time]:value}}))}}/></label>
              {day.schedule[time]&&<p className="print-only">{time} · {day.schedule[time]}</p>}
            </li>)}
          </ol>
          <button className="text-button no-print timeline-expand" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Hide empty hours':'Show all hours'}</button>
        </StationerySurface>
        <DayChecklist title="Daily tasks" singular="task" items={data.tasks.filter(task=>taskOccurs(task,date)).map(task=>({...task,done:taskDone(task,date)}))}
          add={label=>save(previous=>({...previous,tasks:[...previous.tasks,{...newItem(label),date}]}))}
          update={(id,patch)=>save(previous=>({...previous,tasks:previous.tasks.map(item=>item.id===id?
            patch.done!==undefined?setTaskDone(item,date,patch.done):{...item,label:patch.label??item.label}:item)}))}
          remove={id=>save(previous=>({...previous,tasks:previous.tasks.flatMap(item=>item.id!==id?[item]:
            item.repeat&&item.repeat!=='none'?[{...item,excludedDates:[...new Set([...(item.excludedDates??[]),date])]}]:[])}))}/>
      </div>
      <div className="stack daily-reflect" id="daily-reflect">
        <section className="stationery-sheet page-panel">
          <h2>Notes</h2>
          <textarea className="daily-notes no-print" aria-label="Daily notes" rows={5} maxLength={12000} placeholder="Write a note for this day…" value={day.notes} onChange={event=>{const notes=event.target.value;setDay(current=>({...current,notes}))}}/>
          <p className="notes-print print-only">{day.notes}</p>
        </section>
        <section className="stationery-sheet page-panel">
          <h2>Photos and stickers</h2>
          <div className="daily-photos">{day.photos.map((photo,index)=><figure key={photo.id}><img src={photo.src} alt={'Daily photo '+(index+1)}/><ConfirmButton className="icon bordered no-print" aria-label={'Remove daily photo '+(index+1)} title="Remove daily photo?" description="This removes the photo from this date." confirmLabel="Remove photo" onConfirm={()=>setDay(current=>({...current,photos:current.photos.filter(item=>item.id!==photo.id)}))}><X size={14}/></ConfirmButton></figure>)}</div>
          <div className="no-print"><PhotoField label="Add daily photo" photo="" onChange={src=>{if(src)setDay(current=>({...current,photos:[...current.photos,{id:crypto.randomUUID(),src}]}))}}/></div>
          <div className="placed-stickers">{day.stickers.map((sticker,index)=><span key={sticker.id}>{sticker.src?<img src={sticker.src} alt={sticker.label??'Sticker'}/>:sticker.symbol}<ConfirmButton className="icon no-print" aria-label={'Remove sticker '+(index+1)} title="Remove placed sticker?" description="The sticker is removed from this page. The library copy is kept." confirmLabel="Remove sticker" onConfirm={()=>setDay(current=>({...current,stickers:current.stickers.filter(item=>item.id!==sticker.id)}))}><X size={13}/></ConfirmButton></span>)}</div>
          <div className="sticker-palette no-print" aria-label="Add a sticker">{stickers.map(symbol=><button className="icon bordered" key={symbol} aria-label={'Add sticker '+symbol} onClick={()=>setDay(current=>({...current,stickers:[...current.stickers,{id:crypto.randomUUID(),symbol}]}))}>{symbol}</button>)}</div>
          <div className="actions module-link no-print"><a className="text-button" href={'#stickers/'+date}>Sticker library</a><a className="text-button" href={'#memories/'+date}>Open memories</a></div>
        </section>
        <div className="daily-recurring"><HabitChecks date={date}/></div>
        {dailyList('habits','One-off checks for this date','habit')}
        <section className="stationery-sheet page-panel">
          <h2>Water and mood</h2>
          <div className="water-controls"><Droplet size={19}/><strong>{day.water} {day.water===1?'glass':'glasses'}</strong>
            <button className="icon bordered no-print" aria-label="Remove water glass" disabled={!day.water} onClick={()=>setDay(current=>({...current,water:Math.max(0,current.water-1)}))}><Minus size={17}/></button>
            <button className="icon bordered no-print" aria-label="Add water glass" onClick={()=>setDay(current=>({...current,water:current.water+1}))}><Plus size={17}/></button></div>
          <div className="mood-options no-print" aria-label="Mood">{moodOptions.map(([symbol,label])=><button key={label} aria-pressed={day.mood===label} onClick={()=>setDay(current=>({...current,mood:current.mood===label?'':label}))}><span aria-hidden="true">{symbol}</span>{label}</button>)}</div>
          {day.mood&&<p className="print-only">Mood: {day.mood}</p>}
        </section>
      </div>
    </div>
  </div>
}
