import { useCallback, useEffect, useState } from 'react'
import { db } from '../supabase.js'
import { Confirm, Modal } from '../ui.jsx'
import { categoryOf } from '../../data/print.js'
import { money } from '../../utils/format.js'
import { NEEDS_05 } from './Colours.jsx'

const STATUS = { new: 'New', contacted: 'Contacted', quoted: 'Quoted', confirmed: 'Confirmed', in_production: 'In production', completed: 'Completed', cancelled: 'Cancelled' }
const PAID = { unpaid: 'Not paid', part_paid: 'Part paid', paid: 'Paid' }
const KIND = { order: 'Order', quote: 'Quote request', bulk: 'Bulk enquiry' }
const when = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })

export default function PrintOrders({ say, fail }) {
  const [orders, setOrders] = useState(null)
  const [missing, setMissing] = useState(false)
  const [openId, setOpenId] = useState(null)
  const load = useCallback(async () => {
    const { data, error } = await db.from('print_orders').select('*').order('created_at', { ascending: false }).limit(500)
    if (error) return setMissing(true)
    setOrders(data)
  }, [])
  useEffect(() => { load() }, [load])
  if (missing) return <p className="a-msg error">{NEEDS_05}</p>
  if (!orders) return <p>Loading…</p>
  const open = orders.find((o) => o.id === openId)
  return (
    <>
      <div className="a-head"><h1>Print Orders</h1><button className="btn outline" onClick={load}>Refresh</button></div>
      <p className="muted">Saved when a customer fills in a print form. They may not have pressed send in WhatsApp. Record payment here only after you receive it.</p>
      <ul className="a-list">
        {orders.map((o) => (
          <li key={o.id} data-name={o.ref}>
            <div className="a-info">
              <b>{o.ref} · {o.product_name || categoryOf(o.category)?.name}</b>
              <small>{KIND[o.kind]} · {o.customer_name} · {o.phone} · {when(o.created_at)}</small>
            </div>
            <span className="a-chip">{STATUS[o.status]}</span>
            <span className={`a-chip ${o.payment_status === 'paid' ? 'on' : ''}`}>{PAID[o.payment_status]}</span>
            <button className="btn small outline" onClick={() => setOpenId(o.id)}>View</button>
          </li>
        ))}
      </ul>
      {!orders.length && <p>No print orders yet.</p>}
      {open && <Detail key={open.id} order={open} onClose={() => setOpenId(null)} reload={load} say={say} fail={fail} />}
    </>
  )
}

function Detail({ order: o, onClose, reload, say, fail }) {
  const [art, setArt] = useState('')
  const [note, setNote] = useState(o.admin_note)
  const [ask, setAsk] = useState(false)
  useEffect(() => {
    if (o.artwork_path) db.storage.from('print-artwork').createSignedUrl(o.artwork_path, 600).then(({ data }) => setArt(data?.signedUrl || ''))
  }, [o.artwork_path])
  const change = async (values, done) => {
    const { data, error } = await db.from('print_orders').update(values).eq('id', o.id).select('id')
    if (error || !data.length) fail(error?.message || 'Nothing was changed.')
    else say(done)
    await reload()
  }
  const remove = async () => {
    const { data: files } = await db.storage.from('print-artwork').list(o.access_token)
    if (files?.length) await db.storage.from('print-artwork').remove(files.map((f) => `${o.access_token}/${f.name}`))
    const { data, error } = await db.from('print_orders').delete().eq('id', o.id).select('id')
    if (error || !data.length) return fail(error?.message || 'Nothing was deleted.')
    say('Deleted.'); onClose(); await reload()
  }
  return (
    <Modal title={o.ref} onClose={onClose}>
      <dl className="a-facts">
        <dt>Type</dt><dd>{KIND[o.kind]}</dd>
        <dt>Product</dt><dd>{o.product_name} ({categoryOf(o.category)?.name})</dd>
        <dt>Customer</dt><dd>{o.customer_name}{o.business_name && `, ${o.business_name}`}<br /><a href={`tel:${o.phone}`}>{o.phone}</a>{o.email && <><br />{o.email}</>}</dd>
        {o.details.map(([k, v]) => [<dt key={k}>{k}</dt>, <dd key={`${k}-v`}>{v}</dd>])}
        {o.price_shown != null && <><dt>Price shown</dt><dd>{money(Number(o.price_shown))}</dd></>}
        {o.artwork_link && <><dt>Design link</dt><dd><a href={o.artwork_link} target="_blank" rel="noreferrer noopener">{o.artwork_link}</a></dd></>}
        <dt>Design file</dt><dd>{!o.artwork_path ? 'None uploaded' : art ? <a href={art} target="_blank" rel="noreferrer">Open file</a> : 'Loading…'}</dd>
      </dl>
      <p className="muted">Files and links come from customers. Open only what you expect.</p>
      <div className="a-form">
        <label>Order status<select value={o.status} onChange={(e) => change({ status: e.target.value }, 'Order status updated.')}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Payment status<select value={o.payment_status} onChange={(e) => change({ payment_status: e.target.value }, 'Payment status updated.')}>{Object.entries(PAID).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Private note<textarea rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <div className="a-row">
          <button className="btn small outline" onClick={() => change({ admin_note: note }, 'Note saved.')}>Save note</button>
          <a className="btn small outline" href={`https://wa.me/91${o.phone}?text=${encodeURIComponent(`Hello ${o.customer_name}, this is about your print request ${o.ref}.`)}`} target="_blank" rel="noreferrer">WhatsApp customer</a>
          <button className="btn small danger" onClick={() => setAsk(true)}>Delete</button>
        </div>
      </div>
      {ask && <Confirm title="Delete request?" text="The request and its design file are removed permanently." action="Delete permanently" onClose={() => setAsk(false)} onConfirm={remove} />}
    </Modal>
  )
}
