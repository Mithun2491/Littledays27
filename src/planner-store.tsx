import {FieldError} from './Interaction'
import {createContext, useContext, useEffect, useState, type ReactNode} from 'react'
import {emptyNotes, type NotesData} from './notes/model'
import {emptyPhase4, type Phase4, type Priority} from './phase4/model'

export const categories = ['Personal','Professional','Important'] as const
export type Category = typeof categories[number]
export type Cover = {title:string; owner:string; year:number; photo:string}
export type Profile = {fields:Record<string,string>; photo:string; custom:{id:string; label:string; value:string}[]; privateFields:boolean}
export type Contact = {
  id:string; category:Category; name:string; photo:string; favorite:boolean; createdAt:number
  fields:Record<string,string>; links:{label:string; url:string}[]
}
export type Recurrence = 'none'|'daily'|'weekly'|'monthly'|'yearly'
export type Event = {id:string; date:string; title:string; time:string; kind:'event'|'appointment'|'reminder'; repeat:Recurrence; until:string; reminder:string}
export type DayItem = {id:string; label:string; done:boolean}
export type Task = DayItem & {date:string; priority?:Priority; category?:string; deadline?:string; repeat?:Recurrence; until?:string; completedDates?:string[]; excludedDates?:string[]; parentTaskId?:string; description?:string; estimatedMinutes?:number; scheduledTime?:string; completedOn?:string}
export type Day = {
  priorities:DayItem[]; habits:DayItem[]; notes:string; mood:string; water:number;
  schedule:Record<string,string>; photos:{id:string; src:string}[]; stickers:{id:string; symbol:string; src?:string; label?:string}[]
}
export type PlannerData = {
  cover:Cover; profile:Profile; contacts:Contact[]; events:Event[]; tasks:Task[]; days:Record<string,Day>;
  monthAccents:Record<number,string>; dismissed:string[]; notes:NotesData; phase4:Phase4;
}
export const emptyDay:Day = {priorities:[],habits:[],notes:'',mood:'',water:0,schedule:{},photos:[],stickers:[]}
const empty:PlannerData = {
  cover:{title:'Little Days',owner:'',year:2027,photo:''},
  profile:{fields:{},photo:'',custom:[],privateFields:true},
  contacts:[],events:[],tasks:[],days:{},monthAccents:{},dismissed:[],notes:emptyNotes,phase4:emptyPhase4,
}
function read(key:string) {
  try {
    const saved = localStorage.getItem(key)
    return saved?{data:{...empty,...JSON.parse(saved)} as PlannerData,error:''}:{data:empty,error:''}
  } catch {
    return {data:empty,error:'The saved planner could not be read. Editing is paused to protect the stored data.'}
  }
}
const PlannerContext = createContext<{data:PlannerData; error:string; save:(patch:(previous:PlannerData)=>PlannerData)=>boolean}|null>(null)

export function PlannerProvider({scope,children}:{scope:string; children:ReactNode}) {
  const key = 'little-days-planner-v2:'+scope
  const [initial] = useState(()=>read(key))
  const [data,setData] = useState(initial.data)
  const [error,setError] = useState(initial.error)
  useEffect(()=>{
    const sync = (event:StorageEvent)=>{
      if(event.key!==key) return
      const result = read(key)
      setData(result.data)
      setError(result.error)
    }
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[key])
  function save(patch:(previous:PlannerData)=>PlannerData) {
    const latest = read(key)
    if(latest.error) {setError(latest.error);return false}
    const next = patch(latest.data)
    try {
      localStorage.setItem(key,JSON.stringify(next))
      setData(next)
      setError('')
      return true
    } catch {
      setError('Browser storage is full or unavailable. This change could not be saved.')
      return false
    }
  }
  useEffect(()=>{
    if(scope!=='guest'||initial.data.phase4.legacyImported||initial.error)return
    let legacy:Task[]=[]
    try {
      const entries:unknown=JSON.parse(localStorage.getItem('little-days-preview-tasks-v1')??'[]')
      if(Array.isArray(entries)) legacy=entries.flatMap(entry=>{
        if(!entry||typeof entry.id!=='string'||typeof entry.label!=='string'||typeof entry.done!=='boolean')return []
        return [{id:'legacy-'+entry.id,label:entry.label.slice(0,140),done:entry.done,date:''}]
      })
    } catch {return}
    if(!legacy.length)return
    save(previous=>previous.phase4.legacyImported?previous:{...previous,
      tasks:[...previous.tasks,...legacy.filter(item=>!previous.tasks.some(task=>task.id===item.id))],phase4:{...previous.phase4,legacyImported:true}})
  },[scope,initial])
  return <PlannerContext.Provider value={{data,error,save}}>{error&&<FieldError>{error}</FieldError>}{children}</PlannerContext.Provider>
}
export function usePlanner() {
  const context = useContext(PlannerContext)
  if(!context) throw new Error('Planner context is required')
  return context
}

export async function loadPhoto(file:File,preserveAlpha=false) {
  const supported=['image/jpeg','image/png','image/webp','image/gif','image/avif'].includes(file.type)
    || (!file.type||file.type==='application/octet-stream')&&/\.(jpe?g|png|webp|gif|avif)$/i.test(file.name)
  if(!supported||file.size>12*1024*1024) {
    throw new Error('Choose a JPEG, PNG, WebP, GIF or AVIF image up to 12 MB. For HEIC photos, export a JPEG copy first.')
  }
  let bitmap:ImageBitmap|undefined
  let image:ImageBitmap|HTMLImageElement
  try {
    bitmap=await createImageBitmap(file)
    image=bitmap
  } catch {
    const url=URL.createObjectURL(file)
    try {
      const fallback=new Image()
      fallback.src=url
      await fallback.decode()
      image=fallback
    } catch {
      throw new Error('This photo could not be opened. Try exporting it as a JPEG or PNG.')
    } finally {URL.revokeObjectURL(url)}
  }
  try {
    const scale = Math.min(1,1000/Math.max(image.width,image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1,Math.round(image.width*scale))
    canvas.height = Math.max(1,Math.round(image.height*scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Photo processing is unavailable.')
    if(!preserveAlpha) {
      context.fillStyle = '#ffffff'
      context.fillRect(0,0,canvas.width,canvas.height)
    }
    context.drawImage(image,0,0,canvas.width,canvas.height)
    return canvas.toDataURL(preserveAlpha?'image/webp':'image/jpeg',.8)
  } finally {bitmap?.close()}
}
export function downloadJson(name:string,data:unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  const anchor = document.createElement('a')
  anchor.href=url
  anchor.download=name
  anchor.click()
  window.setTimeout(()=>URL.revokeObjectURL(url),1000)
}
