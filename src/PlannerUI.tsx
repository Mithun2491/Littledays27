import {ConfirmButton,FieldError,SaveStatus} from './Interaction'
import {useState, type ReactNode} from 'react'
import {Camera, ChevronLeft, ChevronRight, Printer, X} from 'lucide-react'
import {loadPhoto} from './planner-store'
import {firstDate,lastDate,todayInEdition} from './calendar'

export function PhotoField({label,photo,onChange,preserveAlpha=false}:{label:string; photo:string; onChange:(photo:string)=>void; preserveAlpha?:boolean}) {
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  return <div className="photo-field">
    {photo&&<img src={photo} alt={label}/>}
    <div className="actions">
      <label className="secondary file-button"><Camera size={16}/>{busy?'Processing…':label}
        <input type="file" aria-label={label} accept="image/jpeg,image/png,image/webp,image/gif,image/avif" disabled={busy}
          onChange={async event=>{
            const file=event.target.files?.[0]
            event.target.value=''
            if(!file) return
            setError('')
            setBusy(true)
            try {onChange(await loadPhoto(file,preserveAlpha))}
            catch (reason) {setError(reason instanceof Error?reason.message:'The photo could not be read.')}
            finally {setBusy(false)}
          }}/>
      </label>
      {photo&&<ConfirmButton className="icon bordered" aria-label={'Remove '+label.toLowerCase()} title="Remove this photo?" description="The photo will be cleared from this field." confirmLabel="Remove photo" onConfirm={()=>onChange('')}><X size={16}/></ConfirmButton>}
    </div>
    {error&&<FieldError>{error}</FieldError>}
  </div>
}
export function PrintButton() {return <button className="secondary no-print" type="button" onClick={()=>window.print()}><Printer size={16}/> Print / PDF</button>}
export function Saved({children='Saved on this device'}:{children?:ReactNode}) {return <SaveStatus>{children}</SaveStatus>}
export function DateControls({date,change,previous,next,step='day'}:{date:string;change:(date:string)=>void;previous:string|null;next:string|null;step?:string}) {
  const today=todayInEdition()
  return <div className="date-controls no-print">
    <button className="icon bordered" aria-label={'Previous '+step} disabled={!previous} onClick={()=>previous&&change(previous)}><ChevronLeft size={19}/></button>
    <button className="icon bordered" aria-label={'Next '+step} disabled={!next} onClick={()=>next&&change(next)}><ChevronRight size={19}/></button>
    <label className="date-input"><span className="sr-only">Jump to date</span><input type="date" min={firstDate} max={lastDate} value={date} onChange={event=>change(event.target.value)}/></label>
    <button className="secondary" disabled={!today} title={today?'Jump to today':'Today falls outside the 2027 edition'} onClick={()=>today&&change(today)}>Today</button>
  </div>
}
