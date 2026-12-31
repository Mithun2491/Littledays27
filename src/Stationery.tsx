import type {ComponentPropsWithoutRef} from 'react'

type SurfaceKind = 'stationery-sheet' | 'ruled-ledger' | 'agenda-sheet'

export function StationerySurface({kind, className, ...props}: ComponentPropsWithoutRef<'section'> & {kind: SurfaceKind}) {
  return <section className={className ? `${kind} ${className}` : kind} {...props}/>
}
