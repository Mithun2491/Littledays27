import {useEffect,useState} from 'react'
import {Heart} from 'lucide-react'
import {supabase} from './auth'

const storageKey='little-days-happiness-visits'
let visit:Promise<{count:number;local:boolean}>|undefined

function localVisit() {
  try {
    const previous=Number(localStorage.getItem(storageKey))
    const count=Number.isSafeInteger(previous)&&previous>=0?previous+1:1
    localStorage.setItem(storageKey,String(count))
    return {count,local:true}
  } catch {
    return {count:1,local:true}
  }
}

async function recordVisit() {
  if(supabase) {
    try {
      const {data,error}=await supabase.rpc('record_happiness_visit')
      const count=Number(data)
      if(!error&&Number.isSafeInteger(count)&&count>=1)return {count,local:false}
    } catch {
      // Use the browser count if the service is unavailable.
    }
  }
  return localVisit()
}

export function HappinessIndex() {
  const [value,setValue]=useState<{count:number;local:boolean}|null>(null)
  useEffect(()=>{
    let active=true
    visit??=recordVisit()
    void visit.then(result=>{if(active)setValue(result)})
    return ()=>{active=false}
  },[])
  return <span className="happiness-index" title={value?.local?'Visits on this browser':undefined}>
    <Heart size={14} aria-hidden="true"/> Happiness Index <strong>{value?.count.toLocaleString()??'…'}</strong>
  </span>
}
