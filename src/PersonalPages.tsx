import {FeedbackFade} from './feedback/FeedbackFade'
import {useLayoutEffect,useRef,useState, type FormEvent} from 'react'
import {ArrowRight, Flower2, Pencil, Plus, UserRound, X} from 'lucide-react'
import {PhotoField, PrintButton, Saved} from './PlannerUI'
import {usePlanner} from './planner-store'
import {localDate} from './calendar'
import './personal-folios.css'
import type {Profile} from './planner-store'

export type Field = readonly [key:string,label:string,type?:string]
const profileGroups: readonly (readonly [string,readonly Field[]])[] = [
  ['About me',[['name','Full name'],['preferred','Preferred name'],['birth','Date of birth','date'],['gender','Gender'],['blood','Blood group'],['nationality','Nationality'],['languages','Languages'],['occupation','Occupation'],['organization','Organization']]],
  ['Contact details',[['email','Primary email','email'],['emailAlt','Alternate email','email'],['phone','Primary phone','tel'],['phoneAlt','Alternate phone','tel'],['website','Website','url'],['portfolio','Portfolio','url']]],
  ['Address',[['address','Residential address','textarea'],['city','City'],['district','District'],['state','State'],['pin','PIN / postal code'],['country','Country']]],
]
const privateFields:Field[] = [['emergency','Emergency contact','textarea'],['medical','Medical information','textarea']]

export function Fields({fields,values,change}:{fields:readonly Field[]; values:Record<string,string>; change:(key:string,value:string)=>void}) {
  return <div className="fields">{fields.map(([key,label,type])=><label key={key} className={type==='textarea'?'wide':''}>{label}
    {type==='textarea'?<textarea rows={3} value={values[key]??''} maxLength={2000} onChange={event=>change(key,event.target.value)}/>:
      <input type={type??'text'} value={values[key]??''} required={key==='name'} max={key==='birth'?localDate():undefined} maxLength={240} onChange={event=>change(key,event.target.value)}/>}
  </label>)}</div>
}

export function CoverPage() {
  const {data,save}=usePlanner()
  const [draft,setDraft]=useState(data.cover)
  const [editing,setEditing]=useState(false)
  const [saved,setSaved]=useState(false)
  const displayed=editing?draft:data.cover
  function submit(event:FormEvent) {
    event.preventDefault()
    if(!draft.title.trim()) return
    if(save(current=>({...current,cover:{...draft,year:2027,title:draft.title.trim(),owner:draft.owner.trim()}}))) {
      setEditing(false)
      setSaved(true)
    }
  }
  return <div className="cover-layout personal-folio stationery-sheet">
    <section className="planner-cover" aria-label="Planner cover">
      <div className="cover-frame">
        <Flower2 size={32}/><p className="kicker">PERSONAL PLANNER</p>
        <FeedbackFade><h2>{displayed.title||'Little Days'}</h2></FeedbackFade>
        <span className="cover-year">2027</span>
        {displayed.photo&&<img className="cover-photo" src={displayed.photo} alt="Planner cover photo"/>}
        {displayed.owner&&<p className="script">{displayed.owner}</p>}
      </div>
    </section>
    <section className="cover-controls no-print">
      <div className="panel-head">{editing&&<h2>Cover details</h2>}{!editing&&<button className="secondary" onClick={()=>{setDraft(data.cover);setEditing(true);setSaved(false)}}><Pencil size={15}/> Edit cover</button>}</div>
      {editing?<form className="stack" onSubmit={submit}>
        <label>Planner title<input required maxLength={80} value={draft.title} onChange={event=>setDraft({...draft,title:event.target.value})}/></label>
        <label>Owner name<input maxLength={80} value={draft.owner} onChange={event=>setDraft({...draft,owner:event.target.value})}/></label>
        <PhotoField label="Cover photo" photo={draft.photo} onChange={photo=>setDraft(current=>({...current,photo}))}/>
        <div className="actions"><button className="primary">Save cover</button><button className="secondary" type="button" onClick={()=>setEditing(false)}>Cancel</button></div>
      </form>:<div className="stack">
        {saved&&<Saved/>}
        <div className="actions"><a className="primary" href="#profile" data-sound="page">Open profile <ArrowRight size={16}/></a><PrintButton/></div>
      </div>}
    </section>
  </div>
}

