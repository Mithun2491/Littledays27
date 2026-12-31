import {useId,useLayoutEffect,useRef,useState,type ComponentPropsWithoutRef,type ReactNode} from 'react'
import {Check} from 'lucide-react'
import './interactions.css'

export function ConfirmDialog({title,children,confirmLabel,onCancel,onConfirm}:{
  title:string;children:ReactNode;confirmLabel:string;onCancel:()=>void;onConfirm:()=>boolean|void
}) {
  const id=useId()
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const dialog=ref.current!
    const opener=document.activeElement
    const root=document.documentElement
    const overflow=root.style.overflow
    dialog.showModal()
    root.style.overflow='hidden'
    dialog.querySelector<HTMLButtonElement>('[data-confirm-cancel]')?.focus()
    return ()=>{
      dialog.close()
      root.style.overflow=overflow
      if(opener instanceof HTMLElement&&opener.isConnected) opener.focus({preventScroll:true})
      else document.querySelector<HTMLElement>('main h1')?.focus({preventScroll:true})
    }
  },[])
  return <dialog ref={ref} className="stationery-sheet confirmation-dialog no-print" aria-labelledby={id} aria-describedby={id+'-description'}
    onCancel={event=>{event.preventDefault();onCancel()}}>
    <h2 id={id}>{title}</h2>
    <div id={id+'-description'} className="confirmation-description">{children}</div>
    <div className="actions">
      <button type="button" data-confirm-cancel className="secondary" onClick={onCancel}>Cancel</button>
      <button type="button" className="danger" onClick={()=>{if(onConfirm()!==false) onCancel()}}>{confirmLabel}</button>
    </div>
  </dialog>
}

export function ConfirmButton({title,description,confirmLabel,onConfirm,children,...button}:Omit<ComponentPropsWithoutRef<'button'>,'onClick'|'title'> & {
  title:string;description:string;confirmLabel:string;onConfirm:()=>boolean|void
}) {
  const [open,setOpen]=useState(false)
  return <>
    <button {...button} type="button" aria-haspopup="dialog" onClick={()=>setOpen(true)}>{children}</button>
    {open&&<ConfirmDialog title={title} confirmLabel={confirmLabel} onCancel={()=>setOpen(false)} onConfirm={onConfirm}><p>{description}</p></ConfirmDialog>}
  </>
}

export function SectionLoading({children='Opening your planner…'}:{children?:ReactNode}) {
  return <p className="section-message section-loading" role="status" aria-busy="true">{children}</p>
}

export function SaveStatus({children,className=''}:{children:ReactNode;className?:string}) {
  return <p className={('planner-saved '+className).trim()} role="status"><Check size={15} aria-hidden="true"/>{children}</p>
}

export function FieldError({children}:{children:ReactNode}) {
  return <p className="planner-error field-error" role="alert">{children}</p>
}

export function EmptyState({children}:{children:ReactNode}) {
  return <p className="section-message section-empty">{children}</p>
}
