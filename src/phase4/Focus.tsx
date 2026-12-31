import {playInteraction,setFocusAmbience} from '../sound'
import {ConfirmButton,EmptyState,SaveStatus} from '../Interaction'
import {createContext,useContext,useEffect,useRef,useState,type CSSProperties,type FormEvent,type ReactNode} from 'react'
import {ArrowUpRight,Clock3,RotateCcw} from 'lucide-react'
import {usePhase4} from './shared'
import {defaultFocus,type FocusMode,type FocusSettings} from './model'

const modes=['Focus','Short break','Long break'] as const
const duration=(settings:FocusSettings,mode:FocusMode)=>mode==='Focus'?settings.work:mode==='Short break'?settings.rest:settings.longRest
const FocusContext=createContext<{
  mode:FocusMode;seconds:number;total:number;running:boolean; choose:(mode:FocusMode)=>void;
  toggle:()=>void;reset:()=>void;configure:(settings:FocusSettings)=>boolean
}|null>(null)

export function FocusProvider({children}:{children:ReactNode}) {
  const {phase,update}=usePhase4()
  const [mode,setMode]=useState<FocusMode>('Focus')
  const [total,setTotal]=useState(phase.focus.work*60)
  const [seconds,setSeconds]=useState(total)
  const [end,setEnd]=useState<number|null>(null)
  const run=useRef('')
  const finish=useRef(update)
  finish.current=update
  useEffect(()=>{
    setFocusAmbience(end!==null&&mode==='Focus'&&phase.focus.ambient)
    return ()=>setFocusAmbience(false)
  },[end,mode,phase.focus.ambient])
  useEffect(()=>{
    if(end===null)return
    const deadline=end
    const id=run.current
    function tick() {
      const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000))
      setSeconds(remaining)
      if(remaining)return
      setEnd(null)
      playInteraction('timer-end')
      finish.current(previous=>previous.focusHistory.some(session=>session.id===id)?previous:{...previous,focusHistory:[
        ...previous.focusHistory,{id,mode,minutes:total/60,finishedAt:deadline},
      ]})
    }
    tick()
    const interval=window.setInterval(tick,250)
    return ()=>window.clearInterval(interval)
  },[end,mode,total])
  function choose(next:FocusMode,settings=phase.focus) {
    const value=duration(settings,next)*60
    setEnd(null)
    run.current=''
    setMode(next)
    setTotal(value)
    setSeconds(value)
  }
  function toggle() {
    if(end!==null) {
      setSeconds(Math.max(0,Math.ceil((end-Date.now())/1000)))
      setEnd(null)
        return
    }
    if(!run.current||!seconds)run.current=crypto.randomUUID()
    setEnd(Date.now()+(seconds||total)*1000)
    playInteraction('timer-start')
  }
  function configure(settings:FocusSettings) {
    if(!update(previous=>({...previous,focus:{...settings,ambient:previous.focus.ambient}})))return false
    if(end===null&&(total===seconds||!seconds))choose(mode,settings)
    return true
  }
  return <FocusContext.Provider value={{mode,seconds,total,running:end!==null,choose,toggle,reset:()=>choose(mode),configure}}>{children}</FocusContext.Provider>
}
function useFocus() {
  const context=useContext(FocusContext)
  if(!context)throw new Error('Focus context is required')
  return context
}
export function FocusWidget({dashboard=false}:{dashboard?:boolean}) {
  const {mode,seconds,total,running,toggle,reset}=useFocus()
  const minutes=String(Math.floor(seconds/60)).padStart(2,'0')
  const remainder=String(seconds%60).padStart(2,'0')
  return <section className={dashboard?"panel focus":"focus focus-face"}>
    {dashboard?<div className="panel-head"><h2>{mode==='Focus'?'Focus session':mode}</h2><Clock3 size={20} className="muted"/></div>:<h2 className="focus-mode-name">{mode==='Focus'?'Focus session':mode}</h2>}
    <div className="clock" style={{'--progress':seconds/total*100+'%'} as CSSProperties}><div><strong>{minutes}:{remainder}</strong><span>{total/60} MIN {mode==='Focus'?'SESSION':'BREAK'}</span></div></div>
    <div className="focus-actions"><button className="primary" onClick={toggle}>{running?'Pause':seconds>0&&seconds<total?'Resume':mode==='Focus'?'Start focus':'Start break'}</button>
      <button className="icon bordered" aria-label="Reset timer" onClick={reset}><RotateCcw size={16}/></button></div>
    {seconds===0&&<p role="status" className="muted">Session complete.</p>}
    {dashboard&&<a className="text-button module-link" href="#focus">Focus settings <ArrowUpRight size={13}/></a>}
  </section>
}

export function FocusPage() {
  const {phase,update}=usePhase4()
  const {mode,seconds,total,running,choose,configure}=useFocus()
  const [draft,setDraft]=useState(phase.focus)
  const [saved,setSaved]=useState(false)
  const workCount=phase.focusHistory.filter(session=>session.mode==='Focus').length
  const next=mode==='Focus'?(workCount%4===0?'Long break':'Short break'):'Focus'
  function submit(event:FormEvent) {
    event.preventDefault()
    if(configure(draft))setSaved(true)
  }
  return <div className="focus-desk stack">
      <section className="stationery-sheet focus-session">
        <div className="segments" aria-label="Focus mode">{modes.map(item=><button key={item} aria-pressed={item===mode} disabled={running} onClick={()=>choose(item)}>{item}</button>)}</div>
        <FocusWidget/>
        {seconds===0&&<button className="secondary fit" onClick={()=>choose(next)}>Next: {next}</button>}
        {!running&&seconds<total&&seconds>0&&<p className="muted">Resume your timer or choose a mode to start a new interval.</p>}
      </section>
      <details className="ruled-ledger focus-secondary"><summary>Timer settings</summary><form className="stack" onSubmit={submit}><div className="fields">{([['work','Focus minutes'],['rest','Short break minutes'],['longRest','Long break minutes']] as const).map(([key,label])=><label key={key}>{label}
          <input type="number" min="1" max="180" required value={Number.isNaN(draft[key])?'':draft[key]} onChange={event=>{setDraft({...draft,[key]:event.target.valueAsNumber});setSaved(false)}}/></label>)}</div>
        <div className="actions"><button className="primary">Save focus settings</button><button className="secondary" type="button" onClick={()=>{setDraft(defaultFocus);setSaved(false)}}>Default durations</button></div>
        {saved&&<SaveStatus>Focus settings saved.</SaveStatus>}
      </form></details>
    <details className="ruled-ledger focus-secondary"><summary>Session history</summary><p className="muted">{workCount} completed focus sessions · {phase.focusHistory.filter(item=>item.mode==='Focus').reduce((sum,item)=>sum+item.minutes,0)} minutes</p>
      {!phase.focusHistory.length&&<EmptyState>Completed sessions appear here.</EmptyState>}
      <ul className="module-list">{[...phase.focusHistory].sort((a,b)=>b.finishedAt-a.finishedAt).map(session=><li key={session.id} className="module-row">
        <div><strong>{session.mode} · {session.minutes} min</strong><p className="muted">{new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(session.finishedAt)}</p></div>
        <ConfirmButton className="text-button" title="Remove focus session?" description="This removes the session from the history and totals." confirmLabel="Remove session" onConfirm={()=>update(previous=>({...previous,focusHistory:previous.focusHistory.filter(item=>item.id!==session.id)}))}>Remove session</ConfirmButton>
      </li>)}</ul>
    </details>
  </div>
}
