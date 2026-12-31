import {playInteraction} from './sound'
import {SectionLoading} from './Interaction'
import {useEffect,useState,type RefObject} from 'react'
import {ArrowUpRight,Plus} from 'lucide-react'
import {Art} from './Art'
import {dateTitle,firstDate,isEdition,localDate,occurs,shiftDate} from './calendar'
import {DateControls} from './PlannerUI'
import {emptyDay,usePlanner} from './planner-store'
import {DashboardLinks} from './phase4/DashboardLinks'
import {FocusWidget} from './phase4/Focus'
import {DashboardTasks,ScheduledTaskSummary} from './phase4/Tasks'
import './home.css'

const istTime = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit', hourCycle:'h23'})

export function Dashboard({authReady,titleRef,coverArtwork}:{authReady:boolean;titleRef:RefObject<HTMLHeadingElement|null>;coverArtwork?:string}) {
  const {data,save}=usePlanner()
  const [now,setNow]=useState(()=>new Date())
  const [selected,setSelected]=useState<string|null>(null)
  const [capture,setCapture]=useState(false)

  useEffect(()=>{
    const refresh=()=>setNow(new Date())
    const timer=window.setInterval(refresh,15000)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[])

  const today=localDate(now)
  const time=istTime.format(now)
  const hour=Number(time.slice(0,2))
  const greeting=hour<12?'Good morning':hour<17?'Good afternoon':'Good evening'
  const person=(data.profile.fields.preferred||data.profile.fields.name||'').trim().split(/\s+/)[0]
  const date=selected??(isEdition(today)?today:firstDate)
  const before=shiftDate(date,-1)
  const after=shiftDate(date,1)
  const plan=data.days[date]??emptyDay
  const priorities=plan.priorities
  const appointment=data.events
    .filter(event=>event.kind==='appointment'&&occurs(date,event))
    .filter(event=>date!==today||!event.time||event.time>=time)
    .sort((first,second)=>(first.time||'24:00').localeCompare(second.time||'24:00'))[0]
  const dailyHref='#daily-planner/'+date

  function changeDate(next:string) {
    if(isEdition(next)) setSelected(next===today?null:next)
  }

  function checkPriority(id:string,done:boolean) {
    const saved=save(previous=>{
      const day=previous.days[date]??emptyDay
      return {...previous,days:{...previous.days,[date]:{...day,priorities:day.priorities.map(item=>item.id===id?{...item,done}:item)}}}
    })
    if(saved&&done) playInteraction('completion')
  }

  return <div className="home-planner">
    <div className="home-folio">
    <header className={'home-letterhead'+(coverArtwork?' home-photo-cover':'')}>
      <div>
        <p className="home-cover-label">Little Days · 2027</p>
        <h1 ref={titleRef} tabIndex={-1}>{greeting}{person?', '+person:''}.</h1>
        <p className="muted"><time dateTime={today}>{dateTitle(today)}</time> <span className="home-zone">· Chennai</span></p>
      </div>
      {coverArtwork?<img className="home-cover-artwork" src={coverArtwork} alt="BLACKPINK Happy New Year 2027"/>:<div className="home-illustration" aria-hidden="true"><Art sprite={0}/></div>}
    </header>
    {authReady?<div className="home-day">
      <div className="home-daily-leaf">
      <section className="home-plan-band" aria-labelledby="home-plan-date">
        <div>
          <h2 id="home-plan-date"><time dateTime={date}>{dateTitle(date,{weekday:'long',month:'long',day:'numeric'})}</time></h2>
        </div>
        <DateControls date={date} change={changeDate} previous={isEdition(before)?before:null} next={isEdition(after)?after:null}/>
      </section>
      <section className="home-stream-row home-appointment" aria-labelledby="home-appointment-title">
        <h2 id="home-appointment-title">{date<today?'First appointment':'Next appointment'}</h2>
        <div>{appointment?<><p className="home-appointment-name">{appointment.title}</p>{appointment.time&&<p className="muted"><time dateTime={date+'T'+appointment.time+'+05:30'}>{appointment.time}</time> IST</p>}</>:<p className="muted">None scheduled</p>}</div>
      </section>
      <section className="home-stream-row home-priorities" aria-labelledby="home-priorities-title">
        <h2 id="home-priorities-title">Priorities</h2>
        <div>
          {priorities.length?<ul className="home-priority-list">{priorities.slice(0,3).map(item=><li key={item.id}>
            <label className={item.done?'checked-item':undefined}><input type="checkbox" checked={item.done} onChange={event=>checkPriority(item.id,event.target.checked)}/>{item.label}</label>
          </li>)}</ul>:<p className="muted">None added</p>}
          <div className="home-plan-actions">
            <a className="text-button" href={dailyHref}>{priorities.length>3?'All priorities':'Open daily plan'} <ArrowUpRight size={15}/></a>
            <button className="text-button" type="button" aria-haspopup="dialog" onClick={()=>setCapture(true)}><Plus size={16}/> Quick capture</button>
          </div>
        </div>
      </section>
      <section className="home-worklist" aria-label="Tasks for the selected plan">
        <DashboardTasks showForm={capture} setShowForm={setCapture} date={date}/>
        <ScheduledTaskSummary date={date}/>
      </section>
      </div>
      <aside className="home-endnotes" aria-label="Planner tools">
        <div className="home-focus"><FocusWidget dashboard/></div>
        <div className="home-index"><h2>Index</h2><DashboardLinks date={date}/></div>
      </aside>
    </div>:<SectionLoading/>}
    </div>
  </div>
}
