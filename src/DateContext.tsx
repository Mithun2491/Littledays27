import {dateTitle,tamilLabel} from './calendar'

export function DateContext({date,period}:{date:string;period?:string}) {
  return <div className="date-context">
    <h2>{period??dateTitle(date)}</h2>
    {period&&<p className="muted"><time dateTime={date}>{dateTitle(date)}</time></p>}
    <p className="tamil-day" lang="ta">{tamilLabel(date)}</p>
  </div>
}
