import { CreditCard, MessageCircle } from 'lucide-react'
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

export default function OrderButtons({ product, qty = 1, small = false }) {
  const all = useOptions()
  const { notify } = useStore()
  const sold = product.inStock === false
  const ready = () => {
    if (!product.colours?.length || colourOf(all, product)) return true
    notify('Please choose a colour first.')
    return false
  }
  const whatsapp = () => ready() && (openWhatsApp(productMessage(product, qty, describe(all, product))) || notify('WhatsApp ordering is not set up yet.'))
  const payOnline = () => {
    if (!ready()) return
    saveBuyNow({ id: product.id, qty })
    navigate('/checkout?buy=1')
  }
  return (
    <div className={`order-buttons ${small ? 'compact' : ''}`}>
      <button type="button" className={`btn wa ${small ? 'small' : ''} block`} disabled={sold} onClick={whatsapp}><MessageCircle size={small ? 14 : 17} /> Order on WhatsApp</button>
      <button type="button" className={`btn ${small ? 'small' : ''} block`} disabled={sold} onClick={payOnline}><CreditCard size={small ? 14 : 17} /> Pay Online</button>
    </div>
  )
}
