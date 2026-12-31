import {FeedbackFade} from '../feedback/FeedbackFade'
import {ConfirmButton,EmptyState,FieldError,SaveStatus} from '../Interaction'
import {useState,type FormEvent} from 'react'
import {EditorContent,useEditor} from '@tiptap/react'
import {Pencil,Plus,Search,X} from 'lucide-react'
import {dateTitle,isEdition} from '../calendar'
import {blankDocument,noteText} from '../notes/model'
import {textExtensions} from '../notes/text-extensions'
import {TextToolbar} from '../notes/TextToolbar'
import {PhotoField} from '../PlannerUI'
import {emptyDay,usePlanner} from '../planner-store'
import {moodOptions,type JournalEntry} from './model'
import {DateInput,Remove} from './shared'
import '../notes/notes.css'
import {StationerySurface} from '../Stationery'

const extensions=textExtensions(true)
function JournalEditor({entry,mood,save,existing,cancel}:{entry:JournalEntry;mood:string;save:(entry:JournalEntry,mood:string|undefined)=>void;existing:boolean;cancel:()=>void}) {
  const [draft,setDraft]=useState(entry)
  const [selectedMood,setMood]=useState(mood)
  const [moodChanged,setMoodChanged]=useState(false)
  const editor=useEditor({extensions,content:entry.body,shouldRerenderOnTransaction:true,
    editorProps:{attributes:{class:'note-prose',role:'textbox','aria-label':'Journal body','aria-multiline':'true'}}})
  function submit(event:FormEvent) {
    event.preventDefault()
    if(!editor||!isEdition(draft.date))return
    save({...draft,title:draft.title.trim()||'Journal entry',body:editor.getJSON()},moodChanged?selectedMood:undefined)
  }
  return <StationerySurface kind="stationery-sheet" className="journal-writing">
    <form id="journal-save" onSubmit={submit}>
      <div className="journal-entry-line">
        <input aria-label="Entry title" placeholder="Entry title" maxLength={140} value={draft.title} onChange={event=>setDraft({...draft,title:event.target.value})}/>
        {existing?<time dateTime={draft.date}>{dateTitle(draft.date,{month:'short',day:'numeric'})}</time>:<DateInput label="Journal date" required value={draft.date} change={value=>setDraft({...draft,date:value})}/>}
        <select aria-label="Journal mood" value={selectedMood} onChange={event=>{setMood(event.target.value);setMoodChanged(true)}}>
          <option value="">Mood</option>{moodOptions.map(([symbol,label])=><option value={label} key={label}>{symbol} {label}</option>)}
        </select>
      </div>
    </form>
    <div className="journal-editor"><EditorContent editor={editor}/></div>
    {editor&&<details className="journal-formatting"><summary>Formatting</summary><TextToolbar editor={editor} enterText={()=>{}} compact/></details>}
    <label className="journal-gratitude">Gratitude<textarea rows={2} maxLength={2000} value={draft.gratitude} onChange={event=>setDraft({...draft,gratitude:event.target.value})}/></label>
    <div className="memory-thumbnails">{draft.photos.map((photo,index)=><figure key={photo.id}><img src={photo.src} alt={'Journal photo '+(index+1)}/><ConfirmButton className="icon bordered" aria-label={'Remove journal photo '+(index+1)} title="Remove journal photo?" description="This clears the photo from the entry when you save it." confirmLabel="Remove photo" onConfirm={()=>setDraft(current=>({...current,photos:current.photos.filter(item=>item.id!==photo.id)}))}><X size={16}/></ConfirmButton></figure>)}</div>
    <PhotoField label="Add journal photo" photo="" onChange={src=>{if(src)setDraft(current=>({...current,photos:[...current.photos,{id:crypto.randomUUID(),src}]}))}}/>
    <details className="journal-formatting"><summary>Entry tags</summary><label>Tags<input maxLength={220} placeholder="Comma-separated" value={draft.tags} onChange={event=>setDraft({...draft,tags:event.target.value})}/></label></details>
    <div className="actions"><button className="primary" form="journal-save">Save journal entry</button><button type="button" className="secondary" onClick={cancel}>Cancel</button></div>
  </StationerySurface>
}
function JournalBody({entry}:{entry:JournalEntry}) {
  const editor=useEditor({extensions,content:entry.body,editable:false})
  return <EditorContent className="journal-reader" editor={editor}/>
}

