import {BookOpen,Flag,Flower2,Image,Sparkles,Wallet} from 'lucide-react'
import {dateTitle} from '../calendar'
import {usePlanner} from '../planner-store'
import {goalProgress,isHabitDay,money} from './model'

export function DashboardLinks({date}:{date:string}) {
  const {data}=usePlanner()
  const phase=data.phase4
  const goal=phase.goals.find(item=>goalProgress(item)<100)??phase.goals[0]
  const habits=phase.habits.filter(habit=>isHabitDay(habit,date))
  const done=habits.filter(habit=>habit.logs[date]==='done').length
  const journal=[...phase.journal].sort((a,b)=>b.date.localeCompare(a.date))[0]
  const month=date.slice(0,7)
  const monthly=phase.transactions.filter(item=>item.date.startsWith(month))
  const expenses=monthly.filter(item=>item.type==='Expense').reduce((sum,item)=>sum+item.amount,0)
  const recent=[...phase.memories].sort((a,b)=>b.date.localeCompare(a.date))[0]
  const modules=[
    {name:'Goals',Icon:Flag,href:'#goals',summary:goal?goal.title+' · '+goalProgress(goal)+'%':''},
    {name:'Habits',Icon:Flower2,href:'#habits/'+date,summary:habits.length?done+' of '+habits.length+' complete · '+dateTitle(date,{month:'short',day:'numeric'}):''},
    {name:'Journal',Icon:BookOpen,href:'#journal/'+(journal?.date??date),summary:journal?journal.title:''},
    {name:'Expenses',Icon:Wallet,href:'#expenses/'+date,summary:monthly.length?money(expenses)+' spent · '+dateTitle(date,{month:'short'}):''},
    {name:'Memories',Icon:Image,href:'#memories/'+date,summary:recent?recent.caption||dateTitle(recent.date,{month:'short',day:'numeric'}):''},
    {name:'Stickers',Icon:Sparkles,href:'#stickers/'+date,summary:phase.favoriteStickers.length?phase.favoriteStickers.length+' favorites':''},
  ]
  const sections=[
    {title:'Plans & routines',links:modules.slice(0,2)},
    {title:'Journal & keepsakes',links:[modules[2],modules[4]]},
    {title:'Ledger & supplies',links:[modules[3],modules[5]]},
  ]
  return <nav className="home-contents" aria-label="Planner summaries">
    {sections.map(({title,links})=><details key={title} open>
      <summary>{title}</summary>
      {links.map(({name,Icon,href,summary})=><a href={href} key={name}>
        <Icon size={16} aria-hidden="true"/><span><strong>{name}</strong>{summary&&<small>{summary}</small>}</span>
      </a>)}
    </details>)}
  </nav>
}
