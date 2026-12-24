import { MessageCircle, X } from 'lucide-react'
import Panel from './Panel.jsx'
import CartLines from './CartLines.jsx'
import ShippingNote from './ShippingNote.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { describe, useOptions } from '../utils/options.js'
import { useDeliveryConfig } from '../data/delivery.js'
import { money } from '../utils/format.js'
import { openWhatsApp, orderMessage } from '../utils/whatsapp.js'
import { href } from '../utils/router.js'

export default function CartDrawer() {
  const { cartOpen, setCartOpen, lines, count, subtotal, unpriced, notify } = useStore()
  const close = () => setCartOpen(false)
  const options = useOptions()
  const distance = useDeliveryConfig()?.enabled   // then WhatsApp orders go through checkout
  const chosen = lines.map((l) => ({ ...l, options: describe(options, l.product) }))
  return (
    <Panel open={cartOpen} onClose={close} label="Shopping cart">
      <div className="panel-head">
        <h2>Your Cart <small>({count})</small></h2>
        <button className="icon" onClick={close} aria-label="Close cart"><X /></button>
      </div>
      {!lines.length ? (
        <div className="empty">
          <p>Your cart is waiting to bloom.</p>
          <a className="btn" href={href('/shop')} onClick={close}>Explore the shop</a>
        </div>
      ) : (
        <>
          <CartLines onNavigate={close} />
          <div className="drawer-foot">
            {!unpriced && <ShippingNote subtotal={subtotal} />}
            <p className="total"><span>Subtotal</span><strong>{unpriced ? 'To be confirmed' : money(subtotal)}</strong></p>
            <a className="btn block" href={href('/checkout')} onClick={close}>Proceed to Checkout</a>
            {distance ? <p className="muted">Delivery charges are calculated at checkout from your address.</p> : (
              <button className="btn outline block drawer-alt" onClick={() => openWhatsApp(orderMessage(chosen, subtotal)) || notify('WhatsApp ordering is not set up yet.')}>
                <MessageCircle size={17} /> Order on WhatsApp
              </button>
            )}
            <a className="text-btn" href={href('/cart')} onClick={close}>View cart</a>
            <button className="text-btn" onClick={close}>Continue shopping</button>
          </div>
        </>
      )}
    </Panel>
  )
}
