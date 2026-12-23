import { storeConfig, fullName } from '../data/storeConfig.js'
import { hasWhatsApp, whatsappLink } from '../utils/whatsapp.js'

export default function FloatingWhatsApp() {
  if (!hasWhatsApp()) return null
  return (
    <a className="wa-float" href={whatsappLink(`Hello ${fullName}!\nI would like to know more about your handmade flowers.`)}
      target="_blank" rel="noreferrer" aria-label={`Chat with ${storeConfig.brandName} on WhatsApp`}>
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 21l1.65-4.8A9 9 0 1 1 8 19.4z" />
        <path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2.2-1-1 .9c-1.2-.5-2.2-1.5-2.7-2.7l.9-1-1-2.2z" />
      </svg>
    </a>
  )
}
