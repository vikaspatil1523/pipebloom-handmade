import { useCallback, useEffect, useState } from 'react'
import { db } from '../supabase.js'
import { Confirm, Modal } from '../ui.jsx'
import { gateway } from '../../data/payments.js'
import { trackUrl } from '../../data/tracking.js'
import { fullName } from '../../data/storeConfig.js'
import { money } from '../../utils/format.js'
import { SETUP_NEEDED } from './PaymentSettings.jsx'

const PAY = { paid: 'Paid', pending: 'Pending', failed: 'Failed', cancelled: 'Cancelled', pending_verification: 'Pending Verification', verified: 'Verified', rejected: 'Rejected' }
const isPaid = (o) => o.payment_status === 'paid' || o.payment_status === 'verified'
const isTest = (o) => o.payment_method === 'gateway' && o.gateway_env !== 'production'
const STATUS = { new: 'New Order', confirmed: 'Confirmed', processing: 'Processing', shipped: 'Shipped / Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' }
const when = (d) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '—')
const method = (o) => (o.payment_method === 'upi' ? 'Direct UPI' : `Cashfree${o.payment_mode ? ` · ${o.payment_mode.replace(/_/g, ' ')}` : ''}`)
const reference = (o) => o.txn_ref || o.utr

// Ready-made WhatsApp text for the customer; you still press Send.
function customerMessage(o) {
  const line = o.order_status === 'cancelled' ? 'Your order has been cancelled.'
    : o.payment_status === 'rejected' ? 'We could not find your payment. Please send us the payment screenshot.'
    : o.order_status === 'delivered' ? 'Your order has been delivered. Thank you! 🌸'
    : o.order_status === 'shipped' ? (o.courier_name || o.tracking_number || o.tracking_url ? 'Your order has been shipped. 🚚' : 'Your order is out for delivery. 🚚')
    : o.order_status === 'processing' ? 'We are making your order now. 🌸'
    : isPaid(o) ? 'We have received your payment and your order is confirmed. 🌸' : 'We have received your order.'
  const parcel = o.order_status === 'shipped' ? [o.courier_name && `Courier: ${o.courier_name}`, o.tracking_number && `Tracking number: ${o.tracking_number}`, o.tracking_url].filter(Boolean) : []
  return [`Hello ${o.customer_name},`, line, `Order number: ${o.order_no}`, ...parcel, ...(o.courier_name == null ? [] : ['', `Track your order: ${trackUrl(o.order_no)}`, 'Open it with this mobile number.']), '', fullName].join('\n')
}

