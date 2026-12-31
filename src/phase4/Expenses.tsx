import {EmptyState,FieldError} from '../Interaction'
import {StationerySurface} from '../Stationery'
import {useState,type FormEvent} from 'react'
import {Download,Pencil,Plus} from 'lucide-react'
import {Art} from '../Art'
import {dateTitle,months} from '../calendar'
import {money,paise,type Budget,type SavingsGoal,type Transaction} from './model'
import {DateInput,Meter,Remove,usePhase4} from './shared'
import './expenses-folio.css'

const expenseCategories=['Food','Home','Travel','Health','Work','Study','Shopping','Other']
const incomeCategories=['Salary','Freelance','Gift','Other']
const toInput=(value:number)=>value?String(value/100):''
const csv=(value:string)=>'"'+(/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(value)?"'"+value:value).replaceAll('"','""')+'"'
function downloadCsv(entries:Transaction[],month:string) {
  const lines=entries.map(entry=>[entry.date,entry.type,entry.category,entry.label,(entry.amount/100).toFixed(2)].map(csv).join(','))
  const url=URL.createObjectURL(new Blob(['\uFEFFDate,Type,Category,Description,Amount (INR)\r\n'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}))
  const anchor=document.createElement('a')
  anchor.href=url
  anchor.download='little-days-expenses-'+month+'.csv'
  anchor.click()
  window.setTimeout(()=>URL.revokeObjectURL(url),1000)
}

type MoneyDraft=
  | {kind:'entry';item:Transaction;amount:string}
  | {kind:'budget';item:Budget;amount:string}
  | {kind:'savings';item:SavingsGoal;amount:string;saved:string}
