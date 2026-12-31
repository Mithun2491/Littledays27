import {StationerySurface} from './Stationery'
import {useLayoutEffect,useMemo,useState,type CSSProperties} from 'react'
import {ArrowUpRight, CalendarDays} from 'lucide-react'
import {dateOf,dateTitle,dayOfWeek,isEdition,monthDays,monthOf,months,occurs,shiftDate,tamilLabel,todayInEdition,weekDates} from './calendar'
import {defaultAccents,occasions} from './calendar-data'
import {usePlanner, type Contact, type Event} from './planner-store'
import {DateControls,PrintButton} from './PlannerUI'
import {EventEditor} from './EventEditor'
import {taskDone,taskOccurs} from './phase4/model'
import {DateContext} from './DateContext'
import './date-spread.css'

const kinds={holiday:'Government holiday',bank:'Bank closure',observance:'Cultural observance',birthday:'Birthday',event:'Event',appointment:'Appointment',reminder:'Reminder',task:'Task'} as const
type Kind=keyof typeof kinds
export type CalendarEntry={key:string; kind:Kind; label:string; event?:Event}
export function entriesFor(date:string,events:Event[],contacts:Contact[]):CalendarEntry[] {
  return [
    ...occasions(date).map(({kind,label})=>({key:label,kind,label})),
    ...contacts.filter(item=>Boolean(item.fields.birthday)&&item.fields.birthday.slice(5)===date.slice(5)).map(contact=>({key:contact.id,kind:'birthday' as const,label:contact.name+'’s birthday'})),
    ...events.filter(event=>occurs(date,event)).sort((a,b)=>a.time.localeCompare(b.time)).map(event=>({key:event.id,kind:event.kind,label:(event.time?event.time+' · ':'')+event.title,event})),
  ]
}
export function CalendarLabels({items,labeled=false}:{items:CalendarEntry[];labeled?:boolean}) {
  return <ul className="calendar-labels">{items.map(item=><li data-kind={item.kind} key={item.key}><span className="cal-mark"/><span><span className={labeled?"agenda-kind":"sr-only"}>{kinds[item.kind]}: </span>{item.label}</span></li>)}</ul>
}
const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const views=['Year','Month','Week','Day'] as const
type View=typeof views[number]
type Filter='all'|'appointments'|'tasks'
const calendarVisit:{date:string;view:View;filter:Filter;scroll:number}={date:'',view:'Month',filter:'all',scroll:0}
export function lastCalendarDate() {return calendarVisit.date}

