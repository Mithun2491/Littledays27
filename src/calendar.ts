import {tamilStarts} from './calendar-data'
import type {Event} from './planner-store'

export const months = Array.from({length:12}, (_,month)=>
  new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2027,month,1))))
export function monthDays(month:number) {
  const start = new Date(Date.UTC(2027,month,1))
  const offset = (start.getUTCDay()+6)%7
  const length = new Date(Date.UTC(2027,month+1,0)).getUTCDate()
  return [...Array<null>(offset).fill(null),...Array.from({length},(_,i)=>i+1)]
}

export const firstDate='2027-01-01'
export const lastDate='2027-12-31'
const midnight=(date:string)=>Date.parse(date+'T00:00:00Z')
export function isEdition(date:string) {
  return /^2027-\d{2}-\d{2}$/.test(date)&&Number.isFinite(midnight(date))&&new Date(midnight(date)).toISOString().slice(0,10)===date
}
export function dateOf(month:number,day:number) {return new Date(Date.UTC(2027,month,day)).toISOString().slice(0,10)}
export function shiftDate(date:string,by:number) {return new Date(midnight(date)+by*86400000).toISOString().slice(0,10)}
export function dayOfWeek(date:string) {return new Date(midnight(date)).getUTCDay()}
export function monthOf(date:string) {return Number(date.slice(5,7))-1}
export function localDate(now=new Date()) {
  const parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now)
  return ['year','month','day'].map(key=>parts.find(part=>part.type===key)?.value).join('-')
}
export function todayInEdition() {const date=localDate();return isEdition(date)?date:null}
export function dateTitle(date:string,options:Intl.DateTimeFormatOptions={dateStyle:'full'}) {
  return new Intl.DateTimeFormat('en-US',{...options,timeZone:'UTC'}).format(new Date(midnight(date)))
}
export function weekDates(date:string) {
  const start=shiftDate(date,-(dayOfWeek(date)+6)%7)
  return Array.from({length:7},(_,index)=>shiftDate(start,index)).filter(isEdition)
}
export function tamilLabel(date:string) {
  const [start,month]=[...tamilStarts].reverse().find(([day])=>date>=day)??tamilStarts[0]
  return month+' '+(Math.round((midnight(date)-midnight(start))/86400000)+1)
}
export function occurs(date:string,event:Event) {
  if(date<event.date||(event.until&&date>event.until)) return false
  if(date===event.date||event.repeat==='daily') return true
  if(event.repeat==='weekly') return (midnight(date)-midnight(event.date))%604800000===0
  if(event.repeat==='monthly') return date.slice(8)===event.date.slice(8)
  return event.repeat==='yearly'&&date.slice(5)===event.date.slice(5)
}
