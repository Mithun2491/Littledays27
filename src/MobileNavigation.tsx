import {useLayoutEffect, useRef, type ReactNode} from 'react'

export function MobileNavigation({children, dismiss, opener}: {children: ReactNode; dismiss: () => void; opener: HTMLElement | null}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closing = useRef<Animation|null>(null)

  function close() {
    const dialog = dialogRef.current
    if(!dialog||window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dismiss()
      return
    }
    if(closing.current) return
    const animation=dialog.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-18px)'}],
      {duration:165,easing:'ease-out',fill:'forwards'})
    closing.current=animation
    void animation.finished.then(()=>dismiss(),()=>{})
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current!
    const root = document.documentElement
    const overflow = root.style.overflow

    dialog.showModal()
    root.style.overflow = 'hidden'
    dialog.querySelector<HTMLButtonElement>('.close-menu')?.focus()

    return () => {
      closing.current?.cancel()
      closing.current=null
      dialog.close()
      root.style.overflow = overflow
      if (opener?.getClientRects().length) opener.focus({preventScroll: true})
    }
  }, [opener])

  return <dialog
    ref={dialogRef}
    className="navigation-dialog no-print"
    id="mobile-navigation"
    aria-label="Planner navigation"
    onCancel={event => {event.preventDefault(); close()}}
    onClickCapture={event=>{
      if(event.target instanceof Element&&event.target.closest('.close-menu')) {
        event.stopPropagation()
        close()
      }
    }}
    onClick={event => {
      if (event.target === event.currentTarget && event.detail > 0) {
        const {left, right, top, bottom} = event.currentTarget.getBoundingClientRect()
        if (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom) close()
      }
    }}
    onKeyDown={event => {
      if (event.key !== 'Tab') return
      const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)'))
        .filter(control => control.getClientRects().length && control.tabIndex >= 0)
      const first = controls[0]
      const last = controls.at(-1)
      if ((event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault()
        const destination = event.shiftKey ? last : first
        destination?.focus()
      }
    }}
  >{children}</dialog>
}