export function ageAt(birth:string,date:string) {
  if(!birth||birth>date) return null
  return Number(date.slice(0,4))-Number(birth.slice(0,4))-Number(date.slice(5)<birth.slice(5))
}
function ReadFields({fields,values}:{fields:readonly Field[];values:Record<string,string>}) {
  const filled=fields.filter(([key])=>values[key]?.trim())
  if(!filled.length) return <p className="muted">No details added.</p>
  return <dl className="details-grid">{filled.map(([key,label])=><div key={key}><dt>{label}</dt><dd>{values[key]}</dd></div>)}</dl>
}
function ProfileExtras({profile}:{profile:Profile}) {
  return <dl className="details-grid">
    {profile.custom.map(field=><div key={field.id}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}
    {profile.fields.notes&&<div><dt>Notes</dt><dd>{profile.fields.notes}</dd></div>}
  </dl>
}

function ProfilePrintPreview({profile,close}:{profile:Profile;close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  const privateIncluded=!profile.privateFields&&privateFields.some(([key])=>profile.fields[key])
  const age=ageAt(profile.fields.birth,localDate())
  return <dialog ref={ref} className="stationery-sheet personal-dialog no-print" aria-labelledby="profile-preview-title" onCancel={event=>{event.preventDefault();close()}}>
    <h2 id="profile-preview-title">Profile print preview</h2>
    <p className="muted">{profile.privateFields?'Emergency and medical details will be excluded.':privateIncluded?'Emergency and medical details will be included.':'No emergency or medical details have been added.'}</p>
    <div className="profile-preview-content">
      {profile.photo&&<img className="profile-avatar" src={profile.photo} alt="Profile portrait"/>}
      <h3>{profile.fields.preferred||profile.fields.name||'Your profile'}</h3>
      {profile.fields.occupation&&<p>{profile.fields.occupation}</p>}
      {age!==null&&<p>{age} years old</p>}
      {profileGroups.map(([title,fields])=><section key={title}><h3>{title}</h3><ReadFields fields={fields} values={profile.fields}/></section>)}
      {privateIncluded&&<section><h3>Emergency and medical details</h3><ReadFields fields={privateFields} values={profile.fields}/></section>}
      {(profile.custom.length>0||profile.fields.notes)&&<section><h3>Custom fields and notes</h3><ProfileExtras profile={profile}/></section>}
    </div>
    <div className="actions"><button autoFocus className="secondary" onClick={close}>Cancel</button><button className="primary" onClick={()=>{close();requestAnimationFrame(()=>window.print())}}>Print profile</button></div>
  </dialog>
}

export function ProfilePage() {
  const {data,save}=usePlanner()
  const [draft,setDraft]=useState(data.profile)
  const [editing,setEditing]=useState(false)
  const [saved,setSaved]=useState(false)
  const [reveal,setReveal]=useState(false)
  const [scope,setScope]=useState('')
  const [preview,setPreview]=useState(false)
  const beginEdit=(section='')=>{setDraft(data.profile);setScope(section);setEditing(true);setSaved(false)}
  const age=ageAt((editing?draft:data.profile).fields.birth,localDate())
  const change=(key:string,value:string)=>setDraft(previous=>({...previous,fields:{...previous.fields,[key]:value}}))
  function submit(event:FormEvent) {
    event.preventDefault()
    if(!draft.fields.name?.trim()) return
    if(save(current=>({...current,profile:{...draft,fields:{...draft.fields,name:draft.fields.name.trim()},custom:draft.custom.filter(item=>item.label.trim())}}))) {
      setEditing(false)
      setReveal(false)
      setSaved(true)
    }
  }
  return <div className="profile-layout profile-spread stationery-sheet">
    <section className="profile-card">
      <div className="profile-avatar">{data.profile.photo?<img src={data.profile.photo} alt="Profile portrait"/>:<UserRound size={36}/>}</div>
      <h2>{data.profile.fields.preferred||data.profile.fields.name||'Your profile'}</h2>
      {data.profile.fields.occupation&&<p>{data.profile.fields.occupation}</p>}
      {age!==null&&<p className="muted">{age} years old</p>}
      {saved&&<Saved/>}
      <p className="profile-privacy no-print">{data.profile.privateFields?'Private · Emergency and medical details excluded from print':'Visible · Emergency and medical details included if entered'}</p>
      {!editing&&<div className="actions no-print"><button className="primary" onClick={()=>beginEdit()}><Pencil size={16}/> Edit profile</button><button className="secondary" onClick={()=>setPreview(true)}>Print / PDF</button></div>}
    </section>
    <div>
      {editing?<form className="stack" onSubmit={submit}>
        {profileGroups.filter(([title])=>!scope||scope===title).map(([title,fields])=><section className="profile-section" key={title}><h2>{title}</h2><Fields fields={fields} values={draft.fields} change={change}/>{title==='About me'&&<PhotoField label="Profile photo" photo={draft.photo} onChange={photo=>setDraft(current=>({...current,photo}))}/>}</section>)}
        {(!scope||scope==='Private details')&&<section className="profile-section"><h2>Private details</h2><Fields fields={privateFields} values={draft.fields} change={change}/>
          <label className="check-label"><input type="checkbox" checked={draft.privateFields} onChange={event=>setDraft({...draft,privateFields:event.target.checked})}/> Hide emergency and medical details in profile view and PDF</label>
        </section>}
        {(!scope||scope==='Custom fields and notes')&&<section className="profile-section stack"><h2>Custom fields and notes</h2>
          {draft.custom.map((field,index)=><div className="custom-row" key={field.id}>
            <label>Field name<input value={field.label} maxLength={80} onChange={event=>setDraft({...draft,custom:draft.custom.map(item=>item.id===field.id?{...item,label:event.target.value}:item)})}/></label>
            <label>Value<input value={field.value} maxLength={240} onChange={event=>setDraft({...draft,custom:draft.custom.map(item=>item.id===field.id?{...item,value:event.target.value}:item)})}/></label>
            <button className="icon bordered" type="button" aria-label={'Remove custom field '+(index+1)} onClick={()=>setDraft({...draft,custom:draft.custom.filter(item=>item.id!==field.id)})}><X size={16}/></button>
          </div>)}
          <button className="secondary fit" type="button" onClick={()=>setDraft({...draft,custom:[...draft.custom,{id:crypto.randomUUID(),label:'',value:''}]})}><Plus size={16}/> Add custom field</button>
          <Fields fields={[[ 'notes','Profile notes','textarea' ]]} values={draft.fields} change={change}/>
        </section>}
        <div className="actions no-print"><button className="primary">Save profile</button><button className="secondary" type="button" onClick={()=>setEditing(false)}>Cancel</button></div>
      </form>:<div className="stack">
        {profileGroups.map(([title,fields])=><section className="profile-section" key={title}><div className="module-heading"><h2>{title}</h2><button className="text-button no-print" onClick={()=>beginEdit(title)}>Edit {title.toLowerCase()}</button></div><ReadFields fields={fields} values={data.profile.fields}/></section>)}
        {privateFields.some(([key])=>data.profile.fields[key])&&<section className={'profile-section '+(data.profile.privateFields?'no-print':'')}><h2>Emergency and medical details</h2><button className="text-button no-print" onClick={()=>beginEdit('Private details')}>Edit private details</button>
          {data.profile.privateFields&&<button className="text-button" onClick={()=>setReveal(!reveal)}>{reveal?'Hide private details':'Reveal private details'}</button>}
          {(!data.profile.privateFields||reveal)&&<ReadFields fields={privateFields} values={data.profile.fields}/>}
        </section>}
        {(data.profile.custom.length>0||data.profile.fields.notes)&&<section className="profile-section"><h2>Custom fields and notes</h2><button className="text-button no-print" onClick={()=>beginEdit('Custom fields and notes')}>Edit custom fields and notes</button><ProfileExtras profile={data.profile}/>
        </section>}
      </div>}
    </div>
    {preview&&<ProfilePrintPreview profile={data.profile} close={()=>setPreview(false)}/>}
  </div>
}
