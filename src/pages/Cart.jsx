import CartLines from '../components/CartLines.jsx'
import ShippingNote from '../components/ShippingNote.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { money } from '../utils/format.js'
import { href } from '../utils/router.js'

export default function Cart() {
  const { lines, subtotal, unpriced } = useStore()
  if (!lines.length)
    return (
      <div className="section page empty">
        <h1>Your cart is empty</h1>
        <a className="btn" href={href('/shop')}>Explore the shop</a>
      </div>
    )
  return (
    <div className="section page cart-page">
      <SectionHeading as="h1" title="Your Cart" subtitle="Check your flowers, then continue to checkout" />
      <CartLines />
      {!unpriced && <ShippingNote subtotal={subtotal} />}
      <p className="total"><span>Subtotal</span><strong>{unpriced ? 'To be confirmed' : money(subtotal)}</strong></p>
      <a className="btn large block" href={href('/checkout')}>Proceed to Checkout</a>
      <a className="text-btn" href={href('/shop')}>Continue shopping</a>
    </div>
  )
}
