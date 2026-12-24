import { useEffect, useState } from 'react'
import { CreditCard, MessageCircle, Smartphone } from 'lucide-react'
import UpiPopup from './UpiPopup.jsx'
import { useDeliveryConfig } from '../data/delivery.js'
import { loadPaymentSettings } from '../data/payments.js'
import { useStore } from '../context/StoreContext.jsx'
import { colourOf, describe, saveBuyNow, setOption, useOptions } from '../utils/options.js'
import { navigate } from '../utils/router.js'
import { openWhatsApp, productMessage } from '../utils/whatsapp.js'

export function ColourSelect({ product }) {
  const all = useOptions()
  if (!product.colours?.length) return null
  return (
    <label className="colour-pick">
      <span>Colour</span>
      <select value={colourOf(all, product)} onChange={(e) => setOption(product.id, 'colour', e.target.value)} aria-label={`Colour for ${product.name}`}>
        <option value="">Choose colour</option>
        {product.colours.map((c) => <option key={c.name}>{c.name}</option>)}
      </select>
    </label>
  )
}

export function ColourSwatches({ product }) {
  const all = useOptions()
  if (!product.colours?.length) return null
  const chosen = colourOf(all, product)
  return (
    <div className="swatches" role="group" aria-label="Colour">
      <p>Selected colour: <b>{chosen || 'choose one'}</b></p>
      <div>
        {product.colours.map((c) => (
          <button type="button" key={c.name} aria-pressed={chosen === c.name} aria-label={c.name} onClick={() => setOption(product.id, 'colour', c.name)}>
            {c.image && <img src={c.image} alt="" />}
            <span>{c.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function OrderButtons({ product, qty = 1, small = false }) {
  const all = useOptions()
  const { notify } = useStore()
  const distance = useDeliveryConfig()?.enabled
  const [upi, setUpi] = useState(false)
  const [settings, setSettings] = useState(null)
  const [cards, setCards] = useState(false)
  useEffect(() => {
    let live = true
    loadPaymentSettings().then((s) => { if (live) { setSettings(s); setCards(Boolean(s.gateway_enabled)) } })
    return () => { live = false }
  }, [])
  const sold = product.inStock === false
  const ready = () => {
    if (!product.colours?.length || colourOf(all, product)) return true
    notify('Please choose a colour first.')
    return false
  }
  const whatsapp = () => ready() && (openWhatsApp(productMessage(product, qty, { ...describe(all, product), ...(distance ? { 'Delivery charges': 'extra, as per distance' } : {}) })) || notify('WhatsApp ordering is not set up yet.'))
  const payOnline = () => {
    if (!ready()) return
    saveBuyNow({ id: product.id, qty })
    navigate('/checkout?buy=1')
  }
  return (
    <div className={`order-buttons ${small ? 'compact' : ''}`}>
      <button type="button" className={`btn wa ${small ? 'small' : ''} block`} disabled={sold} onClick={whatsapp}><MessageCircle size={small ? 14 : 17} /> Order on WhatsApp</button>
      <button type="button" className={`btn ${small ? 'small' : ''} block`} disabled={sold} onClick={() => ready() && setUpi(true)}><Smartphone size={small ? 14 : 17} /> Pay via UPI</button>
      {cards && <button type="button" className={`btn ${small ? 'small' : ''} block outline cards`} disabled={sold} onClick={payOnline}><CreditCard size={small ? 14 : 17} /> Pay by Card / Net Banking</button>}
      {upi && <UpiPopup product={product} qty={qty} options={describe(all, product)} settings={settings} onClose={() => setUpi(false)} />}
    </div>
  )
}
