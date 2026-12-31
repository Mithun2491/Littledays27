import {HappinessIndex} from './HappinessIndex'
import {BlackpinkSounds} from './BlackpinkSounds'
import {FeedbackFade} from './feedback/FeedbackFade'
import {SectionLoading,FieldError} from './Interaction'
import {lazy, Suspense, useEffect, useRef, useState, type CSSProperties} from 'react'
import {ArrowLeft, ArrowRight, BookOpen, CalendarDays, ChevronRight, ClipboardList, Contact, Flag, Flower2, House, Image, LayoutGrid, ListTodo, Menu, NotebookPen, Palette, Sparkles, Timer, UserRound, Wallet, X} from 'lucide-react'
import type {User} from '@supabase/supabase-js'
import {Check,RotateCcw} from 'lucide-react'
import {effectiveWeight, fonts, fontWeights, typographyRoles, typographyVariables, usePreferences, type Font} from './preferences'
import {plannerThemes, themes, themeVariables} from './theme'
import {StationerySurface} from './Stationery'
import {ambienceSounds, interactionSounds, previewSound, typingSounds, useSounds, type SoundCategory} from './sound'
import {dateTitle, firstDate, isEdition, todayInEdition} from './calendar'
import {supabase} from './auth'
import {PlannerProvider,usePlanner} from './planner-store'
import {CoverPage, ProfilePage} from './PersonalPages'
import {ContactsPage} from './ContactsPage'
import {CalendarPage,lastCalendarDate} from './CalendarPage'
import {DailyPage} from './DailyPage'
import {ReminderBanner} from './EventEditor'
import {PlannerBackup} from './PlannerBackup'
import {TasksPage} from './phase4/Tasks'
import {FocusPage, FocusProvider} from './phase4/Focus'
import {Dashboard} from './Dashboard'
import {Art} from './Art'
import {MobileNavigation} from './MobileNavigation'
import './planner.css'
import './phase4/modules.css'

const NotesStudio=lazy(()=>import('./notes/NotesStudio'))
const ModulePage=lazy(()=>import('./phase4/ModulePage'))
const phaseFourPages=['Goals','Habits','Journal','Expenses','Memories','Stickers']

const sections = [
  {title:'Plan',links:[['Overview',House],['Daily planner',NotebookPen],['Calendar',CalendarDays],['Tasks',ListTodo],['Goals',Flag],['Habits',Flower2]]},
  {title:'Studio',links:[['Journal',BookOpen],['Notes',ClipboardList],['Focus',Timer],['Expenses',Wallet],['Memories',Image],['Stickers',Sparkles]]},
  {title:'Personal',links:[['Cover',BookOpen],['Profile',UserRound],['Contacts',Contact],['AI Assistant',Sparkles],['Appearance',Palette],['Account',UserRound]]},
] as const
function currentPage() {
  const names = sections.flatMap(section=>section.links.map(([name])=>name))
  return names.find(name=>slug(name)===location.hash.slice(1).split('/')[0]) ?? 'Overview'
}
function currentDate() {
  const date=location.hash.split('/')[1]??''
  if(isEdition(date)) return date
  const previous = currentPage()==='Calendar' ? lastCalendarDate() : ''
  return previous || (todayInEdition()??firstDate)
}
function slug(name:string) {return name.toLowerCase().replaceAll(' ','-')}
const descriptions:Record<string,string>={
  Appearance:'Choose how your planner looks and reads.',Account:'Manage your Little Days sign-in.',
  Calendar:'Plan across the 2027 edition.',Tasks:'Manage your checklist and scheduled tasks.',
  Focus:'Time your focus sessions and breaks.',Cover:'Make this planner yours.',
  Profile:'Keep your personal details in one place.',Contacts:'Find and organize the people you want to stay in touch with.',
  Notes:'Write and draw in your digital notebooks.',
  Goals:'Set annual goals and break them into weekly targets.',
  Habits:'Plan your routines and log your progress.',
  Journal:'Keep a dated record of thoughts, moods, and gratitude.',
  Expenses:'Track income, spending, budgets, and savings in INR.',
  Memories:'Collect your photos in dated albums.',
  Stickers:'Choose or make stickers for daily pages and notes.',
}