export function JournalPage({date}:{date:string}) {
  const {data,save}=usePlanner()
  const [query,setQuery]=useState('')
  const [selected,setSelected]=useState(date)
  const [draft,setDraft]=useState<JournalEntry|null>(null)
  const [error,setError]=useState('')
  const [saved,setSaved]=useState(false)
  const entries=[...data.phase4.journal].sort((a,b)=>b.date.localeCompare(a.date))
  const matches=entries.filter(item=>[item.title,item.tags,item.gratitude,noteText(item.body),data.days[item.date]?.mood].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const entry=entries.find(item=>item.date===selected)??matches[0]
  function newEntry() {
    setSaved(false)
    setError('')
    setDraft(entries.find(item=>item.date===selected)??{date:selected,title:'',body:blankDocument,gratitude:'',tags:'',photos:[]})
  }
  function saveEntry(next:JournalEntry,mood:string|undefined) {
    if(next.date!==draft?.date&&entries.some(item=>item.date===next.date)) {setError('That date already has a journal entry. Choose it from the history to edit it.');return}
    if(save(previous=>({...previous,days:mood===undefined?previous.days:{...previous.days,[next.date]:{...(previous.days[next.date]??emptyDay),mood}},
      phase4:{...previous.phase4,journal:previous.phase4.journal.some(item=>item.date===next.date)?
        previous.phase4.journal.map(item=>item.date===next.date?next:item):[...previous.phase4.journal,next]}}))) {
      setDraft(null);setSelected(next.date);setError('');setSaved(true)
    }
  }
  return <div className="journal-spread">

    <div className="stack journal-page-content">
      {error&&draft&&<FieldError>{error}</FieldError>}
      {saved&&<SaveStatus>Journal entry saved.</SaveStatus>}
      {draft?<JournalEditor key={draft.date} entry={draft} mood={data.days[draft.date]?.mood??''} existing={entries.some(item=>item.date===draft.date)} save={saveEntry} cancel={()=>{setDraft(null);setError('')}}/>:
        entry?<StationerySurface kind="stationery-sheet" className="stack journal-writing">
          <div className="module-heading"><div><h2>{entry.title}</h2><p className="muted">{dateTitle(entry.date)}{data.days[entry.date]?.mood?' · '+data.days[entry.date].mood:''}</p></div>
            <div className="actions"><button className="secondary" onClick={()=>{setDraft(entry);setSaved(false)}}><Pencil size={15}/> Edit entry</button>
              <Remove label={entry.title} remove={()=>save(previous=>({...previous,phase4:{...previous.phase4,journal:previous.phase4.journal.filter(item=>item.date!==entry.date)}}))}/></div></div>
          <JournalBody key={entry.date} entry={entry}/>
          {entry.gratitude&&<div><h3>Gratitude</h3><p className="notes-print">{entry.gratitude}</p></div>}
          {entry.tags&&<p className="muted">Tags · {entry.tags}</p>}
          <div className="memory-thumbnails">{entry.photos.map((photo,index)=><img key={photo.id} src={photo.src} alt={'Journal photo '+(index+1)}/>)}</div>
        </StationerySurface>:<StationerySurface kind="stationery-sheet" className="journal-blank"><FeedbackFade><h2>Your journal</h2><p className="muted">Start a page for {dateTitle(selected,{month:'long',day:'numeric'})}.</p></FeedbackFade></StationerySurface>}
      {!draft&&<button className="primary fit" onClick={newEntry}><Plus size={16}/> Write entry</button>}
    </div>
    <details className="ruled-ledger journal-history"><summary>Journal history</summary><div className="stack">
      <DateInput label="Write for date" value={selected} change={value=>{if(isEdition(value)){setSelected(value);setDraft(null);setSaved(false)}}}/>
      <label className="search-field"><Search size={16}/><input type="search" aria-label="Search journal" placeholder="Search entries" value={query} onChange={event=>setQuery(event.target.value)}/></label>
      <div className="module-nav">{matches.map(item=><button key={item.date} aria-pressed={entry?.date===item.date} onClick={()=>{setSelected(item.date);setDraft(null);setSaved(false)}}>
        <span>{item.title}</span><span>{dateTitle(item.date,{month:'short',day:'numeric'})}</span></button>)}</div>
      {!matches.length&&<EmptyState>No matching entries.</EmptyState>}
    </div></details>
  </div>
}
