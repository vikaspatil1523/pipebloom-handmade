import { useEffect, useRef, useState } from 'react'
import { Quantity } from '../components/CartLines.jsx'
import SmartImage from '../components/SmartImage.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { storeConfig } from '../data/storeConfig.js'
import { colourOf, describe, readBuyNow, saveBuyNow, setOption, useOptions } from '../utils/options.js'
import { findProduct } from '../context/StoreContext.jsx'
import { money, priceOf } from '../utils/format.js'
import { href } from '../utils/router.js'
import { createUpiOrder, gateway, newId, readPending, savePending, usePaymentSettings } from '../data/payments.js'
import { navigate } from '../utils/router.js'
import { lastAttempt, loadCashfree, saveAttempt, saveLastOrder } from '../utils/cashfree.js'
import { hasWhatsApp, openWhatsApp, orderMessage, whatsappLink } from '../utils/whatsapp.js'

const blank = { name: '', phone: '', email: '', address: '', pincode: '', note: '' }
// Kept while the tab is open, so nothing is lost if the buyer cancels and comes back.
const remembered = () => { try { return JSON.parse(sessionStorage.getItem('pipebloom-checkout')) || {} } catch { return {} } }

export default function Checkout({ buy = false }) {
  const store = useStore()
  const options = useOptions()
  // "Pay Online" on a bouquet buys just that bouquet; the cart is left alone.
  const [single, setSingle] = useState(() => (buy ? readBuyNow() : null))
  const product = single && findProduct(single.id)
  const lines = !buy ? store.lines : product && product.inStock !== false ? [{ id: single.id, qty: single.qty, product }] : []
  const subtotal = lines.reduce((sum, l) => sum + (priceOf(l.product) || 0) * l.qty, 0)
  const unpriced = lines.some((l) => priceOf(l.product) == null)
  const setQty = (id, qty) => {
    if (!buy) return store.setQty(id, qty)
    const next = { id, qty: Math.max(1, Math.min(qty, 99)) }
    saveBuyNow(next); setSingle(next)
  }
  const [form, setForm] = useState(() => ({ ...blank, ...remembered().form }))
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState('')
  const payments = usePaymentSettings()
  const [busy, setBusy] = useState(false)
  const [payError, setPayError] = useState('')
  const attempt = useRef({ key: '', id: '' })
  const [server, setServer] = useState(null) // { configured, mode }

  const online = payments?.gateway_enabled
  useEffect(() => {
    if (!online) return
    gateway('config').then(setServer).catch(() => setServer({ configured: false }))
    loadCashfree('sandbox').catch(() => {}) // warm up the script; the real mode is used on payment
  }, [online])
  useEffect(() => {
    try { sessionStorage.setItem('pipebloom-checkout', JSON.stringify({ form })) } catch { /* private mode */ }
  }, [form])

  const chosen = () => lines.map((l) => ({ slug: l.id, qty: l.qty, colour: colourOf(options, l.product), custom: (options[l.id]?.custom || '').trim() }))
  const withOptions = () => lines.map((l) => ({ ...l, options: describe(options, l.product) }))
  const needsColour = () => {
    const missing = lines.find((l) => l.product.colours?.length && !colourOf(options, l.product))
    setPayError(missing ? `Please choose a colour for ${missing.product.name}.` : '')
    return Boolean(missing)
  }

  const free = storeConfig.freeShippingAbove && subtotal >= storeConfig.freeShippingAbove
  const delivery = free ? 0 : Number(payments?.delivery_charge || 0)
  const canPayOnline = online && server?.configured && !unpriced

  const field = (key, label, props = {}, Tag = 'input') => (
    <label>
      {label}
      <Tag value={form[key]} aria-invalid={!!errors[key]} onChange={(e) => { setForm({ ...form, [key]: e.target.value }); setErrors((x) => ({ ...x, [key]: '' })); setSent('') }} {...props} />
      {errors[key] && <small role="alert">{errors[key]}</small>}
    </label>
  )

  // Shared by both buttons: returns the trimmed details, or null and shows what is wrong.
  const validate = (needEmail = false) => {
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]))
    const found = {}
    if (clean.name.length < 2) found.name = 'Please enter your name.'
    if (!/^(\+?91|0)?[6-9]\d{9}$/.test(clean.phone.replace(/[\s-]/g, ''))) found.phone = 'Enter a 10-digit Indian mobile number.'
    if (clean.address.length < 10) found.address = 'Please enter your full delivery address.'
    if (!/^[1-9]\d{5}$/.test(clean.pincode)) found.pincode = 'Enter a 6-digit PIN code.'
    if (clean.email && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(clean.email)) found.email = 'Please check your email address.'
    if (needEmail && !clean.email) found.email = 'Email is needed for online payment.'
    setErrors(found)
    if (Object.keys(found).length) { document.querySelector('.checkout form')?.scrollIntoView({ behavior: 'smooth' }); return null }
    return clean
  }

  const payNow = async () => {
    const clean = validate(true)
    if (!clean || busy || needsColour()) return
    setBusy(true); setPayError('')
    const items = chosen()
    // Same cart and details = same order, even after a reload or a cancelled payment.
    const key = JSON.stringify([clean, items])
    let saved = lastAttempt()
    if (saved?.key !== key) saved = { key, id: newId() }
    saveAttempt(saved)
    try {
      let result = await gateway('create', { requestId: saved.id, customer: clean, items })
      if (result.expired) {
        saved = { key, id: newId() }; saveAttempt(saved)
        result = await gateway('create', { requestId: saved.id, customer: clean, items })
      }
      if (result.expired) throw new Error('This payment has expired. Please try again.')
      saveLastOrder({ token: result.token, cart: buy ? [] : items })
      if (result.paid) { navigate('/order'); return }
      const cashfree = await loadCashfree(result.mode)
      const opened = await cashfree.checkout({ paymentSessionId: result.sessionId, redirectTarget: '_self' })
      if (opened?.error) throw new Error(opened.error.message || 'The payment page did not open.')
    } catch (x) { setPayError(x.message) }
    setBusy(false)
  }

  const submit = (e) => {
    e.preventDefault()
    const clean = validate()
    if (!clean || !hasWhatsApp() || needsColour()) return
    const message = orderMessage(withOptions(), subtotal, clean)
    openWhatsApp(message)
    setSent(whatsappLink(message))
  }

  const upiOn = payments?.upi_enabled
  const payOnline = async () => {
    const clean = validate()
    if (!clean || busy || needsColour()) return
    setBusy(true); setPayError('')
    const items = chosen()
    // The same cart and details reuse the same id, so a double tap cannot create two orders.
    const key = JSON.stringify([clean, items])
    if (attempt.current.key !== key) attempt.current = { key, id: newId() }
    try {
      const order = await createUpiOrder(attempt.current.id, clean, items)
      savePending({ ...order, customer: clean, cart: buy ? [] : items })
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
      <SectionHeading as="h1" title="Checkout" subtitle="Add your delivery details and choose how to pay" />
      {resume}
      {online && server?.configured && server.mode !== 'production' && (
        <p className="test-banner">Test mode: online payments use no real money and are not real orders.</p>
      )}
      <div className="checkout">
        <form onSubmit={submit} noValidate>
          <h2>Delivery details</h2>
          {field('name', 'Full name', { autoComplete: 'name' })}
          {field('phone', 'Phone number', { type: 'tel', autoComplete: 'tel', inputMode: 'tel' })}
          {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
          {field('address', 'Delivery address (house, street, area, city, state)', { rows: 3, autoComplete: 'street-address' }, 'textarea')}
          {field('pincode', 'PIN code', { inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' })}
          {field('note', 'Gift message or note (optional)', { rows: 2 }, 'textarea')}
          {!hasWhatsApp() && (
            <p className="warning" role="alert">Online ordering isn’t switched on yet. Please email {storeConfig.contactEmail}.</p>
          )}

          <button type="button" className="btn large block" disabled={busy || !canPayOnline} onClick={payNow}>
            {busy ? 'Please wait…' : unpriced ? 'Pay Online' : `Pay Online · ${money(subtotal + delivery)}`}
          </button>
          <p className="muted">
            {unpriced ? 'Online payment needs a price on every item. Please order on WhatsApp.'
              : payments && !online ? 'Online payment is not switched on yet. Please order below.'
              : online && server && !server.configured ? 'Online payment is not available right now. Please order below.'
              : 'UPI, cards, net banking and more, on Cashfree’s secure page. Your details are saved to process the order.'}
          </p>
          {payError && <p className="warning" role="alert">{payError}</p>}
          {upiOn && (
            <button type="button" className="btn large block outline" disabled={busy || unpriced} onClick={payOnline}>Pay directly by UPI</button>
          )}
          <button className="btn large block wa" disabled={!hasWhatsApp()}>Order on WhatsApp</button>
          {sent && (
            <div className="confirm" role="status" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}>
              <h3>Almost done!</h3>
              <p>Press <strong>send</strong> in WhatsApp to place your order. We’ll reply to confirm it.</p>
              <a className="btn block" href={sent} target="_blank" rel="noreferrer">Order on WhatsApp</a>
            </div>
          )}
        </form>
        <aside>
          <h2>Order summary</h2>
          <ul className="summary">
            {lines.map(({ id, qty, product }) => (
              <li key={id}>
                <SmartImage src={product.image} alt={product.name} />
                <div>
                  <h4>{product.name}</h4>
                  <p>{money(priceOf(product))}</p>
                  <Quantity value={qty} min={1} onChange={(n) => setQty(id, n)} />
                </div>
                <strong>{priceOf(product) == null ? '—' : money(priceOf(product) * qty)}</strong>
                {product.colours?.length ? (
                  <label>Colour
                    <select value={colourOf(options, product)} onChange={(e) => { setOption(id, 'colour', e.target.value); setPayError('') }}>
                      <option value="">Choose colour</option>
                      {product.colours.map((c) => <option key={c.name}>{c.name}</option>)}
                    </select>
                  </label>
                ) : (
                  <label>Preferred colour (optional)
                    <input maxLength={60} value={options[id]?.colour || ''} onChange={(e) => setOption(id, 'colour', e.target.value)} />
                  </label>
                )}
                <label>Customisation (optional)
                  <textarea rows={2} maxLength={300} value={options[id]?.custom || ''} onChange={(e) => setOption(id, 'custom', e.target.value)} />
                </label>
              </li>
            ))}
          </ul>
          <p className="sum-row"><span>Subtotal</span><span>{unpriced ? 'To be confirmed' : money(subtotal)}</span></p>
          <p className="sum-row"><span>Delivery</span><span>{unpriced ? '—' : delivery ? money(delivery) : 'Free'}</span></p>
          <p className="total"><span>Final total</span><strong>{unpriced ? 'To be confirmed' : money(subtotal + delivery)}</strong></p>
          {buy ? <p className="muted">Buying this bouquet only. Your cart is unchanged.</p> : null}
          <a className="text-btn" href={href('/cart')}>{buy ? 'View cart' : 'Back to cart'}</a>
        </aside>
      </div>
    </div>
  )
}