export default function Payments({ say, fail }) {
  const [orders, setOrders] = useState(null)
  const [missing, setMissing] = useState(false)
  const [filter, setFilter] = useState('')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(null)

  const load = useCallback(async () => {
    const { data, error } = await db.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(500)
    if (error) { setMissing(true); return }
    setOrders(data)
  }, [])
  useEffect(() => { load() }, [load])

  if (missing) return <p className="a-msg error">{SETUP_NEEDED}</p>
  if (!orders) return <p>Loading…</p>

  const list = orders.filter((o) => (!filter || o.payment_status === filter) &&
    `${o.order_no} ${o.customer_name} ${o.phone} ${o.email || ''} ${reference(o) || ''}`.toLowerCase().includes(q.trim().toLowerCase()))
  const open = orders.find((o) => o.id === openId)

  return (
    <>
      <div className="a-head"><h1>Payment Verification</h1><button className="btn outline" onClick={load}>Refresh</button></div>
      <p className="muted">Cashfree orders are marked Paid only after our server confirms them with Cashfree. For Direct UPI orders, check your bank before marking Verified.</p>
      <div className="a-filters">
        <input type="search" placeholder="Order ID, name, phone, email or transaction" aria-label="Search orders" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Payment status filter">
          <option value="">All orders</option>
          {Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <ul className="a-list">
        {list.map((o) => (
          <li key={o.id} data-name={o.order_no}>
            <div className="a-info">
              <b>{o.order_no} · {money(Number(o.total))}{isTest(o) ? ' · TEST' : ''}</b>
              <small>{o.customer_name} · {o.phone} · {when(o.created_at)}</small>
              <small>{o.order_items.map((i) => `${i.name} × ${i.qty}${i.options['Preferred colour'] ? ` (${i.options['Preferred colour']})` : ''}`).join(', ')}</small>
              <small>{method(o)} · {reference(o) ? `Ref ${reference(o)}` : o.screenshot_path ? 'Screenshot only' : 'No transaction yet'}</small>
            </div>
            <span className={`a-chip ${isPaid(o) ? 'on' : ''}`}>{PAY[o.payment_status]}</span>
            <span className="a-chip">{STATUS[o.order_status]}</span>
            <button className="btn small outline" onClick={() => setOpenId(o.id)}>View</button>
          </li>
        ))}
      </ul>
      {!list.length && <p>No orders here.</p>}
      {open && <Order key={open.id} order={open} onClose={() => setOpenId(null)} reload={load} say={say} fail={fail} />}
    </>
  )
}

function Order({ order: o, onClose, reload, say, fail }) {
  const [shot, setShot] = useState('')
  const [note, setNote] = useState(o.admin_note)
  const [parcel, setParcel] = useState({ courier_name: o.courier_name || '', tracking_number: o.tracking_number || '', tracking_url: o.tracking_url || '' })
  const [ask, setAsk] = useState(null) // 'verified' | 'rejected' | 'delete'
  const [problem, setProblem] = useState('')

  useEffect(() => {
    if (o.screenshot_path) db.storage.from('payment-proofs').createSignedUrl(o.screenshot_path, 600).then(({ data }) => setShot(data?.signedUrl || ''))
  }, [o.screenshot_path])

  const change = async (values, done) => {
    const { data, error } = await db.from('orders').update(values).eq('id', o.id).select('id')
    if (error || !data.length) {
      const text = /orders_utr_once/.test(error?.message || '') ? 'This transaction ID is already on another order.' : error?.message || 'Nothing was changed.'
      setProblem(text); fail(text)
    } else { setProblem(''); say(done) }
    await reload()
  }
  const recheck = async () => {
    try { await gateway('status', { token: o.access_token }); setProblem(''); say('Checked with Cashfree.') }
    catch (x) { setProblem(x.message); fail(x.message) }
    await reload()
  }
  const remove = async () => {
    const { data: files } = await db.storage.from('payment-proofs').list(o.access_token)
    if (files?.length) await db.storage.from('payment-proofs').remove(files.map((f) => `${o.access_token}/${f.name}`))
    const { data, error } = await db.from('orders').delete().eq('id', o.id).select('id')
    if (error || !data.length) return fail(error?.message || 'Nothing was deleted.')
    say('Order deleted.'); onClose(); await reload()
  }
  const saveParcel = () => {
    const values = Object.fromEntries(Object.entries(parcel).map(([k, v]) => [k, v.trim()]))
    if (values.tracking_url && !/^https:\/\//.test(values.tracking_url)) { setProblem('The tracking link must start with https://'); return fail('The tracking link must start with https://') }
    change(values, 'Tracking details saved.')
  }
  const unpaidMoving = !isPaid(o) && ['processing', 'shipped', 'delivered'].includes(o.order_status)

  return (
    <Modal title={o.order_no} onClose={onClose}>
      <dl className="a-facts">
        <dt>Customer</dt><dd>{o.customer_name}<br /><a href={`tel:${o.phone}`}>{o.phone}</a>{o.email && <><br /><a href={`mailto:${o.email}`}>{o.email}</a></>}</dd>
        <dt>Deliver to</dt><dd>{[o.address, o.pincode].filter(Boolean).join(', ')}</dd>
        {o.note && <><dt>Note</dt><dd>{o.note}</dd></>}
        <dt>Items</dt>
        <dd>{o.order_items.map((i) => (
          <div key={i.id}>{i.name} ({i.sku}) × {i.qty} at {money(Number(i.unit_price))}
            {Object.entries(i.options).map(([k, v]) => <small key={k}> {k}: {String(v)}</small>)}</div>
        ))}<div>Delivery {money(Number(o.delivery_charge))}</div></dd>
        {o.delivery_method && (
          <><dt>Delivery</dt><dd>
            {o.delivery_method === 'override' ? 'Charge approved by admin' : `${o.delivery_km} km by road`}
            {o.delivery_lat != null && <><br /><a href={`https://www.google.com/maps?q=${o.delivery_lat},${o.delivery_lng}`} target="_blank" rel="noreferrer">Check the pin on a map</a></>}
          </dd></>
        )}
        <dt>Amount</dt><dd><b>{money(Number(o.total))}</b></dd>
        <dt>Method</dt><dd>{method(o)}{isTest(o) ? ' (TEST, no real money)' : ''}</dd>
        <dt>Transaction reference</dt><dd>{reference(o) || 'None yet'}</dd>
        {o.gateway_status && <><dt>Cashfree says</dt><dd>{o.gateway_status}</dd></>}
        <dt>Ordered</dt><dd>{when(o.created_at)}</dd>
        {o.payment_method === 'upi' && <><dt>Details sent</dt><dd>{when(o.submitted_at)}</dd></>}
        {o.paid_at && <><dt>Paid</dt><dd>{when(o.paid_at)}</dd></>}
        {o.verified_at && <><dt>Verified</dt><dd>{when(o.verified_at)}</dd></>}
        <dt>Payment</dt><dd><b>{PAY[o.payment_status]}</b></dd>
      </dl>
      {o.screenshot_path && (shot ? <a href={shot} target="_blank" rel="noreferrer"><img className="a-proof" src={shot} alt="Payment screenshot" /></a> : <p>Loading screenshot…</p>)}
      <div className="a-form">
        {problem && <p className="a-msg error" role="alert">{problem}</p>}
        {o.payment_method === 'upi' && (
          <div className="a-row">
            <button className="btn small" disabled={o.payment_status === 'verified'} onClick={() => setAsk('verified')}>Mark as Verified</button>
            <button className="btn small outline" disabled={o.payment_status === 'rejected'} onClick={() => setAsk('rejected')}>Mark as Rejected</button>
          </div>
        )}
        {o.payment_method === 'gateway' && !isPaid(o) && <button className="btn small" onClick={recheck}>Check with Cashfree</button>}
        <label>Order status
          <select value={o.order_status} onChange={(e) => change({ order_status: e.target.value }, 'Order status updated.')}>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {unpaidMoving && <p className="a-msg error">Payment is not verified for this order.</p>}
        {o.courier_name == null ? <p className="a-msg error">To use order tracking, run supabase/12_order_tracking.sql in the Supabase SQL Editor, then reload this page.</p> : (
          <>
            <p className="muted">Courier details (leave empty if you deliver it yourself). The customer sees these after the status is Shipped.</p>
            <label>Courier name<input maxLength={60} value={parcel.courier_name} onChange={(e) => setParcel({ ...parcel, courier_name: e.target.value })} placeholder="DTDC" /></label>
            <label>Tracking number<input maxLength={60} value={parcel.tracking_number} onChange={(e) => setParcel({ ...parcel, tracking_number: e.target.value })} /></label>
            <label>Tracking link (optional)<input type="url" maxLength={500} value={parcel.tracking_url} onChange={(e) => setParcel({ ...parcel, tracking_url: e.target.value })} placeholder="https://" /></label>
            <div className="a-row"><button className="btn small outline" onClick={saveParcel}>Save tracking details</button></div>
          </>
        )}
        <label>Private note<textarea rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <div className="a-row">
          <button className="btn small outline" onClick={() => change({ admin_note: note }, 'Note saved.')}>Save note</button>
          <a className="btn small outline" href={`https://wa.me/91${o.phone}?text=${encodeURIComponent(customerMessage(o))}`} target="_blank" rel="noreferrer">WhatsApp customer</a>
          <button className="btn small danger" onClick={() => setAsk('delete')}>Delete order</button>
        </div>
      </div>
      {ask === 'verified' && <Confirm title="Verify payment?" text={`Have you seen ${money(Number(o.total))} in your bank or UPI app for this order?`} action="Yes, money received" onClose={() => setAsk(null)} onConfirm={() => change({ payment_status: 'verified' }, 'Payment verified.')} />}
      {ask === 'rejected' && <Confirm title="Reject payment?" text="Use this when the money has not arrived or the details are wrong." action="Reject" onClose={() => setAsk(null)} onConfirm={() => change({ payment_status: 'rejected' }, 'Payment rejected.')} />}
      {ask === 'delete' && <Confirm title="Delete order?" text="The order and its screenshot are removed permanently. Keep records of real sales." action="Delete permanently" onClose={() => setAsk(null)} onConfirm={remove} />}
    </Modal>
  )
}
