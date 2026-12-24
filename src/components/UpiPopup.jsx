import { useEffect, useRef, useState } from 'react'
import { Copy, MessageCircle, Smartphone, X } from 'lucide-react'
import QRCode from 'qrcode'
import Panel from './Panel.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { storeConfig } from '../data/storeConfig.js'
import { createQuickUpiOrder, newId } from '../data/payments.js'
import { money, priceOf } from '../utils/format.js'
import { upiLink } from '../utils/upi.js'
import { upiPaidMessage, whatsappLink } from '../utils/whatsapp.js'

// Quick UPI payment from the product itself. Nothing is marked paid: the shop checks its bank.
export default function UpiPopup({ product, qty, options, settings, onClose }) {
  const { notify } = useStore()
  const [qr, setQr] = useState('')
  const [form, setForm] = useState({ name: '', phone: '', utr: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(null)
  const attempt = useRef({ key: '', id: '' })
  const price = priceOf(product)
  const subtotal = (price || 0) * qty
  const free = storeConfig.freeShippingAbove && subtotal >= storeConfig.freeShippingAbove
  const delivery = free ? 0 : Number(settings?.delivery_charge || 0)
  const total = subtotal + delivery
  const ready = Boolean(settings?.upi_enabled && settings.upi_id && price != null)
  const link = ready ? upiLink({ upiId: settings.upi_id, name: settings.upi_name, amount: total, note: product.name }) : ''
  useEffect(() => {
    if (link) QRCode.toDataURL(link, { width: 480, margin: 2 }).then(setQr)
  }, [link])
  const copy = async () => {
    try { await navigator.clipboard.writeText(settings.upi_id); notify('UPI ID copied.') }
    catch { notify('Press and hold the UPI ID to copy it.') }
  }
  const field = (key, label, props) => (
    <label>{label}<input value={form[key]} onChange={(e) => { setForm({ ...form, [key]: e.target.value }); setError('') }} {...props} /></label>
  )
  const record = async (e) => {
    e.preventDefault()
    if (busy) return
    const name = form.name.trim()
    const phone = form.phone.replace(/[\s-]/g, '')
    const utr = form.utr.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
    const problem = name.length < 2 ? 'Please enter your name.'
      : !/^(\+?91|0)?[6-9]\d{9}$/.test(phone) ? 'Enter a 10-digit mobile number.'
      : utr.length < 10 || utr.length > 35 ? 'Enter the UTR / Transaction ID from your UPI app. It is usually 12 digits.' : ''
    if (problem) return setError(problem)
    const items = [{ slug: product.id, qty, colour: options['Selected colour'], custom: options.Customisation }]
    const key = JSON.stringify([name, phone, utr, items])
    if (attempt.current.key !== key) attempt.current = { key, id: newId() }
    setBusy(true); setError('')
    try { setSaved(await createQuickUpiOrder(attempt.current.id, name, phone, utr, items)) }
    catch (x) { setError(x.message) }
    setBusy(false)
  }
  const message = (order) => whatsappLink(upiPaidMessage(product, qty, options, order?.total ?? total, order && { ...order, ...form }))

  return (
    <Panel open onClose={onClose} label="Pay online via UPI">
      <div className="panel-head">
        <h2>Pay via UPI</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
      </div>
      <div className="upi-pop">
        <p><b>{product.name}</b> × {qty}{options['Selected colour'] && ` · ${options['Selected colour']}`}</p>
        {!settings ? <p className="loading">Loading…</p> : price == null ? (
          <p>The price of this bouquet is not listed yet. Please ask us on WhatsApp.</p>
        ) : !ready ? (
          <p>UPI payment is not set up yet. Please order on WhatsApp.</p>
        ) : (
          <>
            {saved ? (
              <div className="confirm" role="status">
                <h3>Details received</h3>
                <p>Order <b>{saved.order_no}</b> · Payment status: <b>Pending Verification</b></p>
                <p>Your payment is not confirmed yet. Send us your delivery address on WhatsApp.</p>
                <a className="btn large block wa" href={message(saved)} target="_blank" rel="noreferrer"><MessageCircle size={18} /> Send address on WhatsApp</a>
              </div>
            ) : (
              <>
                <p className="upi-total">{money(total)} <small>{delivery ? `includes ${money(delivery)} delivery` : 'free delivery'}</small></p>
                <a className="btn large block" href={link}><Smartphone size={18} /> Open UPI app</a>
                {qr && <figure className="pay-qr"><img src={qr} alt={`QR code to pay ${money(total)}`} /><figcaption>Or scan this QR code. The amount is filled in.</figcaption></figure>}
                <div className="pay-id">
                  <span><small>UPI ID · {settings.upi_name}</small><b>{settings.upi_id}</b></span>
                  <button type="button" className="btn small outline" onClick={copy}><Copy size={14} /> Copy</button>
                </div>
<form className="upi-form" onSubmit={record} noValidate>
                  <h3>After paying, record your order</h3>
                  {field('name', 'Your name', { autoComplete: 'name', maxLength: 80 })}
                  {field('phone', 'Mobile number', { type: 'tel', autoComplete: 'tel', maxLength: 15 })}
                  {field('utr', 'UTR / Transaction ID', { autoComplete: 'off', maxLength: 40 })}
                  {error && <p className="warning" role="alert">{error}</p>}
                  <button className="btn large block" disabled={busy}>{busy ? 'Saving…' : 'Submit payment details'}</button>
                </form>
                <a className="text-btn" href={message()} target="_blank" rel="noreferrer">Or just send it on WhatsApp</a>
                <p className="muted">Submit only after your UPI app shows the payment went through. Your order is confirmed after we check the payment.</p>
              </>
            )}
          </>
        )}
      </div>
    </Panel>
  )
}