export function CalendarPage({date,change}:{date:string;change:(date:string)=>void}) {
  const {data,save}=usePlanner()
  const [view,setView]=useState(calendarVisit.view)
  const [filter,setFilter]=useState(calendarVisit.filter)
  const [add,setAdd]=useState(false)
  const month=monthOf(date)
  const week=weekDates(date)
  const color=data.monthAccents[month]??defaultAccents[month]
  const entries=useMemo(()=>{
    const result=new Map<string,CalendarEntry[]>()
    for(let index=0;index<12;index++) for(const day of monthDays(index)) if(day!==null) {
      const key=dateOf(index,day)
      result.set(key,[...entriesFor(key,data.events,data.contacts),...data.tasks.flatMap(task=>{
        const scheduled=taskOccurs(task,key)
        const deadline=task.deadline===key
        if(!scheduled&&!deadline)return []
        const done=taskDone(task,scheduled?key:task.date||key)
        return [{key:task.id,kind:'task' as const,label:(done?'✓ ':'')+(deadline?'Due: ':'')+task.label}]
      })])
    }
    return result
  },[data.events,data.contacts,data.tasks])

  useLayoutEffect(()=>{
    const scroll=calendarVisit.scroll
    const remember=()=>{
      if(location.hash.startsWith('#calendar')) calendarVisit.scroll=window.scrollY
    }
    const frame=requestAnimationFrame(()=>{
      window.scrollTo(0,scroll)
      window.addEventListener('scroll',remember,{passive:true})
    })
    return ()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll',remember)
    }
  },[])
  useLayoutEffect(()=>{calendarVisit.date=date},[date])

  const period=view==='Year'?'2027':view==='Week'
    ?dateTitle(week[0],{month:'short',day:'numeric'})+' – '+dateTitle(week.at(-1)!,{month:'short',day:'numeric',year:'numeric'})
    :view==='Month'?months[month]+' 2027':undefined
  function adjacent(direction:number) {
    if(view==='Year') return null
    if(view==='Month') return month+direction>=0&&month+direction<12?dateOf(month+direction,1):null
    const base=view==='Week'?(direction<0?week[0]:week.at(-1)!):date
    const day=shiftDate(base,direction)
    return isEdition(day)?day:null
  }
  function dayButton(civil:string,compact=false) {
    const items=entries.get(civil)??[]
    const weekend=dayOfWeek(civil)%6===0
    const holiday=items.some(item=>item.kind==='holiday')
    const tasks=items.filter(item=>item.kind==='task').length
    const other=items.filter(item=>item.kind!=='task'&&item.kind!=='holiday').length
    const marks=[...(holiday?[['▲','Holiday']]:[]),...(weekend?[['◇','Weekend']]:[]),
      ...(tasks?[['□',tasks===1?'1 task':tasks+' tasks']]:[]),...(other?[['•',other+' more']]:[])]
    return <button key={civil} type="button" className={'calendar-date '+(weekend?'weekend ':'')+(date===civil?'cal-selected':'')}
      aria-pressed={date===civil} aria-label={[dateTitle(civil,{month:'long',day:'numeric',year:'numeric'}),...marks.map(([,label])=>label)].join(', ')}
      onClick={()=>change(civil)}>
      <span className="date-number">{compact||view!=='Week'?Number(civil.slice(8)):dateTitle(civil,{weekday:'short',day:'numeric'})}</span>
      {!compact&&<span className="tamil-day" lang="ta">{tamilLabel(civil)}</span>}
      {!compact&&<span className="date-indicators" aria-hidden="true">{marks.map(([symbol,label])=><span key={label}><b>{symbol}</b><small>{label}</small></span>)}</span>}
    </button>
  }
  function monthGrid(index:number,compact=false) {
    return <div className={'month-grid '+(compact?'small-grid':'')} aria-label={months[index]+' 2027'}>
      {weekdays.map(day=><span className="calendar-weekday" key={day}>{compact?day[0]:day}</span>)}
      {monthDays(index).map((day,key)=>day===null?<span className="blank-date" key={key}/>:dayButton(dateOf(index,day),compact))}
    </div>
  }
  const selected=entries.get(date)??[]
  const filtered=selected.filter(item=>filter==='all'||(filter==='appointments'?item.kind==='appointment':item.kind==='task'))
  return <div className="calendar-page date-spread" style={{'--month-accent':color} as CSSProperties}>
    <StationerySurface kind="stationery-sheet" className="calendar-workspace">
      <div className="calendar-toolbar no-print">
        <div className="segments" aria-label="Calendar view">{views.map(item=><button key={item} aria-pressed={view===item} onClick={()=>{calendarVisit.view=item;setView(item)}}>{item}</button>)}</div>
        <DateControls date={date} change={change} previous={adjacent(-1)} next={adjacent(1)} step={view.toLowerCase()}/>
        <button className="primary" onClick={()=>setAdd(!add)}><CalendarDays size={16}/>{add?'Close editor':'Add event'}</button>
        <PrintButton/>
      </div>
      <div className="calendar-context">
        <DateContext date={date} period={period}/>
        <p className="muted calendar-zone">Chennai · IST</p>
        {!todayInEdition()&&<p className="muted no-print">Today in Chennai falls outside the 2027 edition.</p>}
        {view!=='Day'&&<button className="text-button no-print" onClick={()=>document.getElementById('selected-date-title')?.focus()}>Review selected date <ArrowUpRight size={14}/></button>}
      </div>
      {add&&<EventEditor key={date} date={date} onClose={()=>setAdd(false)}/>}
      <div className={'calendar-composition calendar-view-'+view.toLowerCase()}>
        {view!=='Day'&&<div className="calendar-period">
          {view==='Year'?<div className="year-grid">{months.map((name,index)=><section key={name}>
            <button className="text-button" onClick={()=>{change(dateOf(index,1));calendarVisit.view='Month';setView('Month')}}>{name} <ArrowUpRight size={14}/></button>
            {monthGrid(index,true)}
          </section>)}</div>:view==='Month'?<>
            <div className="calendar-month-tools no-print">
              <div className="calendar-month-tabs" role="group" aria-label="Month">{months.map((item,index)=><button key={item} type="button" aria-label={item} aria-pressed={month===index} onClick={()=>{if(month!==index)change(dateOf(index,1))}}>{item.slice(0,3)}</button>)}</div>
              <label className="calendar-accent">Month accent <input type="color" value={color} onChange={event=>{const value=event.target.value;save(previous=>({...previous,monthAccents:{...previous.monthAccents,[month]:value}}))}}/></label>
            </div>
            {monthGrid(month)}
            <p className="calendar-key muted">▲ Holiday · ◇ Weekend · □ Tasks · • Other entries</p>
          </>:<div className="calendar-week-picks">{week.map(day=>dayButton(day))}</div>}
        </div>}
        <StationerySurface kind="agenda-sheet" className="selected-date-agenda" aria-labelledby="selected-date-title">
          <div className="calendar-agenda-header">
            <h3 id="selected-date-title" tabIndex={-1}>Selected date agenda</h3>
            <a className="secondary no-print" href={'#daily-planner/'+date} onClick={()=>{calendarVisit.scroll=window.scrollY}}>Open day <ArrowUpRight size={15}/></a>
          </div>
          <p className="muted">{dateTitle(date)}</p>
          <div className="calendar-filter no-print" role="group" aria-label="Filter agenda">{(['all','appointments','tasks'] as const).map(value=><button key={value} type="button" aria-pressed={filter===value} onClick={()=>{
            calendarVisit.filter=value
            setFilter(value)
          }}>{value==='all'?'All':value==='appointments'?'Appointments':'Tasks'}</button>)}</div>
          <div className="no-print" aria-live="polite">{filtered.length?<CalendarLabels items={filtered} labeled/>:<p className="muted">No matching entries on this date.</p>}</div>
          <div className="print-only">{selected.length?<CalendarLabels items={selected} labeled/>:<p>Nothing scheduled.</p>}</div>
        </StationerySurface>
      </div>
      {view!=='Day'&&<div className="print-only calendar-print-period">
        <h3>Events and observances</h3>
        {[...entries].filter(([day,items])=>items.length>0&&(view==='Year'||(view==='Month'?monthOf(day)===month:week.includes(day)))).map(([day,items])=><div key={day}>
          <strong>{dateTitle(day)}</strong><CalendarLabels items={items} labeled/>
        </div>)}
      </div>}
    </StationerySurface>
  </div>
}
