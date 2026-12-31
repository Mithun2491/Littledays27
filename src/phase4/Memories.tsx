import {FeedbackFade} from '../feedback/FeedbackFade'
import {EmptyState,FieldError} from '../Interaction'
import {useState,type FormEvent} from 'react'
import {Album as AlbumIcon,ImagePlus,Pencil,Plus} from 'lucide-react'
import {dateTitle,isEdition} from '../calendar'
import {StationerySurface} from '../Stationery'
import {PhotoField} from '../PlannerUI'
import {usePlanner} from '../planner-store'
import type {Album,Memory} from './model'
import {DateInput,Remove,usePhase4} from './shared'

export function MemoriesPage({date}:{date:string}) {
  const {data}=usePlanner()
  const {phase,update}=usePhase4()
  const [selected,setSelected]=useState('')
  const [albumDraft,setAlbumDraft]=useState<Album|null>(null)
  const [photoDraft,setPhotoDraft]=useState<Memory|null>(null)
  const [search,setSearch]=useState('')
  const [memoryId,setMemoryId]=useState('')
  const [dateIndex,setDateIndex]=useState(false)
  const [indexedDate,setIndexedDate]=useState('')
  const [problem,setProblem]=useState('')
  const album=phase.albums.find(item=>item.id===selected)??phase.albums[0]
  const dates=[...new Set(phase.memories.map(item=>item.date))].sort().reverse()
  const currentDate=dates.includes(indexedDate)?indexedDate:dates[0]
  const memory=phase.memories.find(item=>item.id===memoryId)
  const memories=phase.memories.filter(item=>(dateIndex?item.date===currentDate:item.albumId===album?.id)&&item.caption.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b)=>b.date.localeCompare(a.date))
  function saveAlbum(event:FormEvent) {
    event.preventDefault()
    if(!albumDraft?.title.trim())return
    const next={...albumDraft,title:albumDraft.title.trim()}
    if(update(previous=>({...previous,albums:previous.albums.some(item=>item.id===next.id)?
      previous.albums.map(item=>item.id===next.id?next:item):[...previous.albums,next]}))) {
      setSelected(next.id);setAlbumDraft(null)
    }
  }
  function savePhoto(event:FormEvent) {
    event.preventDefault()
    if(!photoDraft||!isEdition(photoDraft.date)||!phase.albums.some(item=>item.id===photoDraft.albumId))return
    if(!photoDraft.src){setProblem('Choose a photo to save this memory.');return}
    if(update(previous=>({...previous,memories:previous.memories.some(item=>item.id===photoDraft.id)?
      previous.memories.map(item=>item.id===photoDraft.id?photoDraft:item):[...previous.memories,photoDraft]}))) {
      setSelected(photoDraft.albumId);setMemoryId(photoDraft.id);setPhotoDraft(null);setProblem('')
    }
  }
  return <div className="memory-album-spread stack">
    <StationerySurface kind="ruled-ledger" className="memory-index stack">
      <div className="module-heading"><h2>Collections</h2><button className="primary" onClick={()=>setAlbumDraft({id:crypto.randomUUID(),title:'',layout:'Gallery'})}><Plus size={16}/> New collection</button></div>
      <div className="module-nav">{phase.albums.map(item=><button key={item.id} aria-pressed={item.id===album?.id} onClick={()=>{setSelected(item.id);setDateIndex(false);setMemoryId('');setPhotoDraft(null);setSearch('')}}>
        <span><AlbumIcon size={15}/> {item.title}</span><span>{phase.memories.filter(photo=>photo.albumId===item.id).length}</span></button>)}</div>
      {!phase.albums.length&&<FeedbackFade><EmptyState>Create a collection to gather photos and captions.</EmptyState></FeedbackFade>}
      {dates.length>0&&<div className="actions">
        <button className="text-button" aria-pressed={dateIndex} onClick={()=>{setDateIndex(!dateIndex);setMemoryId('')}}>{dateIndex?'View collection':'Browse by date'}</button>
        {dateIndex&&<label>Memory day<select value={currentDate} onChange={event=>{setIndexedDate(event.target.value);setMemoryId('')}}>{dates.map(day=><option key={day} value={day}>{dateTitle(day)}</option>)}</select></label>}
      </div>}
    </StationerySurface>
    <div className="stack">
      {albumDraft&&<form className="stationery-sheet page-panel stack" onSubmit={saveAlbum}>
        <h2>{phase.albums.some(item=>item.id===albumDraft.id)?'Edit collection':'New collection'}</h2>
        <div className="fields"><label>Collection name<input autoFocus required maxLength={120} value={albumDraft.title} onChange={event=>setAlbumDraft({...albumDraft,title:event.target.value})}/></label>
          <label>Layout<select aria-label="Collection layout" value={albumDraft.layout} onChange={event=>setAlbumDraft({...albumDraft,layout:event.target.value as Album['layout']})}><option>Gallery</option><option>Scrapbook</option></select></label></div>
        <div className="actions"><button className="primary">Save collection</button><button type="button" className="secondary" onClick={()=>setAlbumDraft(null)}>Cancel</button></div>
      </form>}
      {photoDraft&&<form className="stationery-sheet page-panel stack" onSubmit={savePhoto}>
        <h2>{phase.memories.some(item=>item.id===photoDraft.id)?'Edit memory':'New memory'}</h2>
        <PhotoField label="Memory photo" photo={photoDraft.src} onChange={src=>{setPhotoDraft(current=>current?{...current,src}:current);setProblem('')}}/>
        {!!data.days[photoDraft.date]?.photos.length&&<div className="memory-thumbnails">{data.days[photoDraft.date].photos.map((photo,index)=><button type="button" className="bordered" key={photo.id} aria-label={'Use daily photo '+(index+1)} onClick={()=>setPhotoDraft({...photoDraft,src:photo.src})}><img src={photo.src} alt=""/></button>)}</div>}
        <div className="fields"><DateInput label="Memory date" required value={photoDraft.date} change={value=>setPhotoDraft({...photoDraft,date:value})}/>
          <label>Collection<select aria-label="Memory collection" value={photoDraft.albumId} onChange={event=>setPhotoDraft({...photoDraft,albumId:event.target.value})}>{phase.albums.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
          <label className="wide">Caption<textarea rows={3} maxLength={1000} value={photoDraft.caption} onChange={event=>setPhotoDraft({...photoDraft,caption:event.target.value})}/></label></div>
        {problem&&<FieldError>{problem}</FieldError>}
        <div className="actions"><button className="primary">Save memory</button><button type="button" className="secondary" onClick={()=>setPhotoDraft(null)}>Cancel</button></div>
      </form>}
      {album&&<section className="stationery-sheet page-panel stack">
        <div className="module-heading"><h2>{dateIndex&&currentDate?dateTitle(currentDate):album.title}</h2><div className="actions">
          <button className="primary" onClick={()=>{setPhotoDraft({id:crypto.randomUUID(),albumId:album.id,date,caption:'',src:''});setProblem('')}}><ImagePlus size={16}/> Add memory</button>
          <button className="icon bordered" aria-label="Edit collection" onClick={()=>setAlbumDraft(album)}><Pencil size={16}/></button>
          <Remove label={'collection '+album.title+' and its photos'} remove={()=>update(previous=>({...previous,albums:previous.albums.filter(item=>item.id!==album.id),memories:previous.memories.filter(item=>item.albumId!==album.id)}))}/></div></div>
        <label>Find a caption<input type="search" value={search} onChange={event=>setSearch(event.target.value)}/></label>
        {memory&&!photoDraft&&<StationerySurface kind="agenda-sheet" className="memory-detail" aria-label="Memory details">
          <h3>{memory.caption||dateTitle(memory.date)}</h3>
          <img src={memory.src} alt="Selected memory"/>
          <div className="actions">
            <button className="secondary" onClick={()=>{setPhotoDraft(memory);setProblem('')}}>Edit memory</button>
            <a className="secondary" href={memory.src} download={'little-days-memory-'+memory.date+'.jpg'}>Download photo</a>
            <Remove label={'memory '+(memory.caption||memory.date)} remove={()=>update(previous=>({...previous,memories:previous.memories.filter(item=>item.id!==memory.id)}))}/>
            <button className="text-button" onClick={()=>setMemoryId('')}>Close details</button>
          </div>
        </StationerySurface>}
        <div className={'memory-gallery album-plates '+(album.layout==='Scrapbook'?'scrapbook':'')}>{memories.map(item=><figure key={item.id}>
          <button className="memory-photo-button" aria-label={'View memory '+(item.caption||item.date)} aria-pressed={memoryId===item.id} onClick={()=>setMemoryId(item.id)}><img src={item.src} loading="lazy" alt={item.caption||'Memory from '+item.date}/></button>
          <figcaption><p>{item.caption}</p><time className="module-meta" dateTime={item.date}>{dateTitle(item.date,{month:'short',day:'numeric',year:'numeric'})}</time></figcaption>
        </figure>)}</div>
        {!memories.length&&<FeedbackFade><EmptyState>No photos in this view.</EmptyState></FeedbackFade>}
      </section>}
    </div>
  </div>
}
