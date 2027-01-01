import type {JSONContent} from '@tiptap/core'
import {dayOfWeek,firstDate,isEdition,occurs,shiftDate,todayInEdition} from '../calendar'
import type {Recurrence,Task} from '../planner-store'

export const priorities=['Normal','High','Low'] as const
export const repeats=['none','daily','weekly','monthly','yearly'] as const satisfies Recurrence[]
export const moodOptions=[['☀️','Bright'],['🌿','Calm'],['⛅','Okay'],['🌧️','Low'],['🌪️','Stressed']] as const
export const stickerPacks=['Animals','Flowers','Food','Work','Study','Travel','Emotions','Celebrations','Seasonal'] as const
export type StickerPack=typeof stickerPacks[number]
export type Priority=typeof priorities[number]
export type GoalStep={id:string;label:string;done:boolean;date:string}
export type Goal={id:string;title:string;notes:string;due:string;milestones:GoalStep[];weekly:GoalStep[]}
export type Habit={id:string;title:string;start:string;days:number[];logs:Record<string,'done'|'skip'>}
export type JournalEntry={date:string;title:string;body:JSONContent;gratitude:string;tags:string;photos:{id:string;src:string}[]}
export type FocusSettings={work:number;rest:number;longRest:number;ambient:boolean}
export type FocusMode='Focus'|'Short break'|'Long break'
export type FocusSession={id:string;mode:FocusMode;minutes:number;finishedAt:number}
export type Transaction={id:string;date:string;type:'Expense'|'Income';category:string;label:string;amount:number}
export type Budget={id:string;month:string;category:string;amount:number}
export type SavingsGoal={id:string;title:string;target:number;saved:number}
export type Album={id:string;title:string;layout:'Gallery'|'Scrapbook'}
export type Memory={id:string;albumId:string;date:string;caption:string;src:string}
export type Sticker={id:string;name:string;pack:StickerPack;symbol:string;src:string}
export type Phase4={legacyImported:boolean;goals:Goal[];habits:Habit[];journal:JournalEntry[];focus:FocusSettings;
  focusHistory:FocusSession[];transactions:Transaction[];budgets:Budget[];savings:SavingsGoal[];
  albums:Album[];memories:Memory[];stickers:Sticker[];favoriteStickers:string[]}
export const defaultFocus:FocusSettings={work:25,rest:5,longRest:15,ambient:false}
export const emptyPhase4:Phase4={legacyImported:false,goals:[],habits:[],journal:[],focus:defaultFocus,focusHistory:[],
  transactions:[],budgets:[],savings:[],albums:[],memories:[],stickers:[],favoriteStickers:[]}
export function plannerDate() {return todayInEdition()??firstDate}
export function taskOccurs(task:Task,date:string) {
  if(!task.date||task.excludedDates?.includes(date)) return false
  return occurs(date,{id:task.id,date:task.date,title:task.label,time:'',kind:'event',repeat:task.repeat??'none',until:task.until??'',reminder:''})
}
export function taskDone(task:Task,date:string) {
  return task.repeat&&task.repeat!=='none'?Boolean(task.completedDates?.includes(date)):task.done
}
export function setTaskDone(task:Task,date:string,done:boolean):Task {
  if(!task.repeat||task.repeat==='none') return {...task,done,completedOn:done?(todayInEdition()??undefined):undefined}
  const dates=new Set(task.completedDates??[])
  if(done)dates.add(date)
  else dates.delete(date)
  return {...task,completedDates:[...dates]}
}
export function goalProgress(goal:Goal) {
  const steps=[...goal.milestones,...goal.weekly]
  return steps.length?Math.round(steps.filter(step=>step.done).length/steps.length*100):0
}
export function isHabitDay(habit:Habit,date:string) {
  return date>=habit.start&&habit.days.includes(dayOfWeek(date))
}
export function habitStreak(habit:Habit,date:string) {
  let count=0
  let cursor=habit.logs[date]?date:shiftDate(date,-1)
  while(isEdition(cursor)&&cursor>=habit.start) {
    if(isHabitDay(habit,cursor)) {
      if(!habit.logs[cursor]) break
      if(habit.logs[cursor]==='done') count++
    }
    cursor=shiftDate(cursor,-1)
  }
  return count
}
const packs:Record<StickerPack,readonly (readonly [string,string])[]>={
  Animals:[['🐈','Cat'],['🐰','Rabbit'],['🦋','Butterfly']],
  Flowers:[['🌷','Tulip'],['🌻','Sunflower'],['🌿','Sprig']],
  Food:[['☕','Coffee'],['🍓','Strawberry'],['🥐','Croissant']],
  Work:[['💻','Laptop'],['📌','Pin'],['📎','Paperclip']],
  Study:[['📚','Books'],['✏️','Pencil'],['🎓','Graduation cap']],
  Travel:[['✈️','Airplane'],['🗺️','Map'],['🏕️','Camping']],
  Emotions:[['😊','Smile'],['💗','Heart'],['🌧️','Rain cloud']],
  Celebrations:[['🎈','Balloon'],['🎉','Confetti'],['🎁','Gift']],
  Seasonal:[['⭐','Star'],['🌙','Moon'],['❄️','Snowflake'],['🍂','Autumn leaves']],
}
export const builtInStickers=stickerPacks.flatMap((pack,index)=>packs[pack].map(([symbol,name],number)=>({id:'built-in-'+index+'-'+number,name,pack,symbol,src:''})))
export function money(paise:number) {
  return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(paise/100)
}
export function paise(value:string) {
  return /^\d{1,8}(?:\.\d{1,2})?$/.test(value.trim())?Math.round(Number(value)*100):0
}
