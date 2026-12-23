import { useEffect, useRef } from 'react'

// Shared accessible drawer built on the native <dialog>: traps focus, closes with Esc.
export default function Panel({ open, onClose, side = 'right', label, children }) {
  const ref = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  // Close the drawer whenever the page changes (link clicks, back button).
  useEffect(() => {
    const onNavigate = () => close.current()
    window.addEventListener('hashchange', onNavigate)
    return () => window.removeEventListener('hashchange', onNavigate)
  }, [])
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} className={`panel ${side}`} aria-label={label} onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}>
      {open && <div className="panel-inner">{children}</div>}
    </dialog>
  )
}
