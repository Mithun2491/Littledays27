import {FeedbackFade} from './feedback/FeedbackFade'
import type {CSSProperties} from 'react'
import './planner-endpaper.css'

type Paper = readonly [image: string, position: string, tint: string, edge?: 'start']

const papers: Record<string,Paper> = {
  Cover: ['cover','center 77%','--peach'],
  Journal: ['banner','center 29%','--blush','start'],
  Tasks: ['mountains','left 68%','--blue'],
  Goals: ['mountains','right 57%','--blue','start'],
  Habits: ['cover','right 17%','--leaf'],
  Focus: ['banner','center 94%','--blue','start'],
  Expenses: ['cover','left 85%','--peach'],
  Memories: ['albums','center 54%','--blush'],
  Stickers: ['cover','center 10%','--blush','start'],
  Profile: ['cover','left 25%','--blush'],
  Appearance: ['banner','right 7%','--blue','start'],
  Account: ['mountains','center 88%','--soft'],
  'AI Assistant': ['banner','left 70%','--leaf','start'],
}

export function PlannerEndpaper({page}:{page:string}) {
  const paper=papers[page]
  if(!paper) return null
  const [image,position,tint,edge]=paper
  return <footer className="planner-endpaper no-print" aria-hidden="true" data-edge={edge} style={{
    '--endpaper-image':`url('/${image}.webp')`,
    '--endpaper-position':position,
    '--endpaper-tint':`var(${tint})`,
  } as CSSProperties}>
    <FeedbackFade className="endpaper-wash">{null}</FeedbackFade>
  </footer>
}
