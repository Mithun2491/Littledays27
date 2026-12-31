import {FeedbackFade} from '../feedback/FeedbackFade'
import {ConfirmDialog,FieldError} from '../Interaction'
import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type KeyboardEvent,type ReactNode} from 'react'
import {EditorContent,useEditor} from '@tiptap/react'
import {ArrowDown,ArrowUp,Copy,Download,Eraser,Highlighter,ImagePlus,Layers3,Lock,MousePointer2,Pen,Pin,Printer,Redo2,Shapes,SmilePlus,Trash2,Type,Undo2,Unlock} from 'lucide-react'
import {loadPhoto} from '../planner-store'
import {ArtLayer,type Tool} from './ArtLayer'
import {cloneObject,frame,normalizedDegrees,pageWidth,papers,safeName,shapes,stickers,type ArtObject,type NotePage,type Paper,type Point,type Shape} from './model'
import {TextToolbar} from './TextToolbar'
import {useNoteDraft} from './useNoteDraft'
import {textExtensions} from './text-extensions'

const tools=[
  ['pen','Pen',Pen],['highlighter','Highlighter',Highlighter],
  ['eraser','Eraser',Eraser],['shape','Shape',Shapes],
] as const
const noteExtensions=textExtensions(false)
const statuses={saved:'Saved on this device',pending:'Saving…',unavailable:'Changes could not be saved',conflict:'This page changed in another tab'}

function useCompact() {
  const [compact,setCompact]=useState(()=>window.matchMedia('(max-width:1120px)').matches)
  useEffect(()=>{
    const query=window.matchMedia('(max-width:1120px)')
    const update=()=>setCompact(query.matches)
    query.addEventListener('change',update)
    return ()=>query.removeEventListener('change',update)
  },[])
  return compact
}

function objectName(item:ArtObject) {
  if(item.kind==='image')return item.caption||'Image'
  if(item.kind==='shape')return item.shape
  if(item.kind==='sticker')return item.symbol+' Sticker'
  return item.highlight?'Highlighter stroke':'Pen stroke'
}
function Inspector({object,change,reorder,duplicate,remove}:{object:ArtObject;change:(update:(item:ArtObject)=>ArtObject,key?:string)=>void;
  reorder:(step:number)=>void;duplicate:()=>void;remove:()=>void}) {
  return <section className="notes-inspector no-print" aria-label="Selected object">
    <div className="inspector-top"><strong>{objectName(object)}</strong><div className="actions">
      <button className="icon bordered" aria-label={object.locked?'Unlock layer':'Lock layer'} title={object.locked?'Unlock layer':'Lock layer'}
        onClick={()=>change(item=>({...item,locked:!item.locked}))}>{object.locked?<Unlock size={16}/>:<Lock size={16}/>}</button>
      <button className="icon bordered" aria-label="Bring layer forward" title="Bring forward" disabled={object.locked} onClick={()=>reorder(1)}><ArrowUp size={16}/></button>
      <button className="icon bordered" aria-label="Send layer backward" title="Send backward" disabled={object.locked} onClick={()=>reorder(-1)}><ArrowDown size={16}/></button>
      <button className="icon bordered" aria-label="Duplicate layer" title="Duplicate layer" onClick={duplicate}><Copy size={16}/></button>
      <button className="icon bordered" aria-label="Delete layer" title="Delete layer" disabled={object.locked} onClick={remove}><Trash2 size={16}/></button>
    </div></div>
    <div className="inspector-fields">
      {([['x','Horizontal position',0,800],['y','Vertical position',0,12000],['width','Width',4,800],['height','Height',4,12000],['rotation','Rotation',0,359]] as const).map(([key,label,min,max])=>
        <label key={key}>{label}<input key={object.id+Math.round(object[key])} aria-label={label} type="number" min={min} max={max} disabled={object.locked} defaultValue={Math.round(object[key])}
          onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur()}}
          onBlur={event=>{
            const entered=event.currentTarget.valueAsNumber
            const value=!Number.isFinite(entered)?Math.round(object[key]):key==='rotation'?normalizedDegrees(entered):Math.round(Math.max(min,Math.min(max,entered)))
            event.currentTarget.value=String(value)
            if(value!==Math.round(object[key]))change(item=>({...item,[key]:value}),key)
          }}/></label>)}
    </div>
    {object.kind==='image'&&<div className="inspector-fields image-fields">
      <label>Crop image ({object.crop}%)<input aria-label="Crop image" type="range" min="0" max="40" disabled={object.locked} value={object.crop}
        onChange={event=>{const crop=Number(event.target.value);change(item=>item.kind==='image'?{...item,crop}:item,'crop')}}/></label>
      {([['cropX','Crop horizontal'],['cropY','Crop vertical']] as const).map(([key,label])=><label key={key}>{label}<input aria-label={label} type="range" min="0" max="100" disabled={object.locked||object.crop===0} value={object[key]}
        onChange={event=>{const value=Number(event.target.value);change(item=>item.kind==='image'?{...item,[key]:value}:item,key)}}/></label>)}
      <label>Image caption<input maxLength={100} disabled={object.locked} value={object.caption} onChange={event=>{
        const caption=event.target.value;change(item=>item.kind==='image'?{...item,caption}:item,'caption')
      }}/></label>
    </div>}
  </section>
}

