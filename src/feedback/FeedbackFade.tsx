import {useSyncExternalStore,type ReactNode} from 'react'
import FadeContent from './vendor/FadeContent'

const preference='(prefers-reduced-motion: reduce)'
function subscribe(update:()=>void) {
  const query=window.matchMedia(preference)
  query.addEventListener('change',update)
  return ()=>query.removeEventListener('change',update)
}
function reducedMotion() {return window.matchMedia(preference).matches}

export function FeedbackFade({children,className=''}:{children:ReactNode;className?:string}) {
  const reduce=useSyncExternalStore(subscribe,reducedMotion,()=>true)
  const styleClass=('feedback-fade '+className).trim()
  return reduce?<div className={styleClass}>{children}</div>:
    <FadeContent className={styleClass} trigger="mount" effect="fade" initialOpacity={0.93} duration={140}>{children}</FadeContent>
}
