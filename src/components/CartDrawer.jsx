import { X } from 'lucide-react'
import Panel from './Panel.jsx'
import CartLines from './CartLines.jsx'
import ShippingNote from './ShippingNote.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { money } from '../utils/format.js'
import { href } from '../utils/router.js'

export default function CartDrawer() {
  const { cartOpen, setCartOpen, lines, count, subtotal, unpriced } = useStore()
  const close = () => setCartOpen(false)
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
            <a className="btn block" href={href('/cart')} onClick={close}>Proceed to order</a>
            <button className="text-btn" onClick={close}>Continue shopping</button>
          </div>
        </>
      )}
    </Panel>
  )
}
