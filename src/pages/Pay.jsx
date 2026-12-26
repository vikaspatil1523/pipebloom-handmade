import { useEffect, useState } from 'react'
import { Copy, MessageCircle, Smartphone } from 'lucide-react'
import QRCode from 'qrcode'
import SectionHeading from '../components/SectionHeading.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { readPending, savePending, submitUpiPayment, uploadProof, usePaymentSettings } from '../data/payments.js'
import { prepareImage, ACCEPT } from '../admin/images.js'
import { upiLink } from '../utils/upi.js'
import { rememberTrack, trackPath } from '../data/tracking.js'
import { money } from '../utils/format.js'
import { href } from '../utils/router.js'
import { upiOrderMessage, whatsappLink } from '../utils/whatsapp.js'

const exact = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n)

export default function Pay() {
  const settings = usePaymentSettings()
  const { notify, removeOrdered } = useStore()
  const [order, setOrder] = useState(readPending)
  const [qr, setQr] = useState('')
  const [utr, setUtr] = useState('')
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const link = order && settings?.upi_id
    ? upiLink({ upiId: settings.upi_id, name: settings.upi_name, amount: order.total, orderNo: order.order_no })
    : ''
  useEffect(() => {
    if (link) QRCode.toDataURL(link, { width: 480, margin: 2 }).then(setQr)
  }, [link])

  if (!order)
    return (
      <div className="section page empty">
        <h1>No payment waiting</h1>
        <a className="btn" href={href('/shop')}>Explore the shop</a>
      </div>
    )

  const copy = async (text, what) => {
    try { await navigator.clipboard.writeText(text); notify(`${what} copied.`) }
    catch { notify('Could not copy. Press and hold the text to copy it.') }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    const reference = utr.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
    if (!reference && !file) return setError('Enter the UTR / Transaction ID, or add a payment screenshot.')
    if (reference && (reference.length < 10 || reference.length > 35)) return setError('That transaction ID looks wrong. It is usually 12 digits.')
    setBusy(true); setError('')
    try {
      const path = file ? await uploadProof(order.token, await prepareImage(file)) : ''
      await submitUpiPayment(order.token, reference, path)
      const done = { ...order, submitted: true, utr: reference, hasScreenshot: Boolean(path) }
      rememberTrack(order.order_no, order.customer.phone)
      savePending(done); setOrder(done)
      removeOrdered(order.cart)
      window.scrollTo({ top: 0 })
    } catch (x) { setError(x.message) }
    setBusy(false)
  }

  if (order.submitted)
    return (
      <div className="section page pay">
        <SectionHeading as="h1" title="Thank you! Payment submitted 🌸" subtitle={`Order ${order.order_no}`} />
        <div className="pay-box">
          <p>You will get your delivery details soon on WhatsApp.</p>
          <a className="btn large block" href={whatsappLink(upiOrderMessage(order))} target="_blank" rel="noreferrer">
            <MessageCircle size={18} /> Send order on WhatsApp
          </a>
          <a className="btn large block outline" href={href(trackPath(order.order_no))}>Track your order</a>
          <p className="muted">Please tap the WhatsApp button and press send, so we see your order quickly.</p>
          <button className="text-btn" onClick={() => { savePending(null); window.location.hash = '/shop' }}>Done, back to the shop</button>
        </div>
      </div>
    )

  return (
    <div className="section page pay">
      <SectionHeading as="h1" title={`Pay ${exact(order.total)}`} subtitle={`Order ${order.order_no}`} />
      {!settings ? <p className="loading">Loading payment details…</p> : !settings.upi_enabled ? (
        <div className="pay-box">
          <p>UPI payment is switched off right now. Please order on WhatsApp.</p>
          <a className="btn" href={href('/checkout')} onClick={() => savePending(null)}>Back to your order</a>
        </div>
      ) : (
        <div className="pay-grid">
          <div className="pay-box">
            <h2>1. Pay</h2>
            <ul className="pay-sum">
              {order.items.map((i) => <li key={i.sku}><span>{i.name} × {i.qty}</span><span>{money(i.unit_price * i.qty)}</span></li>)}
              <li><span>Delivery</span><span>{Number(order.delivery_charge) ? money(order.delivery_charge) : 'Free'}</span></li>
              <li className="pay-total"><span>Total to pay</span><span>{exact(order.total)}</span></li>
            </ul>
            <a className="btn large block" href={link}><Smartphone size={18} /> Open UPI app</a>
            <p className="muted">Works on phones with Google Pay, PhonePe, Paytm or another UPI app. If it does not open or is declined, scan the QR code or use the UPI ID.</p>
            {qr && <figure className="pay-qr"><img src={qr} alt={`QR code to pay ${exact(order.total)}`} /><figcaption>Scan from another phone. The amount is filled in.</figcaption></figure>}
            <div className="pay-id">
              <span><small>UPI ID · {settings.upi_name}</small><b>{settings.upi_id}</b></span>
              <button type="button" className="btn small outline" onClick={() => copy(settings.upi_id, 'UPI ID')}><Copy size={14} /> Copy UPI ID</button>
            </div>
            {settings.qr_image && (
              <details><summary>Show the shop’s own QR code</summary>
                <figure className="pay-qr"><img src={settings.qr_image} alt="Shop UPI QR code" /><figcaption>Enter {exact(order.total)} yourself.</figcaption></figure>
              </details>
            )}
            {settings.instructions && <p className="pay-note">{settings.instructions}</p>}
          </div>
          <form className="pay-box" onSubmit={submit} noValidate>
            <h2>2. Tell us you paid</h2>
            <label>UTR / Transaction ID
              <input value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="Usually 12 digits" autoComplete="off" />
              <small className="muted">Find it in your UPI app under the payment’s details.</small>
            </label>
            <label>Payment screenshot (optional)
              <input type="file" accept={ACCEPT} onChange={(e) => setFile(e.target.files[0] || null)} />
            </label>
            {error && <p className="warning" role="alert">{error}</p>}
            <button className="btn large block" disabled={busy}>{busy ? 'Sending…' : 'I have paid, submit details'}</button>
            <p className="muted">Submit only after your UPI app shows the payment went through. Your order stays unconfirmed until we check it.</p>
            <a className="text-btn" href={href('/checkout')} onClick={() => savePending(null)}>I have not paid, go back</a>
          </form>
        </div>
      )}
    </div>
  )
}
