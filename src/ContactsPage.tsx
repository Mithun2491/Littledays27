import {ConfirmDialog,EmptyState,FieldError,SaveStatus,SectionLoading} from './Interaction'
import {useState, type FormEvent} from 'react'
import {ChevronLeft, ChevronRight, Download, Pencil, Plus, Search, Star, Trash2, Upload, UserRound, X} from 'lucide-react'
import {categories, downloadJson, usePlanner, type Category, type Contact} from './planner-store'
import {Fields, type Field} from './PersonalPages'
import {PhotoField} from './PlannerUI'
import {months} from './calendar'
import {StationerySurface} from './Stationery'
import './contacts-directory.css'

const basic:Field[]=[['name','Full name'],['nickname','Nickname'],['company','Company'],['job','Job title'],['phone','Phone','tel'],['phoneAlt','Alternate phone','tel'],['whatsapp','WhatsApp','tel'],['email','Email','email'],['emailAlt','Alternate email','email'],['birthday','Birthday','date'],['anniversary','Anniversary','date'],['address','Address','textarea'],['notes','Notes','textarea']]
const social:Field[]=[['instagram','Instagram'],['facebook','Facebook'],['linkedin','LinkedIn'],['x','X'],['youtube','YouTube']]
const contactFields=[...basic.slice(1),...social]
const textKey=(value:string)=>value.trim().toLocaleLowerCase()
const phoneKey=(value:string)=>value.replace(/\D/g,'')
function tokens(contact:Contact) {
  return [...['phone','phoneAlt','whatsapp'].map(key=>phoneKey(contact.fields[key]??'')).filter(Boolean),
    ...['email','emailAlt'].map(key=>textKey(contact.fields[key]??'')).filter(Boolean)]
}
export function isDuplicate(first:Contact, second:Contact) {
  if(first.id===second.id) return false
  const existing=tokens(second)
  if(tokens(first).some(value=>existing.includes(value))) return true
  return textKey(first.name)===textKey(second.name)&&textKey(first.fields.company??'')===textKey(second.fields.company??'')
}
function newContact(category:Category):Contact {
  return {id:crypto.randomUUID(),category,name:'',photo:'',favorite:false,createdAt:Date.now(),fields:{},links:[]}
}
const safePhoto=(value:unknown)=>typeof value==='string'&&/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value)&&value.length<750000?value:''
function safeUrl(value:string) {
  try {const url=new URL(value);return ['https:','http:'].includes(url.protocol)?url.href:''}
  catch {return ''}
}
function importedContact(value:unknown):Contact|null {
  if(!value||typeof value!=='object') return null
  const raw=value as Partial<Contact>
  if(typeof raw.name!=='string'||!raw.name.trim()||!raw.category||!categories.includes(raw.category)) return null
  const fields:Record<string,string>={}
  for(const [key,,type] of contactFields) {
    const field=raw.fields?.[key]
    if(typeof field!=='string') continue
    if(type==='date'&&field&&(!/^\d{4}-\d\d-\d\d$/.test(field)||!Number.isFinite(Date.parse(field))||new Date(field).toISOString().slice(0,10)!==field)) return null
    if(type==='email'&&field&&!/^[^\s@]+@[^\s@]+$/.test(field)) return null
    fields[key]=field.slice(0,type==='textarea'?2000:240)
  }
  const links=(Array.isArray(raw.links)?raw.links:[]).slice(0,25).flatMap(link=>link&&typeof link.label==='string'&&typeof link.url==='string'&&safeUrl(link.url)?[{label:link.label.slice(0,100),url:safeUrl(link.url)}]:[])
  return {...newContact(raw.category),name:raw.name.trim().slice(0,240),fields,links,photo:safePhoto(raw.photo),favorite:raw.favorite===true}
}
type Sort='az'|'za'|'new'|'old'
const sortOptions:Record<Sort,string>={az:'A–Z',za:'Z–A',new:'Recently added',old:'Oldest first'}