export function App() {
  const prefs = usePreferences()
  const [page,setPage] = useState<string>(currentPage)
  const [routeDate,setRouteDate] = useState(currentDate)
  const [menu,setMenu] = useState(false)
  const menuTrigger = useRef<HTMLButtonElement | null>(null)
  const [user,setUser] = useState<User|null>(null)
  const [authError,setAuthError] = useState('')
  const [authBusy,setAuthBusy] = useState(Boolean(supabase))
  const [authReady,setAuthReady] = useState(!supabase)
  const title = useRef<HTMLHeadingElement>(null)
  const firstPage = useRef(page)

  useEffect(()=>{
    const onHash = ()=>{setPage(currentPage());setRouteDate(currentDate());setMenu(false)}
    window.addEventListener('hashchange',onHash)
    return ()=>window.removeEventListener('hashchange',onHash)
  },[])
  useEffect(()=>{
    const mobile = window.matchMedia('(max-width: 760px)')
    function onResize(event: MediaQueryListEvent) {
      if (!event.matches) setMenu(false)
    }
    mobile.addEventListener('change',onResize)
    return ()=>mobile.removeEventListener('change',onResize)
  },[])
  useEffect(()=>{
    if(firstPage.current===page) return
    firstPage.current=page
    title.current?.focus({preventScroll:page==='Calendar'})
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)')
    if(preference.matches)return
    const transition=document.getElementById('main')?.animate([{opacity:0.94},{opacity:1}],{duration:140,easing:'ease-out'})
    const cancel=()=>transition?.cancel()
    preference.addEventListener('change',cancel)
    return ()=>{preference.removeEventListener('change',cancel);cancel()}
  },[page])
  useEffect(()=>{
    if (!supabase) return
    const params = new URLSearchParams(location.search)
    const callbackError = params.get('error_description')
    if (callbackError) setAuthError(callbackError)
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_,session)=>{
      setUser(session?.user??null)
      setAuthBusy(false)
      setAuthReady(true)
    })
    return ()=>subscription.unsubscribe()
  },[])

  async function accountAction() {
    if (!supabase) return
    setAuthBusy(true)
    setAuthError('')
    try {
      const result = user ? await supabase.auth.signOut() :
        await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname+'#account'}})
      if (result.error) setAuthError(result.error.message)
    } catch {
      setAuthError('Could not connect to Supabase. Try again.')
    } finally {setAuthBusy(false)}
  }

  function navigate(name:string,date?:string) {
    if(date&&!isEdition(date)) return
    const path=slug(name)+(date?'/'+date:'')
    if (location.hash.slice(1)!==path) location.hash = path
    setPage(name)
    setRouteDate(date??currentDate())
    setMenu(false)
  }
  function openMenu(trigger: HTMLButtonElement) {
    menuTrigger.current = trigger
    setMenu(true)
  }

  const customAccent = prefs.accent ? {'--user-accent':prefs.accent} : {}
  const navLink = (name:string,Icon:typeof House,label=name)=> {
    const date = name === 'Daily planner' ? todayInEdition() ?? firstDate : undefined
    const href = '#' + slug(name) + (date ? '/' + date : '')
    return <a key={name} href={href} data-sound={name==='Cover'?'page':undefined} onClick={()=>navigate(name,date)} title={name} aria-current={page===name?'page':undefined}><Icon size={17}/><span>{label}</span></a>
  }
  const navigation = () => <>
    <div className="sidebar-top">
      <a href="#overview" aria-label="Little Days home" onClick={()=>navigate('Overview')} className="brand"><span className="brand-icon"><Flower2 size={21}/></span><span>little days<span className="brand-period">.</span></span></a>
      <button className="icon close-menu" aria-label="Close menu" onClick={()=>setMenu(false)}><X size={20}/></button>
    </div>
    <nav aria-label="Planner sections">{sections.map(section=><div className="nav-group" role="group" aria-label={section.title} key={section.title}><div className="nav-title" aria-hidden="true">{section.title}</div>{section.links.map(([name,Icon])=>navLink(name,Icon))}</div>)}</nav>
    <div className="rail-foot"><Art sprite={10}/><span>Little by little, day by day.</span></div>
  </>

  return <div className="app" data-theme={prefs.theme} data-scheme={plannerThemes[prefs.theme]?.scheme} data-wallpaper={themes[prefs.theme]?.wallpaper?true:undefined} data-seasonal={themes[prefs.theme]?.seasonal?true:undefined} data-screen={slug(page)} data-heading-script={['Kalam','Caveat'].includes(prefs.typography.heading.font)||undefined} style={{...themeVariables(prefs.theme),...typographyVariables(prefs.typography),...customAccent} as CSSProperties}>
    <a className="skip" href="#main" onClick={event=>{event.preventDefault();document.getElementById('main')?.focus()}}>Skip to content</a>
    {menu&&<MobileNavigation opener={menuTrigger.current} dismiss={()=>setMenu(false)}><div className="navigation-drawer">{navigation()}</div></MobileNavigation>}
    <div className="workspace">
      <header className="topbar">
        <div>
          <button className="icon bordered mobile-menu" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={menu} aria-controls={menu?'mobile-navigation':undefined} onClick={event=>openMenu(event.currentTarget)}><Menu size={21}/></button>
          <nav aria-label="Breadcrumb" className="planner-breadcrumb">
            <ol className="breadcrumb">
              <li><a href="#overview" onClick={()=>navigate('Overview')}>My planner</a></li>
              <li aria-hidden="true"><ChevronRight size={13}/></li>
              <li aria-current="page"><strong>{page}</strong></li>
            </ol>
          </nav>
        </div>
        <div className="top-actions">{page==='Overview'?<HappinessIndex/>:<span className="edition"><span className="indicator"/> 2027 Edition</span>}<button className="avatar" aria-label="Account" onClick={()=>navigate('Account')}>{user?.email?.[0].toUpperCase()??<UserRound size={16}/>}</button></div>
      </header>
      <main id="main" className="content" tabIndex={-1}>
        <PlannerProvider scope={user?.id??'guest'} key={user?.id??'guest'}>
        <FocusProvider>
        {authReady&&<ReminderBanner/>}
        {page==='Overview'?<Dashboard authReady={authReady} titleRef={title} coverArtwork={themes[prefs.theme]?.photoCover?themes[prefs.theme].wallpaper:undefined}/>:<>
          <div className="page-heading"><div><h1 ref={title} tabIndex={-1}>{page}</h1>{page!=='Daily planner'&&page!=='Appearance'&&<p>{descriptions[page]??'This module is planned for a later release.'}</p>}</div><button className="secondary no-print" onClick={()=>navigate('Overview')}><ArrowLeft size={16}/> Overview</button></div>
          {page==='Appearance'?<Appearance/>:page==='Account'?<div className="account-spread"><StationerySurface kind="stationery-sheet" className="account" aria-label="Sign-in session"><h2>Sign-in session</h2><p className="muted">{user?'Signed in with Google':'You are using the planner as a guest.'}</p>{user&&<p>{user.email}</p>}{supabase?<button className="primary" disabled={authBusy} onClick={accountAction}>{authBusy?'Connecting…':user?'Sign out':'Continue with Google'}</button>:<p className="muted">Google sign-in will be available once Supabase is configured.</p>}{authError&&<FieldError>{authError}</FieldError>}</StationerySurface>{authReady&&<PlannerBackup/>}</div>:
            ['Calendar','Daily planner','Cover','Profile','Contacts','Notes','Tasks','Focus',...phaseFourPages].includes(page)?(!authReady?<SectionLoading/>:
              page==='Calendar'?<CalendarPage date={routeDate} change={date=>{
                if(!isEdition(date)) return
                history.replaceState(history.state,'','#calendar/'+date)
                setRouteDate(date)
              }}/>:
              page==='Daily planner'?<DailyPage key={routeDate} date={routeDate} change={date=>navigate('Daily planner',date)}/>:
              page==='Cover'?<CoverPage/>:page==='Profile'?<ProfilePage/>:page==='Contacts'?<ContactsPage/>:
              page==='Tasks'?<TasksPage date={routeDate}/>:page==='Focus'?<FocusPage/>:
              page==='Notes'?<Suspense fallback={<SectionLoading>Opening Notes Studio…</SectionLoading>}><NotesStudio/></Suspense>:
              <Suspense fallback={<SectionLoading>Opening {page.toLowerCase()}…</SectionLoading>}><ModulePage key={page+routeDate} page={page} date={routeDate}/></Suspense>):
            <StationerySurface kind="agenda-sheet" className="ai-note stack">
              <div><Art sprite={1}/><p className="kicker">Planning assistant</p><FeedbackFade><h2>Coming soon to Little Days</h2></FeedbackFade></div>
              <p>The assistant is unavailable in this workspace. When the service is configured, its keys will stay on the server.</p>
              <a className="secondary fit" href={'#daily-planner/'+routeDate}>Open the plan for {dateTitle(routeDate,{month:'long',day:'numeric'})} <ArrowRight size={16}/></a>
            </StationerySurface>}
        </>}
        </FocusProvider>
        </PlannerProvider>
      </main>
    </div>
    <nav className="bottom-nav" aria-label="Quick navigation">{navLink('Overview',House)}{navLink('Calendar',CalendarDays)}{navLink('Daily planner',NotebookPen,'Today')}{navLink('Tasks',ListTodo)}<button onClick={event=>openMenu(event.currentTarget)} aria-haspopup="dialog" aria-expanded={menu} aria-controls={menu?'mobile-navigation':undefined}><LayoutGrid size={17}/><span>More</span></button></nav>
  </div>
}
function Appearance() {
  const prefs = usePreferences()
  const controls = [
    {key:'size',label:'Size',min:85,max:125,step:5},
    {key:'spacing',label:'Letter spacing',min:0,max:2,step:0.25},
    {key:'lineHeight',label:'Line height',min:1,max:2,step:0.05},
  ] as const
  return <div className="appearance-controls stack">
    <StationerySurface kind="stationery-sheet" className="settings-panel"><h2>Color themes</h2><div className="themes">{themes.map((theme,index)=><button key={theme.name} className="theme-option" aria-pressed={prefs.theme===index} onClick={()=>prefs.setTheme(index)}>{theme.wallpaper&&<span className="theme-wallpaper-preview" aria-hidden="true" style={{backgroundImage:`url("${theme.wallpaper}")`}}/>}<span className="swatches">{theme.palette.map(color=><i key={color} style={{background:color}}/>)}</span><span>{theme.name}</span>{prefs.theme===index&&<Check size={16}/>}</button>)}</div><div className="accent-setting"><label htmlFor="accent">Decorative accent</label><input id="accent" type="color" value={prefs.accent||(themes[prefs.theme] ?? themes[0]).palette[3]} onChange={event=>prefs.setAccent(event.target.value)}/><button className="text-button" onClick={()=>prefs.setAccent('')}>Use theme color</button><button className="secondary" onClick={()=>{prefs.setTheme(0);prefs.setAccent('')}}>Reset theme and accent</button></div></StationerySurface>
    <StationerySurface kind="ruled-ledger" className="settings-panel typography"><h2>Typography</h2><div className="type-options">{typographyRoles.map(role=><fieldset key={role}><legend>{role}</legend><label htmlFor={role+'-font'}>Font</label><select id={role+'-font'} value={prefs.typography[role].font} onChange={event=>prefs.setType(role,{font:event.target.value as Font})}>{fonts.map(font=><option key={font}>{font}</option>)}</select><label>Weight<select value={effectiveWeight(prefs.typography[role].font,prefs.typography[role].weight)} onChange={event=>prefs.setType(role,{weight:Number(event.target.value)})}>{fontWeights(prefs.typography[role].font).map(weight=><option key={weight} value={weight}>{weight}</option>)}</select></label>{controls.map(({key,label,min,max,step})=><label key={key}>{label}<output>{prefs.typography[role][key]}{key==='size'?'%':key==='spacing'?'px':''}</output><input aria-label={role+' '+label.toLowerCase()} type="range" min={min} max={max} step={step} value={prefs.typography[role][key]} onChange={event=>prefs.setType(role,{[key]:Number(event.target.value)})}/></label>)}</fieldset>)}</div></StationerySurface>
      <button className="secondary fit" onClick={prefs.reset}><RotateCcw size={15}/> Reset theme and typography</button>
      <SoundsPanel/>
  </div>
}

