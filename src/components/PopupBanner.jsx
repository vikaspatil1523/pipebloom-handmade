import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { storeConfig, fullName } from '../data/storeConfig.js'
import { asset } from '../utils/format.js'
import { href } from '../utils/router.js'

const KEY = 'pipebloom-popup-seen'
const seen = () => { try { return sessionStorage.getItem(KEY) } catch { return null } }

// Shown once per visit on the home page. It waits for the picture, so an empty box never appears.
export default function PopupBanner() {
  const popup = storeConfig.popup || {}
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (!popup.on || !popup.image || seen() === popup.image) return
    let live = true
    const img = new Image()
    img.onload = () => setTimeout(() => live && setOpen(true), 800)
    img.src = asset(popup.image)
    return () => { live = false }
  }, [popup.on, popup.image])
  useEffect(() => { if (open && !box.current.open) box.current.showModal() }, [open])
  if (!open) return null
  const close = () => {
    try { sessionStorage.setItem(KEY, popup.image) } catch { /* private mode */ }
    setOpen(false)
  }
  const picture = <img src={asset(popup.image)} alt={`${fullName} offer`} />
  return (
    <dialog ref={box} className="popup-banner" aria-label="Offer" onClose={close} onClick={(e) => e.target === box.current && close()}>
      <button type="button" className="popup-close" onClick={close} aria-label="Close offer"><X size={20} /></button>
      {popup.link ? <a href={href(popup.link)} onClick={close}>{picture}</a> : picture}
    </dialog>
  )
}
