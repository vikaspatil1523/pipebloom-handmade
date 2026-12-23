import { storeConfig } from '../data/storeConfig.js'
import { money } from '../utils/format.js'

export default function ShippingNote({ subtotal }) {
  const goal = storeConfig.freeShippingAbove
  if (!goal) return <p className="ship-note">Delivery charges are confirmed on WhatsApp.</p>
  return (
    <div className="ship-note">
      <p>{subtotal >= goal ? 'You’ve unlocked free shipping 🌸' : `Add ${money(goal - subtotal)} more for free shipping`}</p>
      <progress max={goal} value={Math.min(subtotal, goal)} />
    </div>
  )
}