export function NotesEditor({page,libraryButton}:{page:NotePage;libraryButton:ReactNode}) {
  const model=useNoteDraft(page)
  const {draft,change,history}=model
  const compact=useCompact()
  const [tool,setTool]=useState<Tool>('type')
  const [toolsOpen,setToolsOpen]=useState(false)
  const mode=tool==='type'?'Type':tool==='select'?'Select':'Draw'
  const contextVisible=!compact||toolsOpen
  const [stroke,setStroke]=useState('#344f70')
  const [weight,setWeight]=useState(4)
  const [shape,setShape]=useState<Shape>('Rectangle')
  const [selected,setSelected]=useState('')
  const [deleting,setDeleting]=useState<ArtObject|null>(null)
  const [stickerOpen,setStickerOpen]=useState(false)
  const [layersOpen,setLayersOpen]=useState(false)
  const [toast,setToast]=useState('')
  const [exporting,setExporting]=useState(false)
  const [loadingImage,setLoadingImage]=useState(false)
  const [paperWidth,setPaperWidth]=useState(800)
  const paper=useRef<HTMLDivElement>(null)
  const photoInput=useRef<HTMLInputElement>(null)
  const logicalHeight=useRef(1050)
  const onArtHeight=useRef((height:number)=>{logicalHeight.current=height}).current
  const onEditorChange=useRef(change)
  onEditorChange.current=change
  const editor=useEditor({
    extensions:noteExtensions,
    content:page.text,
    shouldRerenderOnTransaction:true,
    editorProps:{attributes:{class:'note-prose',role:'textbox','aria-label':'Note body','aria-multiline':'true'}},
    onUpdate:({editor:updated})=>onEditorChange.current(current=>({...current,text:updated.getJSON()}),'text'),
  })
  const object=draft.art.find(item=>item.id===selected)
  const displayTitle=draft.title.trim()||'Untitled page'

  useLayoutEffect(()=>{
    const element=paper.current
    if(!element) return
    const observer=new ResizeObserver(([entry])=>setPaperWidth(entry.contentRect.width))
    observer.observe(element)
    return ()=>observer.disconnect()
  },[])

  function undoRedo(direction:'undo'|'redo') {
    const next=history(direction)
    if(next&&editor&&JSON.stringify(editor.getJSON())!==JSON.stringify(next.text)) editor.commands.setContent(next.text,{emitUpdate:false})
  }
  function historyShortcut(event:KeyboardEvent) {
    if(!(event.metaKey||event.ctrlKey)||event.altKey)return
    const key=event.key.toLowerCase()
    if(key!=='z'&&key!=='y')return
    event.preventDefault()
    undoRedo(key==='y'||event.shiftKey?'redo':'undo')
  }
  function choose(next:Tool) {
    setTool(next)
    if(next==='type') editor?.commands.focus(undefined,{scrollIntoView:false})
  }
  function addObject(item:ArtObject) {
    change(current=>({...current,art:[...current.art,item]}))
    setSelected(item.id)
    setTool('select')
    setLayersOpen(true)
    setToolsOpen(true)
  }
  function editObject(update:(item:ArtObject)=>ArtObject,key='') {
    change(current=>({...current,art:current.art.map(item=>item.id===selected?update(item):item)}),key?'object-'+selected+'-'+key:'')
  }
  function reorder(step:number) {
    const index=draft.art.findIndex(item=>item.id===selected)
    const target=index+step
    if(index<0||target<0||target>=draft.art.length) return
    change(current=>{
      const art=[...current.art]
      const from=art.findIndex(item=>item.id===selected)
      const to=from+step
      const item=art[from]
      art[from]=art[to]
      art[to]=item
      return {...current,art}
    })
  }
  function defaultPosition():Point {
    const bounds=paper.current?.getBoundingClientRect()
    if(!bounds) return {x:400,y:280}
    const viewY=Math.max(0,-bounds.top)*pageWidth/Math.max(1,bounds.width)
    return {x:400,y:Math.max(175,Math.min(logicalHeight.current-155,viewY+240))}
  }
  async function addPhoto(file:File,point=defaultPosition()) {
    setLoadingImage(true)
    setToast('')
    try {
      const src=await loadPhoto(file)
      const image=new Image()
      image.src=src
      await image.decode()
      const scale=Math.min(340/image.naturalWidth,340/image.naturalHeight)
      addObject({...frame(point.x,point.y,Math.max(6,image.naturalWidth*scale),Math.max(6,image.naturalHeight*scale)),kind:'image',src,crop:0,cropX:50,cropY:50,caption:''})
    } catch(reason) {setToast(reason instanceof Error?reason.message:'The image could not be opened.')}
    finally {setLoadingImage(false)}
  }
  async function setBackgroundPhoto(file:File) {
    setLoadingImage(true)
    setToast('')
    try {
      const backgroundImage=await loadPhoto(file)
      change(current=>({...current,backgroundImage}))
    } catch(reason) {
      setToast(reason instanceof Error?reason.message:'The background image could not be opened.')
    } finally {
      setLoadingImage(false)
    }
  }
  async function exportPng() {
    if(!paper.current)return
    setExporting(true)
    setToast('')
    try {
      const {toPng}=await import('html-to-image')
      await document.fonts.ready
      const node=paper.current
      if(!node) return
      const ratio=Math.min(2,8000/Math.max(node.offsetWidth,node.offsetHeight))
      const png=await toPng(node,{pixelRatio:ratio,preferredFontFormat:'woff2',filter:item=>item.getAttribute?.('data-export-ignore')!=='true'})
      const link=document.createElement('a')
      link.href=png
      link.download=safeName(displayTitle)+'.png'
      link.click()
    } catch {setToast('The PNG could not be exported. Try printing the page to PDF.')}
    finally {setExporting(false)}
  }

  const artworkBottom=Math.max(1040,...draft.art.map(item=>item.y+Math.hypot(item.width,item.height)/2+44))
  const [red,green,blue]=[1,3,5].map(index=>parseInt(draft.paperColor.slice(index,index+2),16))
  const paperStyle={
    minHeight:Math.max(635,paperWidth/pageWidth*artworkBottom),
    '--paper-ratio':artworkBottom/pageWidth,
    '--custom-paper':draft.paperColor,'--custom-rule':draft.ruleColor,
    '--custom-ink':red*.299+green*.587+blue*.114<130?'#f8f8fa':'#253644',
  } as CSSProperties
  return <article className="notes-workspace" onKeyDown={historyShortcut}>
    {model.status==='conflict'&&<div className="notes-conflict notes-context no-print actions" role="alert">
      <p>Choose which version to keep.</p><button className="secondary" onClick={()=>{model.loadSaved(page);editor?.commands.setContent(page.text,{emitUpdate:false});setSelected('')}}>Load saved page</button>
      <button className="secondary" onClick={()=>model.flush(true,true)}>Keep my edits</button>
    </div>}
    {deleting&&<ConfirmDialog title={'Delete '+objectName(deleting)+'?'} confirmLabel="Delete layer" onCancel={()=>setDeleting(null)} onConfirm={()=>{
      change(current=>({...current,art:current.art.filter(item=>item.id!==deleting.id)}))
      setSelected('')
    }}><p>This removes the layer from this page. Undo is available during this editing session.</p></ConfirmDialog>}
    <h2 className="print-only">{displayTitle}</h2>
    <div className="note-stage-layout">
      <FeedbackFade className="note-paper-label no-print">{displayTitle}</FeedbackFade>
      <div className="note-paper" data-paper={draft.paper} ref={paper} style={paperStyle}
        onClick={event=>{if(tool==='type'&&event.target===event.currentTarget)editor?.commands.focus('end')}}
        onDragOver={event=>{if(event.dataTransfer.types.includes('Files'))event.preventDefault()}}
        onDrop={event=>{
          const file=event.dataTransfer.files[0]
          const element=paper.current
          if(!file||!element)return
          event.preventDefault()
          event.stopPropagation()
          const bounds=element.getBoundingClientRect()
          const scale=pageWidth/Math.max(1,bounds.width)
          void addPhoto(file,{x:Math.max(30,Math.min(770,(event.clientX-bounds.left)*scale)),y:Math.max(65,(event.clientY-bounds.top)*scale)})
        }}>
        {draft.backgroundImage&&<img className="note-background-image" src={draft.backgroundImage} alt="" draggable={false}/>}
        {draft.paper==='Cornell'&&<div className="paper-structure cornell-structure" aria-hidden="true">
          <span className="ps-cue">Cue</span><span className="ps-notes">Notes</span><span className="ps-summary">Summary</span>
        </div>}
        {draft.paper==='Checklist'&&<div className="paper-structure checklist-structure" aria-hidden="true">
          <span className="ps-checks">Checks</span>
        </div>}
        <div className="paper-text"><EditorContent editor={editor}/></div>
        <ArtLayer objects={draft.art} tool={tool} shape={shape} color={stroke} weight={weight} selected={selected} select={setSelected}
          commit={art=>change(current=>({...current,art}))} onDelete={setDeleting} onHeight={onArtHeight}/>
      </div>
    </div>
    <div className="note-dock no-print">
      <div className="note-mode-strip" role="group" aria-label="Editing mode">
        <button className="notes-tool" aria-pressed={mode==='Type'} onClick={()=>choose('type')}><Type size={16}/> Type</button>
        <button className="notes-tool" aria-pressed={mode==='Draw'} onClick={()=>choose(mode==='Draw'?tool:'pen')}><Pen size={16}/> Draw</button>
        <button className="notes-tool" aria-pressed={mode==='Select'} onClick={()=>choose('select')}><MousePointer2 size={16}/> Select</button>
        {compact&&<button className="notes-tool" aria-label={mode==='Type'?'Formatting':mode==='Draw'?'Drawing tools':'Object tools'} aria-controls="note-mode-tools" aria-expanded={toolsOpen} onClick={()=>setToolsOpen(!toolsOpen)}>{mode==='Type'?'Format':'Tools'}</button>}
      </div>
      <div className="note-dock-actions">
        {libraryButton}
        <button className="notes-tool" type="button" onClick={()=>model.flush()}>Save note</button>
        <button className="notes-tool" type="button" disabled={loadingImage} onClick={()=>photoInput.current?.click()}><ImagePlus size={16}/>{loadingImage?'Opening…':'Add photo'}</button>
        <input ref={photoInput} hidden type="file" aria-label="Insert image" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,.jpg,.jpeg,.png,.webp,.gif,.avif" disabled={loadingImage} onChange={event=>{
          const file=event.target.files?.[0]
          event.target.value=''
          if(file)void addPhoto(file)
        }}/>
        <span role="status" className="note-status">{statuses[model.status]}</span>
      </div>
      {toast&&<FieldError>{toast}</FieldError>}
      <div className="note-mode-context" id="note-mode-tools" hidden={!contextVisible}>
        {mode==='Draw'&&<div className="notes-toolbar" aria-label="Drawing tools">
        <div className="tool-group">{tools.map(([value,label,Icon])=><button className="notes-tool art-mode" key={value} title={label} aria-label={label}
          aria-pressed={tool===value} onClick={()=>choose(value)}><Icon size={17}/><span>{label}</span></button>)}</div>
        </div>}
        {mode==='Type'&&editor&&<TextToolbar editor={editor} enterText={()=>setTool('type')} compact/>}
        {mode==='Select'&&<div className="notes-toolbar" aria-label="Object tools">
        <div className="tool-group">
          <button className="notes-tool art-mode" aria-label="Stickers" aria-pressed={stickerOpen} onClick={()=>setStickerOpen(!stickerOpen)}><SmilePlus size={17}/><span>Sticker</span></button>
          <button className="notes-tool art-mode" aria-label="Layers" aria-pressed={layersOpen} onClick={()=>setLayersOpen(!layersOpen)}><Layers3 size={17}/><span>Layers</span></button>
        </div>
        </div>}
              {mode==='Select'&&<div className="notes-sidepanel no-print">
        {layersOpen&&<aside className="notes-layers" aria-label="Layers list">
          <h3>Layers</h3>
          {!draft.art.length&&<p className="muted">Draw or insert an object to add a layer.</p>}
          {[...draft.art].reverse().map(item=><button key={item.id} aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);setTool('select')}}>{item.locked&&<Lock size={14}/>}<span>{objectName(item)}</span></button>)}
        </aside>}
        {object&&<Inspector object={object} change={editObject} reorder={reorder}
          duplicate={()=>addObject(cloneObject(object))} remove={()=>setDeleting(object)}/>}
      </div>}

      {(tool==='pen'||tool==='highlighter'||tool==='shape')&&<div className="notes-context actions">
        {tool==='shape'&&<label>Shape <select aria-label="Shape type" value={shape} onChange={event=>setShape(event.target.value as Shape)}>{shapes.map(item=><option key={item}>{item}</option>)}</select></label>}
        <label>Stroke <input type="color" value={stroke} onChange={event=>setStroke(event.target.value)}/></label>
        <label>Width <input type="range" aria-label="Stroke width" min="1" max="16" value={weight} onChange={event=>setWeight(Number(event.target.value))}/></label>
      </div>}
      {tool==='eraser'&&<p className="notes-context muted">Touch or drag across an unlocked layer to erase it.</p>}
      {mode==='Select'&&stickerOpen&&<div className="notes-context actions" aria-label="Add a sticker">{stickers.map(symbol=><button className="icon bordered" key={symbol} aria-label={'Insert sticker '+symbol} onClick={()=>{
        const position=defaultPosition();addObject({...frame(position.x,position.y,85,85),kind:'sticker',symbol});setStickerOpen(false)
      }}>{symbol}</button>)}</div>}

        <button className="text-button note-details-link" onClick={()=>{setToolsOpen(false);document.getElementById('notes-title')?.focus()}}>Page settings and history</button>
      </div>
    </div>
    <div className="notes-page-details">
    {model.status==='unavailable'&&<button className="secondary no-print" onClick={()=>model.flush()}>Retry autosave</button>}
    <div className="notes-document-bar no-print">
      <div className="notes-identity">
        <label className="sr-only" htmlFor="notes-title">Note title</label>
        <input id="notes-title" className="notes-title" maxLength={100} value={draft.title} onChange={event=>{const title=event.target.value;change(current=>({...current,title}),'title')}}/>
        <div className="actions">
          <button className="icon" aria-label="Pin page" title="Pin page" aria-pressed={draft.pinned} onClick={()=>change(current=>({...current,pinned:!current.pinned}))}><Pin size={17}/></button>
        </div>
      </div>
      <div className="actions document-actions">
        <button className="icon bordered" title="Undo" aria-label="Undo" disabled={!model.canUndo} onClick={()=>undoRedo('undo')}><Undo2 size={17}/></button>
        <button className="icon bordered" title="Redo" aria-label="Redo" disabled={!model.canRedo} onClick={()=>undoRedo('redo')}><Redo2 size={17}/></button>
        {!compact&&<>
          <button className="secondary" onClick={()=>{model.flush();window.print()}}><Printer size={16}/> Print / PDF</button>
          <button className="secondary" disabled={exporting} onClick={()=>void exportPng()}><Download size={16}/> {exporting?'Exporting…':'PNG'}</button>
        </>}
        {compact&&<details className="notes-more">
          <summary>More actions</summary>
          <div className="notes-more-menu">
            <button className="secondary" onClick={()=>{model.flush();window.print()}}><Printer size={16}/> Print / PDF</button>
            <button className="secondary" disabled={exporting} onClick={()=>void exportPng()}><Download size={16}/> {exporting?'Exporting…':'PNG'}</button>
          </div>
        </details>}
      </div>
      <div className="notes-meta">
        <label>Paper <select aria-label="Paper template" value={draft.paper} onChange={event=>{const value=event.target.value as Paper;change(current=>({...current,paper:value}))}}>
          {papers.map(item=><option key={item}>{item}</option>)}</select></label>
        {draft.paper==='Custom'&&<>
          <label>Paper color <input type="color" value={draft.paperColor} onChange={event=>{const paperColor=event.target.value;change(current=>({...current,paperColor}),'paper-color')}}/></label>
          <label>Rule color <input type="color" value={draft.ruleColor} onChange={event=>{const ruleColor=event.target.value;change(current=>({...current,ruleColor}),'rule-color')}}/></label>
        </>}
        <label>Background image <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" disabled={loadingImage} onChange={event=>{
          const file=event.target.files?.[0]
          event.target.value=''
          if(file)void setBackgroundPhoto(file)
        }}/></label>
        {draft.backgroundImage&&<button type="button" className="secondary" disabled={loadingImage} onClick={()=>change(current=>({...current,backgroundImage:undefined}))}>Remove background</button>}
        <label className="note-tags">Tags <input aria-label="Tags" placeholder="Comma-separated" maxLength={240} key={draft.id}
          value={draft.tags.join(',')} onChange={event=>{const tags=event.target.value.split(',');change(current=>({...current,tags}),'tags')}}/></label>
      </div>
    </div>
    </div>
  </article>
}
