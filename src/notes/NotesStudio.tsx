import {ConfirmDialog,EmptyState} from '../Interaction'
import {useLayoutEffect,useRef,useState,type FormEvent} from 'react'
import {ArrowDown,ArrowUp,BookOpen,FileText,LibraryBig,Pencil,Pin,Plus,Search,Trash2,X} from 'lucide-react'
import {usePlanner} from '../planner-store'
import {newPage,noteText,type NotePage} from './model'
import {NotesEditor} from './NotesEditor'
import './notes.css'

export default function NotesStudio() {
  const {data,save}=usePlanner()
  const {notebooks,pages}=data.notes
  const linked=pages.find(item=>item.id===location.hash.split('/')[1])
  const [bookId,setBookId]=useState(linked?.notebookId??notebooks[0]?.id??'')
  const activeBook=notebooks.find(item=>item.id===bookId)??notebooks[0]
  const [pageId,setPageId]=useState(linked?.id??'')
  const bookPages=pages.filter(item=>item.notebookId===activeBook?.id)
  const activePage=bookPages.find(item=>item.id===pageId)??bookPages[0]
  const [query,setQuery]=useState('')
  const [onlyPinned,setOnlyPinned]=useState(false)
  const [libraryOpen,setLibraryOpen]=useState(false)
  const library=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    if(!libraryOpen)return
    const dialog=library.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[libraryOpen])
  const [rename,setRename]=useState<'new'|'rename'|''>('')
  const [title,setTitle]=useState('')
  const [confirm,setConfirm]=useState<'page'|'book'|''>('')
  const search=query.trim().toLocaleLowerCase()
  const visible=(search?pages:bookPages).filter(item=>{
    const bookTitle=notebooks.find(book=>book.id===item.notebookId)?.title??''
    return (!onlyPinned||item.pinned)&&(!search||[item.title,...item.tags,bookTitle,noteText(item.text)].join(' ').toLocaleLowerCase().includes(search))
  })
  function choose(page:NotePage) {
    setBookId(page.notebookId)
    setPageId(page.id)
    setLibraryOpen(false)
    setConfirm('')
  }
  function addPage() {
    if(!activeBook)return
    const page=newPage(activeBook.id)
    if(save(previous=>({...previous,notes:{...previous.notes,pages:[...previous.notes.pages,page]}}))) {
      setQuery('')
      setOnlyPinned(false)
      choose(page)
    }
  }
  function saveBook(event:FormEvent) {
    event.preventDefault()
    const name=title.trim()
    if(!name)return
    if(rename==='new') {
      const book={id:crypto.randomUUID(),title:name}
      const page=newPage(book.id)
      if(!save(previous=>({...previous,notes:{notebooks:[...previous.notes.notebooks,book],pages:[...previous.notes.pages,page]}}))) return
      setQuery('')
      setOnlyPinned(false)
      choose(page)
    } else {
      if(!save(previous=>({...previous,notes:{...previous.notes,notebooks:previous.notes.notebooks.map(item=>item.id===activeBook?.id?{...item,title:name}:item)}})))return
    }
    setRename('')
  }
  function deleteSelection() {
    const deletingBook=confirm==='book'
    if(save(previous=>({...previous,notes:{
      notebooks:deletingBook?previous.notes.notebooks.filter(item=>item.id!==activeBook?.id):previous.notes.notebooks,
      pages:previous.notes.pages.filter(item=>deletingBook?item.notebookId!==activeBook?.id:item.id!==activePage?.id),
    }}))) {setPageId('');return true}
    return false
  }
  function move(step:number) {
    if(!activePage)return
    const index=bookPages.findIndex(item=>item.id===activePage.id)
    const destination=bookPages[index+step]
    if(!destination)return
    save(previous=>{
      const pages=[...previous.notes.pages]
      const from=pages.findIndex(page=>page.id===activePage.id)
      const to=pages.findIndex(page=>page.id===destination.id)
      if(from<0||to<0)return previous
      const [moving]=pages.splice(from,1)
      pages.splice(to,0,moving)
      return {...previous,notes:{...previous.notes,pages}}
    })
  }
  const libraryButton=<button className="notes-tool note-library-toggle no-print" aria-label="Notebook list" aria-haspopup="dialog" onClick={()=>setLibraryOpen(true)}><LibraryBig size={17}/> <span>Library</span></button>
  return <div className="notes-studio">
    {libraryOpen&&<dialog ref={library} className="note-library-dialog no-print" aria-labelledby="notebook-library-title" onCancel={event=>{event.preventDefault();setLibraryOpen(false)}}>
      <div className="note-library">
      <div className="note-library-heading"><h2 id="notebook-library-title">Notebook library</h2><button className="icon bordered" aria-label="New notebook" title="New notebook" onClick={()=>{setTitle('');setRename('new')}}><Plus size={18}/></button><button className="icon" aria-label="Close library" onClick={()=>setLibraryOpen(false)}><X size={18}/></button></div>
      <label className="search-field"><Search size={17}/><input type="search" aria-label="Search notes" placeholder="Search notes" value={query} onChange={event=>setQuery(event.target.value)}/></label>
      {rename&&<form className="notebook-form" onSubmit={saveBook}>
        <label>Notebook name<input required maxLength={80} autoFocus value={title} onChange={event=>setTitle(event.target.value)}/></label>
        <div className="actions"><button className="primary">{rename==='new'?'Create notebook':'Save name'}</button><button className="icon bordered" type="button" aria-label="Cancel notebook edit" onClick={()=>setRename('')}><X size={16}/></button></div>
      </form>}
      <nav aria-label="Notebooks" className="notebook-list">
        {notebooks.map(item=><button aria-pressed={item.id===activeBook?.id} data-sound={item.id===activeBook?.id?undefined:'page'} key={item.id} onClick={()=>{setBookId(item.id);setPageId('');setQuery('');setConfirm('');setRename('')}}><BookOpen size={16}/><span>{item.title}</span></button>)}
      </nav>
      {activeBook&&<div className="actions library-actions">
        <button className="icon" title="Rename notebook" aria-label="Rename notebook" onClick={()=>{setTitle(activeBook.title);setRename('rename')}}><Pencil size={15}/></button>
        <button className="icon" title="Delete notebook" aria-label="Delete notebook" onClick={()=>setConfirm('book')}><Trash2 size={15}/></button>
      </div>}
      <div className="note-library-heading page-list-heading"><h2>{search?'Search results':'Pages'}</h2>
        <button className="icon" aria-label="Pinned pages only" title="Pinned pages only" aria-pressed={onlyPinned} onClick={()=>setOnlyPinned(!onlyPinned)}><Pin size={16}/></button>
        <button className="icon bordered" aria-label="New note page" title="New note page" disabled={!activeBook} onClick={addPage}><Plus size={18}/></button>
      </div>
      <nav aria-label="Note pages" className="notebook-list">
        {visible.map(item=><button aria-pressed={item.id===activePage?.id} data-sound={item.id===activePage?.id?undefined:'page'} key={item.id} onClick={()=>choose(item)}><FileText size={15}/><span>{item.title.trim()||'Untitled page'}</span>{item.pinned&&<Pin size={13}/>}</button>)}
      </nav>
      {!visible.length&&<EmptyState>{search||onlyPinned?'No matching pages.':'No pages yet.'}</EmptyState>}
      {activePage&&<div className="actions library-actions">
        <button className="icon" title="Move page up" aria-label="Move page up" disabled={bookPages[0]?.id===activePage.id} onClick={()=>move(-1)}><ArrowUp size={16}/></button>
        <button className="icon" title="Move page down" aria-label="Move page down" disabled={bookPages.at(-1)?.id===activePage.id} onClick={()=>move(1)}><ArrowDown size={16}/></button>
        <button className="icon" title="Delete page" aria-label="Delete page" onClick={()=>setConfirm('page')}><Trash2 size={15}/></button>
      </div>}
      {confirm&&<ConfirmDialog title={confirm==='book'?'Delete notebook?':'Delete page?'} confirmLabel={confirm==='book'?'Delete notebook':'Delete page'} onCancel={()=>setConfirm('')} onConfirm={deleteSelection}>
        <p>{confirm==='book'?'This deletes '+activeBook?.title+' and all '+bookPages.length+' pages in it.':'This deletes '+(activePage?.title||'the selected page')+' and its contents.'}</p>
      </ConfirmDialog>}
      </div>
    </dialog>}
    {activePage?<NotesEditor key={activePage.id} page={activePage} libraryButton={libraryButton}/>:<section className="panel page-panel notes-empty">
      <h2>{activeBook?'No page open':'No notebook open'}</h2>
      <button className="primary" onClick={()=>{if(activeBook)addPage();else {setTitle('');setRename('new');setLibraryOpen(true)}}}><Plus size={17}/>{activeBook?'Create a page':'Create a notebook'}</button>
      {libraryButton}
    </section>}
  </div>
}
