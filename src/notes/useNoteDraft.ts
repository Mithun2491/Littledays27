import {useCallback,useEffect,useRef,useState} from 'react'
import {usePlanner} from '../planner-store'
import type {NotePage} from './model'

type Status='saved'|'pending'|'unavailable'|'conflict'
export function useNoteDraft(page:NotePage) {
  const {save}=usePlanner()
  const saveRef=useRef(save)
  saveRef.current=save
  const [draft,setDraft]=useState(page)
  const [status,setStatus]=useState<Status>('saved')
  const [,setHistoryVersion]=useState(0)
  const latest=useRef(page)
  const revision=useRef(page.updatedAt)
  const timer=useRef<number|undefined>(undefined)
  const dirty=useRef(false)
  const past=useRef<NotePage[]>([])
  const future=useRef<NotePage[]>([])
  const group=useRef({key:'',time:0})

  const flush=useCallback((notify=true,force=false)=>{
    window.clearTimeout(timer.current)
    if(!dirty.current) return true
    let conflict=false
    const candidate={...latest.current,updatedAt:Math.max(Date.now(),revision.current+1)}
    const saved=saveRef.current(previous=>{
      const current=previous.notes.pages.find(item=>item.id===candidate.id)
      if(!current||(!force&&current.updatedAt!==revision.current)) {
        conflict=true
        return previous
      }
      return {...previous,notes:{...previous.notes,pages:previous.notes.pages.map(item=>item.id===candidate.id?candidate:item)}}
    })
    if(saved&&!conflict) {
      dirty.current=false
      revision.current=candidate.updatedAt
      latest.current=candidate
    }
    if(notify) setStatus(conflict?'conflict':saved?'saved':'unavailable')
    return saved&&!conflict
  },[])

  useEffect(()=>{
    const onHide=()=>{if(document.visibilityState==='hidden')flush()}
    const onPageHide=()=>{flush(false)}
    window.addEventListener('pagehide',onPageHide)
    document.addEventListener('visibilitychange',onHide)
    return ()=>{
      window.removeEventListener('pagehide',onPageHide)
      document.removeEventListener('visibilitychange',onHide)
      flush(false)
    }
  },[flush])

  function show(next:NotePage) {
    latest.current=next
    dirty.current=true
    setDraft(next)
    setStatus('pending')
    window.clearTimeout(timer.current)
    timer.current=window.setTimeout(flush,400)
  }
  function change(update:(current:NotePage)=>NotePage,key='') {
    const before=latest.current
    const now=Date.now()
    if(!key||key!==group.current.key||now-group.current.time>550) past.current=[...past.current.slice(-49),before]
    group.current={key,time:now}
    future.current=[]
    show(update(before))
    setHistoryVersion(count=>count+1)
  }
  function history(direction:'undo'|'redo') {
    const from=direction==='undo'?past:future
    const to=direction==='undo'?future:past
    const next=from.current.pop()
    if(!next) return null
    to.current.push(latest.current)
    group.current={key:'',time:0}
    show(next)
    setHistoryVersion(count=>count+1)
    return next
  }
  function loadSaved(next:NotePage) {
    window.clearTimeout(timer.current)
    dirty.current=false
    revision.current=next.updatedAt
    latest.current=next
    past.current=[]
    future.current=[]
    group.current={key:'',time:0}
    setDraft(next)
    setStatus('saved')
  }
  return {draft,status,change,history,flush,loadSaved,canUndo:past.current.length>0,canRedo:future.current.length>0}
}
