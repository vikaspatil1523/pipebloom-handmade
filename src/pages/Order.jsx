import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, Clock, MessageCircle, XCircle } from 'lucide-react'
import SmartImage from '../components/SmartImage.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { gateway } from '../data/payments.js'
import { lastOrder, saveAttempt, saveLastOrder } from '../utils/cashfree.js'
import { rememberTrack, trackPath } from '../data/tracking.js'
import { money } from '../utils/format.js'
import { href } from '../utils/router.js'
import { supportMessage, whatsappLink } from '../utils/whatsapp.js'

const VIEW = {
  paid: { icon: CheckCircle2, title: 'Order Confirmed', label: 'Paid', text: 'Thank you! We have received your payment and will start on your flowers.' },
  pending: { icon: Clock, title: 'Payment not completed yet', label: 'Pending', text: 'If money left your account, do not pay again. Check the status in a few minutes.' },
  failed: { icon: XCircle, title: 'Payment failed', label: 'Failed', text: 'The payment did not go through. You can try again.' },
  cancelled: { icon: XCircle, title: 'Payment cancelled', label: 'Cancelled', text: 'The payment was not completed. You can try again when you are ready.' },
}

export default function Order() {
  const { removeOrdered } = useStore()
  const [saved] = useState(lastOrder)
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const tries = useRef(0)

  const check = useCallback(async () => {
    if (!saved?.token) return
    setChecking(true)
    try { setOrder(await gateway('status', { token: saved.token })); setError('') }
    catch (x) { setError(x.message) }
    setChecking(false)
  }, [saved])
  useEffect(() => { check() }, [check])

  // Banks can take a few seconds, so ask again a few times.
  useEffect(() => {
    if (order?.payment_status !== 'pending' || tries.current >= 5) return
    const timer = setTimeout(() => { tries.current += 1; check() }, 4000)
    return () => clearTimeout(timer)
  }, [order, check])

  // Empty the paid items from the cart, once.
  useEffect(() => {
    if (order?.payment_status !== 'paid' || !saved?.cart) return
    removeOrdered(saved.cart)
    saveAttempt(null)
    saveLastOrder({ token: saved.token })
    delete saved.cart
    try { sessionStorage.removeItem('pipebloom-checkout') } catch { /* private mode */ }
  }, [order, saved, removeOrdered])

  if (!saved?.token || (error && !order))
    return (
      <div className="section page empty">
        <h1>{saved?.token ? 'Could not check your order' : 'No order to show'}</h1>
        {error && <p role="alert">{error}</p>}
        {saved?.token ? <button className="btn" onClick={check}>Try again</button> : <a className="btn" href={href('/shop')}>Explore the shop</a>}
      </div>
    )
  if (!order) return <p className="loading">Checking your payment…</p>

  const view = VIEW[order.payment_status] || VIEW.pending
  const Icon = view.icon
  const c = order.customer
  return (
    <div className="section page receipt">
      {order.test && <p className="test-banner">Test mode: no real money was taken. This is not a real order.</p>}
      <div className={`receipt-head ${order.payment_status}`}>
        <Icon size={54} aria-hidden="true" />
        <h1>{view.title}</h1>
        <p>{view.text}</p>
      </div>
      <dl className="receipt-facts">
        <dt>Order ID</dt><dd><b>{order.order_no}</b></dd>
        <dt>Payment status</dt><dd><b>{view.label}</b></dd>
        {order.payment_status === 'paid' && order.payment_mode && <><dt>Paid by</dt><dd>{order.payment_mode.replace(/_/g, ' ')}</dd></>}
        {order.payment_status === 'paid' && order.txn_ref && <><dt>Transaction reference</dt><dd>{order.txn_ref}</dd></>}
      </dl>
      <ul className="summary">
        {order.items.map((i) => (
          <li key={i.sku}>
            <SmartImage src={i.image} alt={i.name} />
            <div>
              <h4>{i.name}</h4>
              <p>Quantity {i.qty} × {money(i.unit_price)}</p>
              {Object.entries(i.options || {}).map(([k, v]) => <p key={k}>{k}: {v}</p>)}
            </div>
            <strong>{money(i.unit_price * i.qty)}</strong>
          </li>
        ))}
      </ul>
      <p className="sum-row"><span>Subtotal</span><span>{money(order.subtotal)}</span></p>
      <p className="sum-row"><span>Delivery</span><span>{order.delivery_charge ? money(order.delivery_charge) : 'Free'}</span></p>
      <p className="total"><span>Total</span><strong>{money(order.total)}</strong></p>
      <p className="receipt-to"><b>Deliver to</b><br />{c.name}, {c.phone}<br />{c.address}, {c.pincode}</p>
      {order.stale && <p className="muted">Could not refresh just now. Showing the last saved status.</p>}
      {order.payment_status !== 'paid' && (
        <>
          <button className="btn large block" onClick={() => { tries.current = 0; check() }} disabled={checking}>{checking ? 'Checking…' : 'Check payment status'}</button>
          <a className="btn large block outline" href={href('/checkout')}>Try payment again</a>
        </>
      )}
      {order.payment_status === 'paid' && <a className="btn large block outline" href={href(trackPath(order.order_no))} onClick={() => rememberTrack(order.order_no, c.phone)}>Track your order</a>}
      <a className={`btn large block ${order.payment_status === 'paid' ? '' : 'outline'}`} href={whatsappLink(supportMessage(order, view.label))} target="_blank" rel="noreferrer">
        <MessageCircle size={18} /> WhatsApp us about this order
      </a>
      <a className="text-btn" href={href('/shop')}>Continue shopping</a>
    </div>
  )
}
