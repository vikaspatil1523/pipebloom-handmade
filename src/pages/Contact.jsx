import { Instagram, Mail, MessageCircle } from 'lucide-react'
import SectionHeading from '../components/SectionHeading.jsx'
import { storeConfig } from '../data/storeConfig.js'
import { hasWhatsApp, whatsappLink } from '../utils/whatsapp.js'

export default function Contact() {
  return (
    <div className="section page">
      <SectionHeading as="h1" title="Say Hello" subtitle="Custom colours, gifting ideas or a question about your order" />
      <div className="contact">
        {hasWhatsApp && (
          <a href={whatsappLink(`Hello ${storeConfig.brandName}!`)} target="_blank" rel="noreferrer"><MessageCircle /><b>WhatsApp</b><span>Chat with us</span></a>
        )}
        <a href={storeConfig.instagramUrl} target="_blank" rel="noreferrer"><Instagram /><b>Instagram</b><span>{storeConfig.instagramHandle}</span></a>
        <a href={`mailto:${storeConfig.contactEmail}`}><Mail /><b>Email</b><span>{storeConfig.contactEmail}</span></a>
      </div>
    </div>
  )
}