export function ContactsPage() {
  const {data,save}=usePlanner()
  const [category,setCategory]=useState<Category>('Personal')
  const [query,setQuery]=useState('')
  const [company,setCompany]=useState('')
  const [birthday,setBirthday]=useState('')
  const [favorite,setFavorite]=useState(false)
  const [sort,setSort]=useState<Sort>('az')
  const [size,setSize]=useState(10)
  const [page,setPage]=useState(0)
  const [draft,setDraft]=useState<Contact|null>(null)
  const [openId,setOpenId]=useState('')
  const [status,setStatus]=useState('')
  const [importing,setImporting]=useState(false)
  const [importError,setImportError]=useState('')
  const [allowDuplicate,setAllowDuplicate]=useState(false)
  const [deleteId,setDeleteId]=useState('')
  const [validation,setValidation]=useState('')
  const selected=data.contacts.find(contact=>contact.id===openId)
  const deleting=data.contacts.find(contact=>contact.id===deleteId)
  const matches=data.contacts.filter(contact=>contact.category===category)
  const companies=[...new Set(matches.map(contact=>contact.fields.company?.trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b))
  const filtered=matches.filter(contact=>{
    const searchable=[contact.name,...Object.values(contact.fields),...contact.links.flatMap(link=>[link.url,link.label])].join(' ')
    return (!favorite||contact.favorite)&&(!company||contact.fields.company?.trim()===company)&&(!birthday||contact.fields.birthday?.slice(5,7)===birthday)
      &&(textKey(searchable).includes(textKey(query))||Boolean(phoneKey(query).length>=3&&/^[+\d()\s.-]+$/.test(query)&&tokens(contact).some(token=>token.includes(phoneKey(query)))))
  }).sort((a,b)=>{
    if(sort==='az') return a.name.localeCompare(b.name,undefined,{sensitivity:'base'})
    if(sort==='za') return b.name.localeCompare(a.name,undefined,{sensitivity:'base'})
    return sort==='new'?b.createdAt-a.createdAt:a.createdAt-b.createdAt
  })
  const pages=Math.max(1,Math.ceil(filtered.length/size))
  const current=Math.min(page,pages-1)
  const rows=filtered.slice(current*size,(current+1)*size)
  const duplicate=draft&&data.contacts.find(contact=>isDuplicate(draft,contact))
  function edit(contact:Contact) {
    setStatus('')
    setValidation('')
    setDraft(contact)
    setAllowDuplicate(false)
  }
  function submit(event:FormEvent) {
    event.preventDefault()
    if(!draft||duplicate&&!allowDuplicate) return
    if(!draft.name.trim()) {setValidation('Enter a full name.');return}
    const contact={...draft,name:draft.name.trim(),links:draft.links.filter(link=>link.label.trim()&&safeUrl(link.url)).map(link=>({...link,url:safeUrl(link.url)}))}
    if(save(previous=>({...previous,contacts:previous.contacts.some(item=>item.id===contact.id)?previous.contacts.map(item=>item.id===contact.id?contact:item):[...previous.contacts,contact]}))) {
      setOpenId(contact.id)
      setDraft(null)
      setStatus('Contact saved.')
    }
  }
  async function importFile(file:File) {
    setStatus('')
    setImportError('')
    setImporting(true)
    try {
      if(file.size>4*1024*1024) throw new Error('Choose a Little Days contact file under 4 MB.')
      const payload=JSON.parse(await file.text()) as {version?:number;contacts?:unknown[]}
      if(payload?.version!==1||!Array.isArray(payload.contacts)) throw new Error('Choose a version 1 Little Days contacts JSON export.')
      const incoming=payload.contacts.map(importedContact)
      let added=0
      let duplicates=0
      const invalid=incoming.filter(contact=>!contact).length
      if(save(previous=>{
        const contacts=[...previous.contacts]
        for(const contact of incoming) {
          if(!contact) continue
          if(contacts.some(existing=>isDuplicate(contact,existing))) {duplicates++;continue}
          contacts.push(contact)
          added++
        }
        return {...previous,contacts}
      })) {setPage(0);setStatus('Imported '+added+' · '+duplicates+' duplicates skipped · '+invalid+' invalid records skipped.')}
    } catch(reason) {setImportError(reason instanceof Error?reason.message:'Import failed.')}
    finally {setImporting(false)}
  }
  function toggleFavorite(contact:Contact) {
    save(previous=>({...previous,contacts:previous.contacts.map(item=>item.id===contact.id?{...item,favorite:!item.favorite}:item)}))
  }
  function remove(contact:Contact) {
    if(save(previous=>({...previous,contacts:previous.contacts.filter(item=>item.id!==contact.id)}))) {
      setDeleteId('')
      if(openId===contact.id) setOpenId('')
      setStatus('Contact deleted.')
      return true
    }
    return false
  }
  return <div className="stack">
    {status&&<SaveStatus>{status}</SaveStatus>}
    {importing&&<SectionLoading>Reading contacts…</SectionLoading>}
    {importError&&<FieldError>{importError}</FieldError>}
    {draft?<form className="stationery-sheet page-panel stack contact-editor" onSubmit={submit}>
      <div className="panel-head"><h2>{data.contacts.some(contact=>contact.id===draft.id)?'Edit contact':'New contact'}</h2><button className="icon bordered" type="button" aria-label="Close contact editor" onClick={()=>setDraft(null)}><X size={17}/></button></div>
      <div className="actions"><PhotoField label="Contact photo" photo={draft.photo} onChange={photo=>setDraft(previous=>previous?{...previous,photo}:previous)}/>
        <label>Category<select value={draft.category} onChange={event=>setDraft({...draft,category:event.target.value as Category})}>{categories.map(item=><option key={item}>{item}</option>)}</select></label></div>
      <Fields fields={basic.filter(([key])=>['name','nickname','company','job','phone','email'].includes(key))} values={{...draft.fields,name:draft.name}} change={(key,value)=>{setValidation('');setDraft(key==='name'?{...draft,name:value}:{...draft,fields:{...draft.fields,[key]:value}})}}/>
      {validation&&<FieldError>{validation}</FieldError>}
      <details className="contact-optional"><summary>Optional details and social links</summary>
      <Fields fields={basic.filter(([key])=>!['name','nickname','company','job','phone','email'].includes(key))} values={draft.fields} change={(key,value)=>setDraft({...draft,fields:{...draft.fields,[key]:value}})}/>
      <h3>Social profiles</h3>
      <Fields fields={social} values={draft.fields} change={(key,value)=>setDraft({...draft,fields:{...draft.fields,[key]:value}})}/>
      {draft.links.map((link,index)=><div className="custom-row" key={index}>
        <label>Link label<input required maxLength={100} value={link.label} onChange={event=>setDraft({...draft,links:draft.links.map((item,i)=>i===index?{...item,label:event.target.value}:item)})}/></label>
        <label>Link URL<input required type="url" pattern="https?://.+" value={link.url} onChange={event=>setDraft({...draft,links:draft.links.map((item,i)=>i===index?{...item,url:event.target.value}:item)})}/></label>
        <button className="icon bordered" aria-label={'Remove link '+(index+1)} type="button" onClick={()=>setDraft({...draft,links:draft.links.filter((_,i)=>i!==index)})}><X size={16}/></button>
      </div>)}
      <button className="secondary fit" type="button" onClick={()=>setDraft({...draft,links:[...draft.links,{label:'',url:''}]})}><Plus size={16}/> Add social link</button>
      </details>
      <label className="check-label"><input type="checkbox" checked={draft.favorite} onChange={event=>setDraft({...draft,favorite:event.target.checked})}/> Favorite contact</label>
      {duplicate&&<label className="check-label" role="status"><input type="checkbox" checked={allowDuplicate} onChange={event=>setAllowDuplicate(event.target.checked)}/> Possible duplicate of {duplicate.name}. Save as a separate contact.</label>}
      <div className="actions contact-editor-footer"><button className="primary" disabled={Boolean(duplicate&&!allowDuplicate)}>Save contact</button><button className="secondary" type="button" onClick={()=>setDraft(null)}>Cancel</button></div>
    </form>:<div className={'contacts-spread '+(selected?'contacts-has-selection':'')}>
    <StationerySurface kind="ruled-ledger" className="contact-directory stack">
      <div className="directory-head">
        <div className="segments" aria-label="Contact categories">{categories.map(item=><button key={item} aria-pressed={category===item} onClick={()=>{setCategory(item);setCompany('');setBirthday('');setPage(0);setOpenId('')}}>{item}</button>)}</div>
        <div className="actions"><label className="secondary file-button"><Upload size={15}/> Import<input type="file" aria-label="Import contacts JSON" disabled={importing} accept=".json,application/json" onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file) void importFile(file)}}/></label>
          <button className="secondary" onClick={()=>downloadJson('little-days-contacts.json',{version:1,contacts:data.contacts})} disabled={!data.contacts.length}><Download size={15}/> Export</button>
          <button className="primary" onClick={()=>edit(newContact(category))}><Plus size={17}/> Add contact</button></div>
      </div>
      <div className="directory-filters">
        <label className="search-field"><Search size={17}/><input type="search" aria-label="Search contacts" placeholder="Search contacts" value={query} onChange={event=>{setQuery(event.target.value);setPage(0)}}/></label>
        <label>Company<select value={company} onChange={event=>{setCompany(event.target.value);setPage(0)}}><option value="">All companies</option>{companies.map(item=><option key={item}>{item}</option>)}</select></label>
        <label>Birthday<select value={birthday} onChange={event=>{setBirthday(event.target.value);setPage(0)}}><option value="">Any month</option>{months.map((month,index)=><option key={month} value={String(index+1).padStart(2,'0')}>{month}</option>)}</select></label>
        <label>Sort<select value={sort} onChange={event=>{setSort(event.target.value as Sort);setPage(0)}}>{Object.entries(sortOptions).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
        <label className="check-label"><input type="checkbox" checked={favorite} onChange={event=>{setFavorite(event.target.checked);setPage(0)}}/> Favorites</label>
      </div>
      <div className="contact-list">
        {!rows.length&&<EmptyState>{matches.length?'No contacts match these filters.':'No '+category.toLowerCase()+' contacts yet.'}</EmptyState>}
        {rows.map(contact=><article className="address-row" key={contact.id}>
          <button className="contact-name" aria-controls="contact-detail" aria-pressed={openId===contact.id} onClick={()=>setOpenId(contact.id)}>
            <span className="mini-avatar">{contact.photo?<img src={contact.photo} alt=""/>:<UserRound size={17}/>}</span>
            <span><strong>{contact.name}</strong>{contact.fields.company&&<small>{contact.fields.company}</small>}<small>{contact.fields.phone||contact.fields.email}</small></span>
          </button>
          <button className="icon" aria-label={'Favorite '+contact.name} aria-pressed={contact.favorite} onClick={()=>toggleFavorite(contact)}><Star size={17} fill={contact.favorite?'currentColor':'none'}/></button>
        </article>)}
      </div>
      <div className="pagination"><span>{filtered.length?current*size+1:0}–{Math.min(filtered.length,(current+1)*size)} of {filtered.length} contacts</span>
        <div className="actions"><button className="icon bordered" aria-label="Previous contacts page" disabled={!current} onClick={()=>setPage(current-1)}><ChevronLeft size={17}/></button>
          <span>{current+1} / {pages}</span><button className="icon bordered" aria-label="Next contacts page" disabled={current+1>=pages} onClick={()=>setPage(current+1)}><ChevronRight size={17}/></button>
          <select aria-label="Contacts per page" value={size} onChange={event=>{setSize(Number(event.target.value));setPage(0)}}>{[10,20,50].map(limit=><option key={limit} value={limit}>{limit} / page</option>)}</select></div>
      </div>
    </StationerySurface>
    <StationerySurface kind="stationery-sheet" className="contact-detail" id="contact-detail" aria-label="Contact details">
      {selected?<><button className="text-button" onClick={()=>setOpenId('')}>Back to directory</button>
        <h2>{selected.name}</h2><p className="muted">{selected.category}</p>
        <div className="actions">
          <button className="secondary" aria-label={'Edit '+selected.name} onClick={()=>edit(selected)}><Pencil size={16}/> Edit</button>
          <button className="secondary" aria-label={'Delete '+selected.name} onClick={()=>setDeleteId(selected.id)}><Trash2 size={16}/> Delete</button>
        </div>
        <dl className="details-grid">
          {contactFields.filter(([key])=>selected.fields[key]).map(([key,label])=><div key={key}><dt>{label}</dt><dd>{selected.fields[key]}</dd></div>)}
          {selected.links.map((link,index)=><div key={index}><dt>{link.label}</dt><dd><a href={safeUrl(link.url)} target="_blank" rel="noreferrer">{link.url}</a></dd></div>)}
        </dl>
      </>:<p className="muted">Select a contact to open their details.</p>}
    </StationerySurface>
    </div>}
    {deleting&&<ConfirmDialog title={'Delete '+deleting.name+'?'} confirmLabel="Delete contact" onCancel={()=>setDeleteId('')} onConfirm={()=>remove(deleting)}><p>This removes the contact and their birthday from the planner.</p></ConfirmDialog>}
  </div>
}
