import { useEffect, useRef, useState } from 'react'
import { Copy, MessageCircle, Smartphone, X } from 'lucide-react'
import QRCode from 'qrcode'
import Panel from './Panel.jsx'
import DeliveryLocation from './DeliveryLocation.jsx'
import { useDelivery } from '../data/delivery.js'
import { useStore } from '../context/StoreContext.jsx'
import { storeConfig } from '../data/storeConfig.js'
import { createQuickUpiOrder, newId } from '../data/payments.js'
import { rememberTrack, trackPath } from '../data/tracking.js'
import { href } from '../utils/router.js'
import { money, priceOf } from '../utils/format.js'
import { upiLink } from '../utils/upi.js'
import { upiPaidMessage, whatsappLink } from '../utils/whatsapp.js'

// Quick UPI payment from the product itself. Nothing is marked paid: the shop checks its bank.
export default function UpiPopup({ product, qty, options, settings, onClose }) {
  const { notify } = useStore()
  const [qr, setQr] = useState('')
  const [form, setForm] = useState({ name: '', phone: '', utr: '', address: '', pincode: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(null)
  const attempt = useRef({ key: '', id: '' })
  const price = priceOf(product)
  const subtotal = (price || 0) * qty
  const delivering = useDelivery({ address: form.address, pincode: form.pincode, phone: form.phone, items: [{ slug: product.id, qty }] })
  const free = storeConfig.freeShippingAbove && subtotal >= storeConfig.freeShippingAbove
  const delivery = delivering.enabled ? Number(delivering.charge ?? 0) : free ? 0 : Number(settings?.delivery_charge || 0)
  const total = subtotal + delivery
  const usable = Boolean(settings?.upi_enabled && settings.upi_id && price != null)
  const ready = usable && delivering.ready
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
      : delivering.enabled && !delivering.ready ? 'Please confirm your delivery location first.'
      : utr.length < 10 || utr.length > 35 ? 'Enter the UTR / Transaction ID from your UPI app. It is usually 12 digits.' : ''
    if (problem) return setError(problem)
    const items = [{ slug: product.id, qty, colour: options['Selected colour'], custom: options.Customisation }]
    const where = delivering.enabled ? { address: form.address.trim(), pincode: form.pincode.trim(), ...delivering.fields } : null
    const key = JSON.stringify([name, phone, utr, items, where])
    if (attempt.current.key !== key) attempt.current = { key, id: newId() }
    setBusy(true); setError('')
    try {
      const order = await createQuickUpiOrder(attempt.current.id, name, phone, utr, items, where)
      rememberTrack(order.order_no, phone)
      setSaved(order)
    }
    catch (x) { setError(x.message); delivering.refresh() }
    setBusy(false)
  }
  const message = (order) => whatsappLink(upiPaidMessage(product, qty, options, order?.total ?? total, order && { ...order, ...form },
    delivering.enabled ? { km: delivering.km, charge: delivery, address: form.address.trim(), pincode: form.pincode.trim() } : null))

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
        ) : !usable ? (
          <p>UPI payment is not set up yet. Please order on WhatsApp.</p>
        ) : (
          <>
            {delivering.enabled && !saved && (
              <div className="upi-form first">
                {field('name', 'Your name', { autoComplete: 'name', maxLength: 80 })}
                {field('phone', 'Mobile number', { type: 'tel', autoComplete: 'tel', maxLength: 15 })}
                {field('address', 'Delivery address', { autoComplete: 'street-address', maxLength: 500 })}
                {field('pincode', 'PIN code', { inputMode: 'numeric', autoComplete: 'postal-code', maxLength: 6 })}
                <DeliveryLocation delivery={delivering} address={form.address} pincode={form.pincode} />
              </div>
            )}
            {!ready && !saved ? <p className="muted">The amount and QR code appear after your delivery charge is calculated.</p> : <>
            {saved ? (
              <div className="confirm" role="status">
                <h3>Thank you! Payment submitted 🌸</h3>
                <p>Your order <b>{saved.order_no}</b> has been received.</p>
                <p>{delivering.enabled ? 'You will get your delivery details soon on WhatsApp.' : 'Send us your address on WhatsApp and you will get your delivery details soon.'}</p>
                <a className="btn large block wa" href={message(saved)} target="_blank" rel="noreferrer"><MessageCircle size={18} /> {delivering.enabled ? 'Send order on WhatsApp' : 'Send address on WhatsApp'}</a>
                <a className="btn large block outline track-link" href={href(trackPath(saved.order_no))}>Track your order</a>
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
                  {!delivering.enabled && field('name', 'Your name', { autoComplete: 'name', maxLength: 80 })}
                  {!delivering.enabled && field('phone', 'Mobile number', { type: 'tel', autoComplete: 'tel', maxLength: 15 })}
                  {field('utr', 'UTR / Transaction ID', { autoComplete: 'off', maxLength: 40 })}
                  {error && <p className="warning" role="alert">{error}</p>}
                  <button className="btn large block" disabled={busy}>{busy ? 'Saving…' : 'Submit payment details'}</button>
                </form>
                <a className="text-btn" href={message()} target="_blank" rel="noreferrer">Or just send it on WhatsApp</a>
                <p className="muted">Submit only after your UPI app shows the payment went through. Your order is confirmed after we check the payment.</p>
              </>
            )}
            </>}
          </>
        )}
      </div>
    </Panel>
  )
}