function SoundCategoryRow<T extends string>({label,short,category,options,value,set,muted}:{label:string;short:string;category:'typing'|'ambience'|'interaction';readonly options:readonly T[];value:SoundCategory<T>;set:(patch:Partial<SoundCategory<T>>) => void;muted:boolean}) {
  return <div className="sound-cat">
    <label className="check-label"><input type="checkbox" checked={value.enabled} onChange={event=>set({enabled:event.target.checked})}/>{label}</label>
    <div className="sound-row"><span className="meta">Style</span><select aria-label={short+' sound'} value={value.sound} onChange={event=>set({sound:event.target.value as T})}>{options.map(option=><option key={option}>{option}</option>)}</select></div>
    <div className="sound-row"><span className="meta">Volume</span><input aria-label={short+' volume'} type="range" min={0} max={1} step={0.05} value={value.volume} onChange={event=>set({volume:Number(event.target.value)})}/></div>
    <button className="secondary" type="button" data-sound-preview disabled={muted||value.volume===0} onClick={()=>previewSound(category)}>Preview {short.toLowerCase()}</button>
  </div>
}

function SoundsPanel() {
  const sounds=useSounds()
  const {data,save}=usePlanner()
  return <StationerySurface kind="stationery-sheet" className="settings-panel sounds-panel"><h2>Sounds</h2>
    <div className="sound-cats">
      <SoundCategoryRow label="Typing sounds" short="Typing" category="typing" muted={sounds.masterMuted} options={typingSounds} value={sounds.typing} set={sounds.setTyping}/>
      <SoundCategoryRow label="Ambience sounds" short="Ambience" category="ambience" muted={sounds.masterMuted} options={ambienceSounds} value={sounds.ambience} set={sounds.setAmbience}/>
      <SoundCategoryRow label="Interaction sounds" short="Interaction" category="interaction" muted={sounds.masterMuted} options={interactionSounds} value={sounds.interaction} set={sounds.setInteraction}/>
      <BlackpinkSounds/>
    </div>
    <div className="sound-actions">
      <label className="check-label"><input type="checkbox" checked={data.phase4.focus.ambient} onChange={event=>{
        const ambient=event.target.checked
        save(previous=>({...previous,phase4:{...previous.phase4,focus:{...previous.phase4.focus,ambient}}}))
      }}/> Nature sounds during a Focus session</label>

      <label className="check-label"><input type="checkbox" checked={sounds.masterMuted} onChange={event=>sounds.setMaster(event.target.checked)}/> Mute all sounds</label>
    </div>
  </StationerySurface>
}
