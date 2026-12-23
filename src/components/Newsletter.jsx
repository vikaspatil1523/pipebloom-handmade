import { useState } from 'react'
import { storeConfig } from '../data/storeConfig.js'
import { openWhatsApp } from '../utils/whatsapp.js'
import { useStore } from '../context/StoreContext.jsx'
import Reveal from './Reveal.jsx'

export default function Newsletter() {
  const { notify } = useStore()
  const [name, setName] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const sent = openWhatsApp(`Hello ${storeConfig.brandName}! Please add me to your new-arrival updates. My name is ${name}.`)
    if (!sent) notify('WhatsApp updates are not set up yet. Please email us.')
  }
  return (
    <Reveal className="newsletter">
      <h2>Join the Bloom List</h2>
      <p>Be first to hear about new designs and festive collections.</p>
      {storeConfig.newsletterFormUrl ? (
        <a className="btn" href={storeConfig.newsletterFormUrl} target="_blank" rel="noreferrer">Subscribe</a>
      ) : (
        <form onSubmit={submit}>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" />
          <button className="btn">Join on WhatsApp</button>
        </form>
      )}
    </Reveal>
  )
}
