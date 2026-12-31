import {ConfirmDialog,FieldError,SaveStatus,SectionLoading} from './Interaction'
import {useState} from 'react'
import {Download, Upload} from 'lucide-react'
import {downloadJson,usePlanner,type PlannerData} from './planner-store'

export function PlannerBackup() {
  const {data,save}=usePlanner()
  const [staged,setStaged]=useState<PlannerData|null>(null)
  const [status,setStatus]=useState('')
  const [restored,setRestored]=useState(false)
  const [busy,setBusy]=useState(false)
  const [confirming,setConfirming]=useState(false)
  async function readFile(file:File) {
    setStaged(null)
    setRestored(false)
    setStatus('')
    setBusy(true)
    try {
      const {readBackup}=await import('./backup-schema')
      setStaged(await readBackup(file))
    } catch(reason) {setStatus(reason instanceof Error?reason.message:'This planner backup could not be read.')}
    finally {setBusy(false)}
  }
  return <section className="ruled-ledger page-panel stack backup-panel" aria-label="Private browser workspace">
    <h2>Private browser workspace</h2><p className="muted">Planner records are stored in this browser. Use a backup to move them or keep a separate copy.</p>
    <p className="muted">The backup includes your profile and any private emergency or medical details, contacts, notebook content, tasks, journals, expenses, and photos. Keep this file somewhere private.</p>
    <div className="actions">
      <button className="primary" onClick={()=>downloadJson('little-days-backup.json',{format:'little-days-planner',version:1,data})}><Download size={16}/> Download backup</button>
      <label className="secondary file-button"><Upload size={16}/>{busy?'Reading…':'Choose backup file'}<input type="file" accept=".json,application/json" aria-label="Choose backup file" disabled={busy} onChange={event=>{
        const file=event.target.files?.[0]
        event.target.value=''
        if(file) void readFile(file)
      }}/></label>
    </div>
    {staged&&<div className="backup-preview stack">
      <p>The backup contains {staged.contacts.length} contacts, {staged.notes.notebooks.length} notebooks, and {staged.notes.pages.length} note pages. Restoring it replaces the planner records in this browser space.</p>
      <div className="actions"><button className="secondary" onClick={()=>setConfirming(true)}>Review restore</button><button className="text-button" onClick={()=>setStaged(null)}>Discard backup file</button></div>
    </div>}
    {staged&&confirming&&<ConfirmDialog title="Replace this browser’s planner?" confirmLabel="Replace with backup" onCancel={()=>setConfirming(false)} onConfirm={()=>{
      if(!save(()=>staged)) return false
      setStaged(null)
      setRestored(true)
      setStatus('Planner backup restored.')
      return true
    }}>
      <p>This restores {staged.contacts.length} contacts and {staged.notes.pages.length} note pages, along with all other records in the chosen file. Existing records in this browser workspace will be replaced.</p>
    </ConfirmDialog>}
    {busy&&<SectionLoading>Reading your backup…</SectionLoading>}
    {status&&(restored?<SaveStatus>{status}</SaveStatus>:<FieldError>{status}</FieldError>)}
  </section>
}
