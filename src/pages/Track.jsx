import { useCallback, useEffect, useState } from 'react'
import { Check, Clock, ExternalLink, Flower2, Gift, MessageCircle, PackageCheck, Truck, XCircle } from 'lucide-react'
import SectionHeading from '../components/SectionHeading.jsx'
import { rememberedTrack, rememberTrack, trackOrder } from '../data/tracking.js'
import { trackHelpMessage, whatsappLink } from '../utils/whatsapp.js'

const when = (d) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '')

function steps(o) {
  const at = ['new', 'confirmed', 'processing', 'shipped', 'delivered'].indexOf(o.order_status)
  const paid = ['paid', 'verified'].includes(o.payment_status)
  const courier = o.courier_name || o.tracking_number || o.tracking_url
  return [
    { icon: PackageCheck, title: 'Order received', done: true, time: o.created_at },
    { icon: Check, title: paid ? 'Payment verified' : o.payment_status === 'pending_verification' ? 'Checking your payment' : 'Waiting for payment', done: paid, time: o.times.payment },
    { icon: Flower2, title: 'Making your order', done: at >= 2, time: o.times.processing },
    { icon: Truck, title: courier ? 'Shipped' : 'Out for delivery', done: at >= 3, time: o.times.shipped },
    { icon: Gift, title: 'Delivered', done: at >= 4, time: o.times.delivered },
  ]
}

export default function Track({ order: fromLink }) {
  const [form, setForm] = useState(() => {
    const last = rememberedTrack()
    return { orderNo: fromLink || last.orderNo || '', phone: !fromLink || fromLink === last.orderNo ? last.phone || '' : '' }
  })
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const look = useCallback(async (orderNo, phone) => {
    setBusy(true); setError('')
    try {
      const found = await trackOrder(orderNo, phone)
      if (found) { setOrder(found); rememberTrack(found.order_no, phone) }
      else { setOrder(null); setError('No order found. Check the order number and use the mobile number you gave while ordering.') }
    } catch (x) { setError(x.message) }
    setBusy(false)
  }, [])
  useEffect(() => { if (form.orderNo && form.phone) look(form.orderNo, form.phone) }, [])

  const submit = (e) => {
    e.preventDefault()
    const orderNo = form.orderNo.trim().toUpperCase()
    const phone = form.phone.replace(/\D/g, '').slice(-10)
    if (!orderNo) return setError('Enter your order number, for example PB-261226-12345678.')
    if (!/^[6-9]\d{9}$/.test(phone)) return setError('Enter the 10-digit mobile number you gave while ordering.')
    look(orderNo, phone)
  }
  const change = (key) => (e) => { setForm({ ...form, [key]: e.target.value }); setError('') }

  const stopped = order && (order.order_status === 'cancelled' ? 'This order was cancelled.'
    : ['rejected', 'failed', 'cancelled'].includes(order.payment_status) ? 'We could not confirm the payment for this order. Please message us on WhatsApp.' : '')
  const list = order && !stopped ? steps(order) : []
  const current = list.findIndex((s) => !s.done)

  return (
    <div className="section page pay">
      <SectionHeading as="h1" title="Track your order" subtitle={order ? `Order ${order.order_no}` : 'Enter your order number and mobile number'} />
      {order && (
        <div className="pay-box track-box">
          <p className="track-items">{order.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</p>
          {stopped ? <p className="warning"><XCircle size={16} /> {stopped}</p> : (
            <ol className="track-steps">
              {list.map((s, i) => (
                <li key={s.title} className={s.done ? 'done' : i === current ? 'now' : ''} aria-current={i === current ? 'step' : undefined}>
                  <span className="track-dot">{i === current ? <Clock size={17} /> : <s.icon size={17} />}</span>
                  <div><b>{s.title}</b>{s.done ? s.time && <small>{when(s.time)}</small> : i === current && <small>{i === 1 ? 'In progress' : 'Next'}</small>}</div>
                </li>
              ))}
            </ol>
          )}
          {!stopped && list[3].done && (order.courier_name || order.tracking_number || order.tracking_url) && (
            <div className="track-courier">
              {order.courier_name && <p>Courier: <b>{order.courier_name}</b></p>}
              {order.tracking_number && <p>Tracking number: <b>{order.tracking_number}</b></p>}
              {order.tracking_url && <a className="btn block" href={order.tracking_url} target="_blank" rel="noreferrer"><ExternalLink size={16} /> Track parcel</a>}
            </div>
          )}
          <button type="button" className="btn block outline" disabled={busy} onClick={() => look(order.order_no, form.phone)}>{busy ? 'Checking…' : 'Refresh status'}</button>
          <a className="btn block wa" href={whatsappLink(trackHelpMessage(order.order_no))} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Ask on WhatsApp</a>
          {error && <p className="warning" role="alert">{error}</p>}
          <button type="button" className="text-btn" onClick={() => { setOrder(null); setError(''); setForm({ orderNo: '', phone: '' }) }}>Track another order</button>
        </div>
      )}
      {!order && (
        <form className="pay-box track-form" onSubmit={submit} noValidate>
          <label>Order number<input value={form.orderNo} onChange={change('orderNo')} placeholder="PB-261226-12345678" autoCapitalize="characters" autoComplete="off" maxLength={40} /></label>
          <label>Mobile number<input type="tel" value={form.phone} onChange={change('phone')} autoComplete="tel" maxLength={15} /></label>
          {error && <p className="warning" role="alert">{error}</p>}
          <button className="btn large block" disabled={busy}>{busy ? 'Checking…' : 'Track order'}</button>
        </form>
      )}
    </div>
  )
}
