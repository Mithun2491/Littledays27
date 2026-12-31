import {useState,type FormEvent,type ReactNode} from 'react'
import type {Editor} from '@tiptap/react'
import {AlignCenter,AlignLeft,AlignRight,Bold,Highlighter,IndentDecrease,IndentIncrease,Italic,Link2,List,ListChecks,ListOrdered,Quote,Strikethrough,Table2,Underline} from 'lucide-react'
import {fonts} from '../preferences'

export function editorFont(font:string) {
  return font==='Instrument Serif'||font==='Kalam'?font:font+' Variable'
}
const sizes=[12,14,16,18,22,26,32,42,52]
const safeLink=(value:string)=>/^https?:\/\/[^\s]+$/i.test(value)
function Action({name,active,disabled,icon,onClick}:{name:string;active?:boolean;disabled?:boolean;icon:ReactNode;onClick:()=>void}) {
  return <button className="icon notes-tool" type="button" aria-label={name} title={name} aria-pressed={active} disabled={disabled}
    onMouseDown={event=>event.preventDefault()} onClick={onClick}>{icon}</button>
}

export function TextToolbar({editor,enterText,compact=false}:{editor:Editor;enterText:()=>void;compact?:boolean}) {
  const [linkOpen,setLinkOpen]=useState(false)
  const [href,setHref]=useState('')
  const [linkError,setLinkError]=useState('')
  const [tableTools,setTableTools]=useState(false)
  const currentHeading=editor.isActive('heading',{level:1})?'1':editor.isActive('heading',{level:2})?'2':editor.isActive('heading',{level:3})?'3':'body'
  const selectedFont=fonts.find(font=>editor.getAttributes('textStyle').fontFamily===editorFont(font))??''
  const run=()=>{enterText();return editor.chain().focus()}
  const styleSelects=<>
    <select aria-label="Text block style" value={currentHeading} onChange={event=>{
      if(event.target.value==='body')run().setParagraph().run()
      else run().toggleHeading({level:Number(event.target.value) as 1|2|3}).run()
    }}><option value="body">Body</option><option value="1">Heading 1</option><option value="2">Heading 2</option><option value="3">Heading 3</option></select>
    <select aria-label="Text font" value={selectedFont} onChange={event=>{const font=event.target.value;if(font)run().setFontFamily(editorFont(font)).run();else run().unsetFontFamily().run()}}>
      <option value="">Default font</option>{fonts.map(font=><option key={font}>{font}</option>)}
    </select>
    <select aria-label="Text size" value={editor.getAttributes('textStyle').fontSize??''} onChange={event=>{if(event.target.value)run().setFontSize(event.target.value).run();else run().unsetFontSize().run()}}>
      <option value="">Size</option>{sizes.map(size=><option key={size} value={size+'px'}>{size}</option>)}
    </select>
  </>
  function applyLink(event:FormEvent) {
    event.preventDefault()
    if(!safeLink(href.trim())) {setLinkError('Enter a link that begins with https:// or http://.');return}
    const link=href.trim()
    const command=run().extendMarkRange('link')
    if(editor.state.selection.empty&&!editor.isActive('link')) command.insertContent({type:'text',text:link,marks:[{type:'link',attrs:{href:link}}]}).run()
    else command.setLink({href:link}).run()
    setLinkOpen(false)
  }
  return <div className="text-tools-wrap">
    <div className="notes-toolbar text-tools" aria-label="Rich text tools">
      {compact&&<span className="text-tools-label">Formatting</span>}
      {!compact&&<div className="tool-group">{styleSelects}</div>}
      <div className="tool-group">
        <Action name="Bold" active={editor.isActive('bold')} icon={<Bold size={17}/>} onClick={()=>run().toggleBold().run()}/>
        <Action name="Italic" active={editor.isActive('italic')} icon={<Italic size={17}/>} onClick={()=>run().toggleItalic().run()}/>
        <Action name="Underline" active={editor.isActive('underline')} icon={<Underline size={17}/>} onClick={()=>run().toggleUnderline().run()}/>
        <Action name="Strikethrough" active={editor.isActive('strike')} icon={<Strikethrough size={17}/>} onClick={()=>run().toggleStrike().run()}/>
        <label className="notes-color" title="Text color">A<input type="color" aria-label="Text color" value={editor.getAttributes('textStyle').color??'#243743'} onChange={event=>run().setColor(event.target.value).run()}/></label>
        <Action name="Highlight text" active={editor.isActive('highlight')} icon={<Highlighter size={17}/>} onClick={()=>run().toggleHighlight({color:'#f8de91'}).run()}/>
      </div>
      <div className="tool-group">
        <Action name="Bulleted list" active={editor.isActive('bulletList')} icon={<List size={17}/>} onClick={()=>run().toggleBulletList().run()}/>
        <Action name="Numbered list" active={editor.isActive('orderedList')} icon={<ListOrdered size={17}/>} onClick={()=>run().toggleOrderedList().run()}/>
        <Action name="Checklist" active={editor.isActive('taskList')} icon={<ListChecks size={17}/>} onClick={()=>run().toggleTaskList().run()}/>
        <Action name="Quotation" active={editor.isActive('blockquote')} icon={<Quote size={17}/>} onClick={()=>run().toggleBlockquote().run()}/>
        <Action name="Indent list" disabled={!(editor.can().sinkListItem('listItem')||editor.can().sinkListItem('taskItem'))} icon={<IndentIncrease size={17}/>} onClick={()=>run().sinkListItem(editor.isActive('taskItem')?'taskItem':'listItem').run()}/>
        <Action name="Outdent list" disabled={!(editor.can().liftListItem('listItem')||editor.can().liftListItem('taskItem'))} icon={<IndentDecrease size={17}/>} onClick={()=>run().liftListItem(editor.isActive('taskItem')?'taskItem':'listItem').run()}/>
      </div>
      <div className="tool-group">
        <Action name="Align left" active={editor.isActive({textAlign:'left'})} icon={<AlignLeft size={17}/>} onClick={()=>run().setTextAlign('left').run()}/>
        <Action name="Align center" active={editor.isActive({textAlign:'center'})} icon={<AlignCenter size={17}/>} onClick={()=>run().setTextAlign('center').run()}/>
        <Action name="Align right" active={editor.isActive({textAlign:'right'})} icon={<AlignRight size={17}/>} onClick={()=>run().setTextAlign('right').run()}/>
        <Action name="Link" active={editor.isActive('link')||linkOpen} icon={<Link2 size={17}/>} onClick={()=>{setHref(editor.getAttributes('link').href??'');setLinkError('');setLinkOpen(!linkOpen)}}/>
        <Action name="Table tools" active={tableTools} icon={<Table2 size={17}/>} onClick={()=>setTableTools(!tableTools)}/>
      </div>
    </div>
    {compact&&<details className="text-styles-more">
      <summary>Styles</summary>
      <div className="text-style-selects">{styleSelects}</div>
    </details>}
    {linkOpen&&<form className="notes-context actions" onSubmit={applyLink}>
      <label>Link URL <input type="url" value={href} onChange={event=>setHref(event.target.value)} required maxLength={2000}/></label>
      <button className="secondary">Apply link</button>
      <button type="button" className="text-button" disabled={!editor.isActive('link')} onClick={()=>{run().extendMarkRange('link').unsetLink().run();setLinkOpen(false)}}>Remove link</button>
      <button type="button" className="text-button" onClick={()=>setLinkOpen(false)}>Close</button>
      {linkError&&<p role="alert">{linkError}</p>}
    </form>}
    {tableTools&&<div className="notes-context actions" aria-label="Table controls">
      <button className="secondary" onClick={()=>run().insertTable({rows:3,cols:3,withHeaderRow:true}).run()}>Insert table</button>
      <button className="secondary" disabled={!editor.isActive('table')} onClick={()=>run().addRowAfter().run()}>Add row</button>
      <button className="secondary" disabled={!editor.isActive('table')} onClick={()=>run().addColumnAfter().run()}>Add column</button>
      <button className="secondary" disabled={!editor.isActive('table')} onClick={()=>run().deleteRow().run()}>Delete row</button>
      <button className="secondary" disabled={!editor.isActive('table')} onClick={()=>run().deleteColumn().run()}>Delete column</button>
      <button className="secondary" disabled={!editor.isActive('table')} onClick={()=>run().deleteTable().run()}>Delete table</button>
    </div>}
  </div>
}
