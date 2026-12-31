import {useEffect,useState,type FormEvent} from 'react'
import {Bell, X} from 'lucide-react'
import {firstDate,isEdition,lastDate,localDate,occurs} from './calendar'
import {usePlanner,type Event,type Recurrence} from './planner-store'

const repeats:Record<Recurrence,string>={none:'Does not repeat',daily:'Daily',weekly:'Weekly',monthly:'Monthly',yearly:'Yearly'}
export const eventNames={event:'Event',appointment:'Appointment',reminder:'Reminder'} as const
export function EventEditor({date,event,onClose}:{date:string;event?:Event;onClose:()=>void}) {
  const {save}=usePlanner()
  const [draft,setDraft]=useState<Event>(event??{id:crypto.randomUUID(),date,title:'',time:'',kind:'event',repeat:'none',until:'',reminder:''})
  function submit(form:FormEvent) {
    form.preventDefault()
    if(!draft.title.trim()||!isEdition(draft.date)||(draft.repeat!=='none'&&draft.until&&(!isEdition(draft.until)||draft.until<draft.date))) return
    const next={...draft,title:draft.title.trim(),until:draft.repeat==='none'?'':draft.until,reminder:draft.time&&draft.kind!=='reminder'?draft.reminder:''}
    if(save(previous=>({...previous,events:previous.events.some(item=>item.id===next.id)?previous.events.map(item=>item.id===next.id?next:item):[...previous.events,next]}))) onClose()
  }
  return <form className="event-editor stack no-print" onSubmit={submit}>
    <div className="panel-head"><h3>{event?'Edit '+(event.repeat==='none'?'event':'series'):'New calendar entry'}</h3><button className="icon bordered" type="button" aria-label="Close event editor" onClick={onClose}><X size={16}/></button></div>
    <div className="fields">
      <label>Event title<input autoFocus required maxLength={140} value={draft.title} onChange={input=>setDraft({...draft,title:input.target.value})}/></label>
      <label>Type<select value={draft.kind} onChange={input=>setDraft({...draft,kind:input.target.value as Event['kind']})}>{Object.entries(eventNames).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label>Event date<input required type="date" min={firstDate} max={lastDate} value={draft.date} onChange={input=>setDraft({...draft,date:input.target.value})}/></label>
      <label>Time (IST)<input type="time" required={draft.kind==='reminder'} value={draft.time} onChange={input=>setDraft({...draft,time:input.target.value})}/></label>
      <label>Repeat<select value={draft.repeat} onChange={input=>setDraft({...draft,repeat:input.target.value as Recurrence})}>{Object.entries(repeats).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      {draft.repeat!=='none'&&<label>Repeat until<input type="date" min={draft.date} max={lastDate} value={draft.until} onChange={input=>setDraft({...draft,until:input.target.value})}/></label>}
      {draft.kind!=='reminder'&&<label>Reminder<select disabled={!draft.time} value={draft.reminder} onChange={input=>setDraft({...draft,reminder:input.target.value})}><option value="">No reminder</option><option value="0">At event time</option><option value="5">5 minutes before</option><option value="15">15 minutes before</option><option value="60">1 hour before</option></select></label>}
    </div>
    <div className="actions"><button className="primary">Save entry</button><button className="secondary" type="button" onClick={onClose}>Cancel</button></div>
  </form>
}
export function ReminderBanner() {
  const {data,save}=usePlanner()
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    const interval=window.setInterval(()=>setNow(Date.now()),15000)
    return ()=>window.clearInterval(interval)
  },[])
  const date=localDate(new Date(now))
  if(!isEdition(date)) return null
  const tomorrow=localDate(new Date(now+86400000))
  const upcoming=[date,tomorrow].filter(isEdition).flatMap(occurrence=>data.events.filter(event=>
    event.time&&(event.kind==='reminder'||event.reminder!=='')&&occurs(occurrence,event)
  ).map(event=>({event,occurrence,key:event.id+':'+occurrence+':'+event.time+':'+event.reminder})))
  const due=upcoming.filter(({event,occurrence,key})=>now>=Date.parse(occurrence+'T'+event.time+':00+05:30')-Number(event.reminder||0)*60000&&!data.dismissed.includes(key))
  if(!due.length) return null
  return <section className="reminder-banner no-print" aria-label="Due reminders">{due.map(({event,occurrence,key})=><div key={key} role="status"><Bell size={16}/><a href={'#daily-planner/'+occurrence}>{event.title} · {event.time} IST</a><button className="icon" aria-label={'Dismiss reminder for '+event.title} onClick={()=>save(previous=>({...previous,dismissed:[...previous.dismissed,key]}))}><X size={16}/></button></div>)}</section>
}
