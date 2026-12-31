import {playInteraction} from '../sound'
import {EmptyState,FieldError,SaveStatus} from '../Interaction'
import {StationerySurface} from '../Stationery'
import {useEffect,useLayoutEffect,useRef,useState,type FormEvent} from 'react'
import {ArrowUpRight,ImagePlus,Pencil,Star} from 'lucide-react'
import {emptyDay,usePlanner} from '../planner-store'
import {isEdition} from '../calendar'
import {frame,type ArtObject} from '../notes/model'
import {PhotoField} from '../PlannerUI'
import {builtInStickers,stickerPacks,type Sticker,type StickerPack} from './model'
import {DateInput,Remove,usePhase4} from './shared'

export function stickerObject(sticker:Sticker,x:number,y:number):ArtObject {
  return sticker.src?{...frame(x,y,100,100),kind:'image',src:sticker.src,crop:0,cropX:50,cropY:50,caption:''}:
    {...frame(x,y,92,92),kind:'sticker',symbol:sticker.symbol}
}
export function StickersPage({date}:{date:string}) {
  const {data,save}=usePlanner()
  const {phase,update}=usePhase4()
  const [pack,setPack]=useState('')
  const [query,setQuery]=useState('')
  const [visibleCount,setVisibleCount]=useState(24)
  const more=useRef<HTMLButtonElement>(null)
  const preview=useRef<HTMLDialogElement>(null)
  const [favorites,setFavorites]=useState(false)
  const [selection,setSelection]=useState<Sticker|null>(null)
  const [draft,setDraft]=useState<Sticker|null>(null)
  const [target,setTarget]=useState<'Note'|'Daily planner'>('Note')
  const [day,setDay]=useState(date)
  const [noteId,setNoteId]=useState(data.notes.pages[0]?.id??'')
  const [receipt,setReceipt]=useState<{text:string;href:string}|null>(null)
  const [error,setError]=useState('')
  const catalog=[...phase.stickers,...builtInStickers]
  const items=catalog.filter(item=>(!pack||item.pack===pack)&&(!favorites||phase.favoriteStickers.includes(item.id))&&item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  useEffect(()=>{
    const button=more.current
    if(!button||selection||draft) return
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting) setVisibleCount(count=>count+24)
    },{rootMargin:'100px'})
    observer.observe(button)
    return ()=>observer.disconnect()
  },[visibleCount,items.length,selection,draft])

  useLayoutEffect(()=>{
    const dialog=preview.current
    if(!dialog) return
    dialog.showModal()
    return ()=>dialog.close()
  },[selection])
  function favorite(id:string) {
    update(previous=>({...previous,favoriteStickers:previous.favoriteStickers.includes(id)?
      previous.favoriteStickers.filter(item=>item!==id):[...previous.favoriteStickers,id]}))
  }
  function saveCustom(event:FormEvent) {
    event.preventDefault()
    if(!draft?.name.trim())return
    if(!draft.src){setError('Choose an image for this sticker.');return}
    const next={...draft,name:draft.name.trim()}
    if(update(previous=>({...previous,stickers:previous.stickers.some(item=>item.id===next.id)?
      previous.stickers.map(item=>item.id===next.id?next:item):[...previous.stickers,next]}))) {
      setDraft(null);setPack(next.pack);setFavorites(false);setQuery('');setError('')
    }
  }
  function place(event:FormEvent) {
    event.preventDefault()
    if(!selection)return
    const sticker=selection
    if(target==='Note') {
      const page=data.notes.pages.find(item=>item.id===noteId)
      if(!page)return
      if(save(previous=>({...previous,notes:{...previous.notes,pages:previous.notes.pages.map(note=>note.id===noteId?
        {...note,updatedAt:Math.max(note.updatedAt+1,Date.now()),art:[...note.art,stickerObject(sticker,320+(note.art.length%4)*45,220+(note.art.length%5)*30)]}:note)}}))) {
        playInteraction('completion')
        setReceipt({text:'Sticker placed in '+page.title+'.',href:'#notes/'+noteId})
        setSelection(null)
      }
    } else if(isEdition(day)&&save(previous=>{
      const current=previous.days[day]??emptyDay
      return {...previous,days:{...previous.days,[day]:{...current,stickers:[...current.stickers,{id:crypto.randomUUID(),symbol:sticker.symbol,src:sticker.src,label:sticker.name}]}}}
    })) {
      playInteraction('completion')
      setReceipt({text:'Sticker placed in the daily planner.',href:'#daily-planner/'+day})
      setSelection(null)
    }
  }
  return <div className="stack">
    <StationerySurface kind="stationery-sheet" className="sticker-catalog stack">
      <div className="module-heading"><h2>Sticker library</h2>
        <button className="primary" onClick={()=>{setError('');setDraft({id:crypto.randomUUID(),name:'',pack:'Flowers',symbol:'',src:''})}}><ImagePlus size={17}/> Upload sticker</button></div>
      <div className="sticker-filters">
        <label>Search by name<input type="search" aria-label="Search stickers" value={query} onChange={event=>{setQuery(event.target.value);setVisibleCount(24)}}/></label>
        <label>Pack<select aria-label="Sticker pack" value={pack} onChange={event=>{setPack(event.target.value);setVisibleCount(24)}}><option value="">All packs</option>{stickerPacks.map(item=><option key={item}>{item}</option>)}</select></label>
        <label className="check-label"><input type="checkbox" checked={favorites} onChange={event=>{setFavorites(event.target.checked);setVisibleCount(24)}}/> Favorites only</label>
      </div>
      {draft&&<form className="module-editor stack" onSubmit={saveCustom}>
        <h2>{phase.stickers.some(item=>item.id===draft.id)?'Edit sticker':'Custom sticker'}</h2>
        <div className="fields"><label>Sticker name<input autoFocus required maxLength={100} value={draft.name} onChange={event=>setDraft({...draft,name:event.target.value})}/></label>
          <label>Assign pack<select aria-label="Assign sticker pack" value={draft.pack} onChange={event=>setDraft({...draft,pack:event.target.value as StickerPack})}>{stickerPacks.map(item=><option key={item}>{item}</option>)}</select></label></div>
        <PhotoField label="Sticker image" photo={draft.src} preserveAlpha onChange={src=>setDraft(current=>current?{...current,src}:current)}/>
        {error&&<FieldError>{error}</FieldError>}
        <div className="actions"><button className="primary">Save sticker</button><button className="secondary" type="button" onClick={()=>setDraft(null)}>Cancel</button></div>
      </form>}
      {selection&&<dialog ref={preview} className="stationery-sheet sticker-preview" aria-labelledby="sticker-placement-title" onCancel={event=>{event.preventDefault();setSelection(null)}}>
        <form className="stack" onSubmit={place}>
        <h2 id="sticker-placement-title">Place {selection.name}</h2>
        {selection.src?<img src={selection.src} alt={selection.name}/>:<span className="sticker-symbol" aria-hidden="true">{selection.symbol}</span>}
        <div className="fields">
          <label>Destination<select aria-label="Sticker destination" value={target} onChange={event=>setTarget(event.target.value as 'Note'|'Daily planner')}><option>Note</option><option>Daily planner</option></select></label>
          {target==='Note'?<label>Note page<select aria-label="Sticker note page" value={noteId} onChange={event=>setNoteId(event.target.value)}>{!data.notes.pages.length&&<option value="">Create a page in Notes first</option>}{data.notes.pages.map(item=><option key={item.id} value={item.id}>{item.title||'Untitled page'}</option>)}</select></label>:
            <DateInput label="Sticker date" value={day} change={setDay} required/>}</div>
        {target==='Note'&&<p className="muted">Move, resize or rotate the layer in the destination note.</p>}
        <div className="actions"><button className="primary" disabled={target==='Note'&&!noteId}>Place sticker</button><button className="secondary" type="button" onClick={()=>setSelection(null)}>Cancel</button></div>
        </form>
      </dialog>}
      {receipt&&<SaveStatus className="sticker-placement-status">{receipt.text} <a className="text-button" href={receipt.href}>Open page <ArrowUpRight size={15}/></a></SaveStatus>}
      {!items.length&&<EmptyState>No stickers match this view.</EmptyState>}
      <div className="sticker-gallery">{items.slice(0,visibleCount).map(item=>{
        const custom=Boolean(item.src)
        const starred=phase.favoriteStickers.includes(item.id)
        return <article key={item.id}><button className="sticker-choose" aria-label={'Use '+item.name} onClick={()=>{setSelection(item);setReceipt(null);setNoteId(data.notes.pages.some(page=>page.id===noteId)?noteId:data.notes.pages[0]?.id??'')}}>
          {custom?<img src={item.src} alt=""/>:<span className="sticker-symbol" aria-hidden="true">{item.symbol}</span>}<strong>{item.name}</strong></button>
          <div className="actions"><button className="icon" aria-pressed={starred} aria-label={'Favorite '+item.name} onClick={()=>favorite(item.id)}><Star size={17} fill={starred?'currentColor':'none'}/></button>
            {custom&&<><button className="icon" aria-label={'Edit '+item.name} onClick={()=>{setDraft(item);setError('')}}><Pencil size={15}/></button>
              <Remove label={item.name} remove={()=>update(previous=>({...previous,stickers:previous.stickers.filter(sticker=>sticker.id!==item.id),favoriteStickers:previous.favoriteStickers.filter(id=>id!==item.id)}))}/></>}</div>
        </article>
      })}</div>
      {visibleCount<items.length&&<button ref={more} className="secondary fit" onClick={()=>setVisibleCount(count=>count+24)}>Show more stickers</button>}
    </StationerySurface>
  </div>
}
