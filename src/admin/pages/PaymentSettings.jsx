import { useCallback, useEffect, useState } from 'react'
import { db } from '../supabase.js'
import { uploadImage } from '../api.js'
import { gateway } from '../../data/payments.js'
import { POLICIES } from '../../data/policies.js'
import { ImageField, preparing, STILL_PREPARING } from '../ui.jsx'

export const SETUP_NEEDED = 'Payments are not set up in the database yet. Run supabase/03_payments.sql in the Supabase SQL Editor.'

export default function PaymentSettings({ say, fail, reload }) {
  const [form, setForm] = useState(null)
  const [qr, setQr] = useState(null)
  const [missing, setMissing] = useState('')
  const [busy, setBusy] = useState(false)
  const [server, setServer] = useState(null)
  useEffect(() => { gateway('config').then(setServer).catch(() => setServer({ missing: true })) }, [])

  const load = useCallback(async () => {
    const { data, error } = await db.from('payment_settings').select('*').eq('id', 1).maybeSingle()
    if (error || !data) return setMissing(SETUP_NEEDED)
    if (data.gateway_enabled === undefined) return setMissing('Run supabase/04_cashfree.sql in the Supabase SQL Editor, then reload this page.')
    setForm(data); setQr(data.qr_image ? { url: data.qr_image } : null)
  }, [])
  useEffect(() => { load() }, [load])

  if (missing) return <p className="a-msg error">{missing}</p>
  if (!form) return <p>Loading…</p>

  const input = (key, label, props = {}) => (
    <label>{label}<input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} /></label>
  )
  const save = async (e) => {
    e.preventDefault()
    if (preparing) return fail(STILL_PREPARING)
    const upiId = form.upi_id.trim()
    const name = form.upi_name.trim()
    if (upiId && !/^[A-Za-z0-9._-]{2,}@[A-Za-z][A-Za-z0-9.-]+$/.test(upiId)) return fail('A UPI ID looks like name@bank.')
    if (form.upi_enabled && (!upiId || !name)) return fail('Add the UPI ID and display name before switching UPI on.')
    setBusy(true)
    try {
      const qrUrl = qr ? (qr.blob ? await uploadImage(qr.blob, 'branding', 'upi-qr') : qr.url) : null
      const { data, error } = await db.from('payment_settings').update({
        upi_enabled: form.upi_enabled, upi_id: upiId, upi_name: name, qr_image: qrUrl, instructions: form.instructions.trim(),
        delivery_charge: Math.max(0, Number(form.delivery_charge) || 0), gateway_enabled: form.gateway_enabled, pages: form.pages, updated_at: new Date().toISOString(),
      }).eq('id', 1).select()
      if (error || !data.length) throw new Error(error?.message || 'Nothing was saved. Please sign in again.')
      setForm(data[0]); setQr(qrUrl ? { url: qrUrl } : null)
      say('Payment settings saved.')
      reload()
    } catch (x) { fail(x.message) }
    setBusy(false)
  }

  return (
    <>
      <div className="a-head"><h1>Payment Settings</h1></div>
      <form className="a-form" onSubmit={save} noValidate>
        <section className="a-box">
          <label className="a-check"><input type="checkbox" checked={form.upi_enabled} onChange={(e) => setForm({ ...form, upi_enabled: e.target.checked })} /> Accept UPI payments on the website</label>
          <p className="muted">Check the UPI ID letter by letter: customers’ money goes to exactly this ID.</p>
          <div className="a-form">
            {input('upi_id', 'Business UPI ID', { placeholder: 'name@bank', autoCapitalize: 'none', spellCheck: false })}
            {input('upi_name', 'UPI display name', { maxLength: 60 })}
            {input('delivery_charge', 'Delivery charge (₹)', { type: 'number', min: 0, step: 'any' })}
            <p className="muted">Added to UPI orders below the free shipping amount set in Store Settings.</p>
            <label>Payment instructions<textarea rows={3} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /></label>
            <ImageField label="UPI QR code" hint="Optional. Your own QR image. The website also makes a QR with the exact amount." value={qr} onChange={setQr} onError={fail} />
          </div>
        </section>
        <section className="a-box">
          <h2>Cashfree online payment</h2>
          <p>{!server ? 'Checking the payment server…'
            : server.missing ? 'Payment server not found. Create the Supabase Edge Function named “cashfree”.'
            : !server.configured ? 'Payment server is running, but the Cashfree keys are not added yet.'
            : server.mode === 'production' ? 'Ready. LIVE mode: customers pay real money.'
            : 'Ready. TEST mode: no real money. Switch off after testing, until you go live.'}</p>
          <label className="a-check"><input type="checkbox" checked={form.gateway_enabled} onChange={(e) => setForm({ ...form, gateway_enabled: e.target.checked })} /> Show “Pay Online” (Cashfree) at checkout</label>
          <p className="muted">Keys are entered only in Supabase > Edge Functions > Secrets. Never paste them here. Delivery charge above applies to Cashfree orders too.</p>
        </section>
        <section className="a-box">
          <h2>Policy pages</h2>
          <p className="muted">Cashfree checks for these before approving live payments. A page appears in the website footer only after you write it.</p>
          <div className="a-form">
            {Object.entries(POLICIES).map(([id, title]) => (
              <label key={id}>{title}<textarea rows={4} value={form.pages?.[id] || ''} onChange={(e) => setForm({ ...form, pages: { ...form.pages, [id]: e.target.value } })} /></label>
            ))}
          </div>
        </section>
        <div className="a-row end"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save payment settings'}</button></div>
      </form>
    </>
  )
}
