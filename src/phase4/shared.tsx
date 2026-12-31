import {ConfirmButton} from '../Interaction'
import {type ReactNode} from 'react'
import {Trash2} from 'lucide-react'
import {firstDate,isEdition,lastDate} from '../calendar'
import {usePlanner} from '../planner-store'
import type {Phase4} from './model'

export function usePhase4() {
  const planner=usePlanner()
  return {phase:planner.data.phase4, update:(patch:(phase:Phase4)=>Phase4)=>planner.save(previous=>({...previous,phase4:patch(previous.phase4)}))}
}
export function DateInput({label,value,change,required=false}:{label:string;value:string;change:(date:string)=>void;required?:boolean}) {
  return <label>{label}<input type="date" min={firstDate} max={lastDate} required={required} value={value} onChange={event=>{
    const next=event.target.value
    if(!next||isEdition(next))change(next)
  }}/></label>
}
export function Remove({label,remove}:{label:string;remove:()=>void}) {
  return <ConfirmButton className="icon bordered" aria-label={'Delete '+label} title={'Delete '+label+'?'}
    description="This removes the item from your planner." confirmLabel={'Delete '+label} onConfirm={remove}><Trash2 size={16}/></ConfirmButton>
}
export function Meter({label,value,children}:{label:string;value:number;children?:ReactNode}) {
  const percent=Math.max(0,Math.min(100,value))
  return <div className="module-meter">
    <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}><span style={{width:percent+'%'}}/></div>
    <span>{children??Math.round(percent)+'%'}</span>
  </div>
}
