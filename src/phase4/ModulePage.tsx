import {ExpensesPage} from './Expenses'
import {GoalsPage,HabitsPage} from './GoalsHabits'
import {JournalPage} from './Journal'
import {MemoriesPage} from './Memories'
import {StickersPage} from './Stickers'

export default function ModulePage({page,date}:{page:string;date:string}) {
  switch(page) {
    case 'Goals':return <GoalsPage/>
    case 'Habits':return <HabitsPage date={date}/>
    case 'Journal':return <JournalPage date={date}/>
    case 'Expenses':return <ExpensesPage date={date}/>
    case 'Memories':return <MemoriesPage date={date}/>
    case 'Stickers':return <StickersPage date={date}/>
    default:return null
  }
}