export function ExpensesPage({date}:{date:string}) {
  const {phase,update}=usePhase4()
  const [month,setMonth]=useState(date.slice(0,7))
  const [filter,setFilter]=useState('All')
  const [draft,setDraft]=useState<MoneyDraft|null>(null)
  const [error,setError]=useState('')
  const monthEntries=phase.transactions.filter(entry=>entry.date.startsWith(month))
  const entries=monthEntries.filter(entry=>filter==='All'||entry.type===filter).sort((a,b)=>b.date.localeCompare(a.date))
  const income=monthEntries.filter(entry=>entry.type==='Income').reduce((sum,entry)=>sum+entry.amount,0)
  const spending=monthEntries.filter(entry=>entry.type==='Expense').reduce((sum,entry)=>sum+entry.amount,0)
  const amounts=new Map<string,number>()
  for(const entry of monthEntries)if(entry.type==='Expense') {
    const key=entry.category.toLocaleLowerCase()
    amounts.set(key,(amounts.get(key)??0)+entry.amount)
  }
  const breakdown=[...amounts.entries()].sort((a,b)=>b[1]-a[1])
  const budgets=phase.budgets.filter(item=>item.month===month)
  function edit(next:MoneyDraft) {setDraft(next);setError('')}
  function submit(event:FormEvent) {
    event.preventDefault()
    if(!draft)return
    const amount=paise(draft.amount)
    if(amount<=0){setError('Enter a positive amount with up to two decimal places.');return}
    let saved=false
    if(draft.kind==='entry') {
      const {item}=draft
      if(!item.label.trim()||!item.category.trim())return
      const entry={...item,label:item.label.trim(),category:item.category.trim(),amount}
      saved=update(previous=>({...previous,transactions:previous.transactions.some(row=>row.id===entry.id)?
        previous.transactions.map(row=>row.id===entry.id?entry:row):[...previous.transactions,entry]}))
      if(saved)setMonth(entry.date.slice(0,7))
    }
    if(draft.kind==='budget') {
      const {item}=draft
      if(!item.category.trim())return
      const category=item.category.trim()
      const budget={...item,category,amount,month}
      if(budgets.some(row=>row.id!==item.id&&row.category.toLowerCase()===category.toLowerCase())) {
        setError('This month already has a budget for that category.');return
      }
      saved=update(previous=>({...previous,budgets:previous.budgets.some(row=>row.id===budget.id)?
        previous.budgets.map(row=>row.id===budget.id?budget:row):[...previous.budgets,budget]}))
    }
    if(draft.kind==='savings') {
      const {item}=draft
      if(!item.title.trim())return
      const deposit=draft.saved?paise(draft.saved):0
      if(draft.saved&&!deposit&&!/^0+(?:\.0{1,2})?$/.test(draft.saved)) {setError('Enter a valid saved amount.');return}
      const goal={...item,title:item.title.trim(),target:amount,saved:deposit}
      saved=update(previous=>({...previous,savings:previous.savings.some(row=>row.id===goal.id)?
        previous.savings.map(row=>row.id===goal.id?goal:row):[...previous.savings,goal]}))
    }
    if(saved)setDraft(null)
  }
  return <div className="expense-ledger stack">
    <StationerySurface kind="agenda-sheet" className="expense-balance stack">
      <div className="expense-endpaper" aria-hidden="true"/>
      <div className="module-heading"><div><p className="kicker">Net balance</p><h2>{money(income-spending)}</h2></div><div className="actions">
        <label>Month<select aria-label="Expense month" value={month} onChange={event=>{setMonth(event.target.value);setDraft(null)}}>{months.map((name,index)=><option key={name} value={'2027-'+String(index+1).padStart(2,'0')}>{name} 2027</option>)}</select></label>
        <button className="primary" onClick={()=>edit({kind:'entry',item:{id:crypto.randomUUID(),date:date.startsWith(month)?date:month+'-01',type:'Expense',category:'',label:'',amount:0},amount:''})}><Plus size={16}/> Add transaction</button>
      </div></div>
      <dl className="money-summary"><div><dt>Income</dt><dd>{money(income)}</dd></div><div><dt>Expenses</dt><dd>{money(spending)}</dd></div></dl>
    </StationerySurface>
    {draft&&<form className="stationery-sheet page-panel stack" onSubmit={submit}>
      <h2>{draft.kind==='entry'?'Transaction':draft.kind==='budget'?'Monthly budget':'Savings goal'}</h2>
      <div className="fields">
        {draft.kind==='entry'&&<>
          <label>Description<input autoFocus required maxLength={140} value={draft.item.label} onChange={event=>setDraft({...draft,item:{...draft.item,label:event.target.value}})}/></label>
          <label>Type<select aria-label="Transaction type" value={draft.item.type} onChange={event=>setDraft({...draft,item:{...draft.item,type:event.target.value as Transaction['type'],category:''}})}><option>Expense</option><option>Income</option></select></label>
          <DateInput label="Transaction date" required value={draft.item.date} change={value=>setDraft({...draft,item:{...draft.item,date:value}})}/>
        </>}
        {(draft.kind==='budget'||draft.kind==='entry')&&<label>Category<input list="money-categories" required maxLength={80} value={draft.item.category}
          onChange={event=>{const category=event.target.value;setDraft(draft.kind==='entry'?{...draft,item:{...draft.item,category}}:{...draft,item:{...draft.item,category}})}}/>
          <datalist id="money-categories">{[...new Set([...(draft.kind==='entry'&&draft.item.type==='Income'?incomeCategories:expenseCategories),...phase.transactions.map(entry=>entry.category)])].map(value=><option key={value} value={value}/>)}</datalist></label>}
        {draft.kind==='savings'&&<label>Goal name<input autoFocus maxLength={140} required value={draft.item.title} onChange={event=>setDraft({...draft,item:{...draft.item,title:event.target.value}})}/></label>}
        <label>{draft.kind==='savings'?'Target (INR)':'Amount (INR)'}<input inputMode="decimal" required maxLength={11} value={draft.amount} onChange={event=>setDraft({...draft,amount:event.target.value})}/></label>
        {draft.kind==='savings'&&<label>Saved so far (INR)<input inputMode="decimal" maxLength={11} value={draft.saved} onChange={event=>setDraft({...draft,saved:event.target.value})}/></label>}
      </div>
      {error&&<FieldError>{error}</FieldError>}
      <div className="actions"><button className="primary">Save {draft.kind==='entry'?'transaction':draft.kind==='budget'?'budget':'savings goal'}</button>
        <button className="secondary" type="button" onClick={()=>setDraft(null)}>Cancel</button></div>
    </form>}
    <div className="module-split transaction-split">
      <StationerySurface kind="ruled-ledger" className="expense-transactions stack" aria-label="Transaction ledger">
        <div className="module-heading"><h2>Transactions</h2><div className="actions"><label>Show<select aria-label="Transaction filter" value={filter} onChange={event=>setFilter(event.target.value)}><option>All</option><option>Expense</option><option>Income</option></select></label><button className="secondary" disabled={!entries.length} onClick={()=>downloadCsv(entries,month)}><Download size={16}/> Export CSV</button></div></div>
        {!entries.length&&<EmptyState>No transactions in this view.</EmptyState>}
        <ul className="module-list expense-rows">{entries.map(entry=><li className="module-row" key={entry.id}>
          <div className="module-row-main"><strong>{entry.label}</strong><p className="module-meta">{entry.category} · {dateTitle(entry.date,{month:'short',day:'numeric'})}</p></div>
          <strong className={entry.type==='Income'?'positive-money':''}>{entry.type==='Income'?'+':'−'}{money(entry.amount)}</strong>
          <div className="actions"><button className="icon bordered" aria-label={'Edit '+entry.label} onClick={()=>edit({kind:'entry',item:entry,amount:toInput(entry.amount)})}><Pencil size={15}/></button>
            <Remove label={entry.label} remove={()=>update(previous=>({...previous,transactions:previous.transactions.filter(item=>item.id!==entry.id)}))}/></div>
        </li>)}</ul>
      </StationerySurface>
      <div className="stack expense-planning">
        <StationerySurface kind="stationery-sheet" className="expense-chart stack"><div className="expense-chart-heading"><h2>Spending by category</h2><Art sprite={4} className="expense-pressed-flower"/></div>
          {!breakdown.length&&<p className="muted">No expenses for this month.</p>}
          {breakdown.map(([key,amount])=>{
            const label=monthEntries.find(item=>item.category.toLowerCase()===key)?.category??key
            return <div key={key} className="spending-bar"><span>{label}</span><Meter label={label+' share of spending'} value={amount/spending*100}>{money(amount)} · {Math.round(amount/spending*100)}%</Meter></div>
          })}
        </StationerySurface>
        <details className="ruled-ledger expense-secondary"><summary>Budgets</summary><div className="stack"><div className="module-heading"><button className="secondary" onClick={()=>edit({kind:'budget',item:{id:crypto.randomUUID(),month,category:'',amount:0},amount:''})}><Plus size={16}/> Add budget</button></div>
          {!budgets.length&&<p className="muted">Set a monthly spending limit by category.</p>}
          {budgets.map(item=>{
            const spent=amounts.get(item.category.toLowerCase())??0
            return <div className="budget-row" key={item.id}><div className="module-heading"><strong>{item.category}</strong><div className="actions">
              <button className="icon" aria-label={'Edit '+item.category+' budget'} onClick={()=>edit({kind:'budget',item,amount:toInput(item.amount)})}><Pencil size={15}/></button>
              <Remove label={item.category+' budget'} remove={()=>update(previous=>({...previous,budgets:previous.budgets.filter(row=>row.id!==item.id)}))}/></div></div>
              <Meter label={item.category+' budget used'} value={spent/item.amount*100}>{money(spent)} / {money(item.amount)}</Meter>
              {spent>item.amount&&<p className="module-meta">Over budget by {money(spent-item.amount)}</p>}</div>
          })}
        </div></details>
        <details className="ruled-ledger expense-secondary"><summary>Savings goals</summary><div className="stack"><div className="module-heading">
          <button className="secondary" onClick={()=>edit({kind:'savings',item:{id:crypto.randomUUID(),title:'',target:0,saved:0},amount:'',saved:''})}><Plus size={16}/> Add savings goal</button></div>
          {!phase.savings.length&&<p className="muted">Track a savings target and the amount set aside.</p>}
          {phase.savings.map(item=><div className="budget-row" key={item.id}><div className="module-heading"><strong>{item.title}</strong><div className="actions">
            <button className="icon" aria-label={'Edit '+item.title} onClick={()=>edit({kind:'savings',item,amount:toInput(item.target),saved:toInput(item.saved)})}><Pencil size={15}/></button>
            <Remove label={item.title} remove={()=>update(previous=>({...previous,savings:previous.savings.filter(row=>row.id!==item.id)}))}/></div></div>
            <Meter label={item.title+' savings progress'} value={item.saved/item.target*100}>{money(item.saved)} / {money(item.target)}</Meter></div>)}
        </div></details>
      </div>
    </div>
  </div>
}
