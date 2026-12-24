import { useRef, useState } from 'react'
import CartLines from '../components/CartLines.jsx'
import ShippingNote from '../components/ShippingNote.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { storeConfig } from '../data/storeConfig.js'
import { money } from '../utils/format.js'
import { href } from '../utils/router.js'
import { createUpiOrder, newId, readPending, savePending, usePaymentSettings } from '../data/payments.js'
import { navigate } from '../utils/router.js'
import { hasWhatsApp, openWhatsApp, orderMessage, whatsappLink } from '../utils/whatsapp.js'

const blank = { name: '', phone: '', address: '', pincode: '', note: '' }

export default function Checkout() {
  const { lines, subtotal, unpriced } = useStore()
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState('')
  const payments = usePaymentSettings()
  const [busy, setBusy] = useState(false)
  const [payError, setPayError] = useState('')
  const attempt = useRef({ key: '', id: '' })

  const field = (key, label, props = {}, Tag = 'input') => (
    <label>
      {label}
      <Tag value={form[key]} aria-invalid={!!errors[key]} onChange={(e) => { setForm({ ...form, [key]: e.target.value }); setSent('') }} {...props} />
      {errors[key] && <small role="alert">{errors[key]}</small>}
    </label>
  )

  // Shared by both buttons: returns the trimmed details, or null and shows what is wrong.
  const validate = () => {
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]))
    const found = {}
    if (clean.name.length < 2) found.name = 'Please enter your name.'
    if (!/^(\+?91|0)?[6-9]\d{9}$/.test(clean.phone.replace(/[\s-]/g, ''))) found.phone = 'Enter a 10-digit Indian mobile number.'
    if (clean.address.length < 10) found.address = 'Please enter your full delivery address.'
    if (!/^[1-9]\d{5}$/.test(clean.pincode)) found.pincode = 'Enter a 6-digit PIN code.'
    setErrors(found)
    return Object.keys(found).length ? null : clean
  }

  const submit = (e) => {
    e.preventDefault()
    const clean = validate()
    if (!clean || !hasWhatsApp()) return
    const message = orderMessage(lines, subtotal, clean)
    openWhatsApp(message)
    setSent(whatsappLink(message))
  }

  const upiOn = payments?.upi_enabled
  const payOnline = async () => {
    const clean = validate()
    if (!clean || busy) return
    setBusy(true); setPayError('')
    const items = lines.map((l) => ({ slug: l.id, qty: l.qty }))
    // The same cart and details reuse the same id, so a double tap cannot create two orders.
    const key = JSON.stringify([clean, items])
    if (attempt.current.key !== key) attempt.current = { key, id: newId() }
    try {
      const order = await createUpiOrder(attempt.current.id, clean, items)
      savePending({ ...order, customer: clean, cart: items })
      navigate('/pay')
    } catch (x) { setPayError(x.message) }
    setBusy(false)
  }

  const waiting = readPending()
  const resume = waiting && !waiting.submitted && (
    <p className="pay-note">Order {waiting.order_no} is waiting for payment details. <a href={href('/pay')}>Continue payment</a></p>
  )

  if (!lines.length)
    return (
      <div className="section page empty">
        <h1>Your cart is empty</h1>
        {resume}
        <a className="btn" href={href('/shop')}>Explore the shop</a>
      </div>
    )

  return (
    <div className="section page">
      <SectionHeading as="h1" title="Your Order" subtitle={payments?.upi_enabled ? 'Check your items, add delivery details and choose how to order' : 'Check your items, add delivery details and send on WhatsApp'} />
      {resume}
      <div className="checkout">
        <form onSubmit={submit} noValidate>
          <h2>Delivery details</h2>
          {field('name', 'Full name', { autoComplete: 'name' })}
          {field('phone', 'Phone number', { type: 'tel', autoComplete: 'tel', inputMode: 'tel' })}
          {field('address', 'Delivery address', { rows: 3, autoComplete: 'street-address' }, 'textarea')}
          {field('pincode', 'PIN code', { inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' })}
          {field('note', 'Gift message or note (optional)', { rows: 2 }, 'textarea')}
          {!hasWhatsApp() && (
            <p className="warning" role="alert">Online ordering isn’t switched on yet. Please email {storeConfig.contactEmail}.</p>
          )}
          {upiOn && (
            <>
              <button type="button" className="btn large block" disabled={busy || unpriced} onClick={payOnline}>
                {busy ? 'Creating your order…' : 'Pay Online via UPI'}
              </button>
              {unpriced
                ? <p className="muted">UPI is available when every item has a price. Please order on WhatsApp.</p>
                : <p className="muted">Delivery charge, if any, is added before you pay. Your details are saved to process the order.</p>}
              {payError && <p className="warning" role="alert">{payError}</p>}
            </>
          )}
          <button className={`btn large block ${upiOn ? 'outline' : ''}`} disabled={!hasWhatsApp()}>
            {upiOn ? 'Place Order via WhatsApp' : 'Send order on WhatsApp'}
          </button>
          {sent && (
            <div className="confirm" role="status" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}>
              <h3>Almost done!</h3>
              <p>Press <strong>send</strong> in WhatsApp to place your order. We’ll reply to confirm it.</p>
              <a className="btn block" href={sent} target="_blank" rel="noreferrer">Order on WhatsApp</a>
            </div>
          )}
          <p className="muted">{upiOn ? 'WhatsApp orders are confirmed and paid after we reply.' : 'No payment is taken on this website. We confirm availability and payment on WhatsApp.'}</p>
        </form>
        <aside>
          <h2>Order summary</h2>
          <CartLines />
          {!unpriced && <ShippingNote subtotal={subtotal} />}
          <p className="total"><span>Total</span><strong>{unpriced ? 'To be confirmed' : money(subtotal)}</strong></p>
          <p className="muted">{!unpriced && storeConfig.freeShippingAbove && subtotal >= storeConfig.freeShippingAbove ? 'Free shipping included.' : payments?.upi_enabled && Number(payments.delivery_charge) > 0 && !unpriced ? `UPI orders add ${money(Number(payments.delivery_charge))} delivery.` : 'Delivery charge, if any, is confirmed on WhatsApp.'}</p>
        </aside>
      </div>
    </div>
  )
}
