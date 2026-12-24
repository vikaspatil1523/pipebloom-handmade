import { useCallback, useEffect, useState } from 'react'
import { LocateFixed, Plus, Trash2 } from 'lucide-react'
import PinMap from '../../components/PinMap.jsx'
import { mapServer, mapServerStatus } from '../../data/delivery.js'
import { db } from '../supabase.js'
import { money } from '../../utils/format.js'

const NEEDS_08 = 'Run supabase/08_distance_delivery.sql in the Supabase SQL Editor, then reload this page.'
const toRows = (slabs) => slabs.map((s, i) => ({ key: i, min: String(s.min), max: String(s.max), charge: String(s.charge) }))

export default function DeliverySettings({ say, fail }) {
  const [form, setForm] = useState(null)
  const [missing, setMissing] = useState(false)
  const [server, setServer] = useState(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    db.from('delivery_settings').select('*').eq('id', 1).maybeSingle().then(({ data, error }) => {
      if (error || !data) return setMissing(true)
      setForm({ ...data, slabs: toRows(data.slabs), store_lat: data.store_lat ?? '', store_lng: data.store_lng ?? '', blocked_pins: data.blocked_pins.join(', ') })
    })
    mapServerStatus().then(setServer).catch(() => setServer({ configured: false }))
  }, [])
  if (missing) return <p className="a-msg error">{NEEDS_08}</p>
  if (!form) return <p>Loading…</p>

  const set = (key, value) => { setForm((f) => ({ ...f, [key]: value })); setProblem('') }
  const slab = (key, field, value) => set('slabs', form.slabs.map((r) => (r.key === key ? { ...r, [field]: value } : r)))
  const hasPin = form.store_lat !== '' && form.store_lng !== '' && !Number.isNaN(Number(form.store_lat)) && !Number.isNaN(Number(form.store_lng))
  const pin = hasPin ? { lat: Number(form.store_lat), lng: Number(form.store_lng) } : null
  const setPin = (p) => { setForm((f) => ({ ...f, store_lat: p.lat.toFixed(6), store_lng: p.lng.toFixed(6) })); setProblem('') }
  const find = async () => {
    try {
      const { places } = await mapServer('search', { text: form.store_address })
      if (places.length) setPin(places[0]); else fail('Address not found. Tap the map instead.')
    } catch (x) { fail(x.message) }
  }

  const save = async (e) => {
    e.preventDefault()
    const stop = (text) => { setProblem(text); fail(text) }
    const slabs = form.slabs.map((r) => ({ min: Number(r.min), max: Number(r.max), charge: Number(r.charge), blank: [r.min, r.max, r.charge].some((v) => v === '') }))
      .sort((a, b) => a.min - b.min)
    if (slabs.some((s) => s.blank || !(s.min >= 0) || !(s.max > s.min) || !(s.charge >= 0))) return stop('Each slab needs a minimum, a larger maximum and a charge.')
    if (slabs.some((s, i) => i && s.min < slabs[i - 1].max)) return stop('Two slabs overlap. Start each one where the previous one ends.')
    if (!(Number(form.max_km) > 0)) return stop('Enter the maximum delivery distance.')
    if (form.enabled) {
      if (!pin || Math.abs(pin.lat) > 90 || Math.abs(pin.lng) > 180) return stop('Set the store location before switching this on.')
      if (!server?.configured) return stop('The distance server is not set up yet, so this cannot be switched on.')
      if (!slabs.length) return stop('Add at least one slab.')
      let covered = 0
      for (const s of slabs) if (s.min <= covered) covered = Math.max(covered, s.max)
      if (covered < Number(form.max_km)) return stop(`Slabs must cover 0 to ${form.max_km} km without gaps.`)
    }
    const pins = form.blocked_pins.split(/[\s,]+/).filter(Boolean)
    if (pins.some((p) => !/^\d{3,6}$/.test(p))) return stop('Blocked PIN codes: use 6 digits, or the first 3 to 5 digits for an area.')
    setBusy(true); setProblem('')
    const { data, error } = await db.from('delivery_settings').update({
      enabled: form.enabled, store_address: form.store_address.trim(), store_lat: pin?.lat ?? null, store_lng: pin?.lng ?? null,
      slabs: slabs.map(({ min, max, charge }) => ({ min, max, charge })), max_km: Number(form.max_km),
      free_above: Math.max(0, Math.floor(Number(form.free_above)) || 0), blocked_pins: pins,
    }).eq('id', 1).select('id')
    if (error || !data.length) stop(error?.message || 'Nothing was saved. Please sign in again.')
    else say('Delivery settings saved.')
    setBusy(false)
  }

  return (
    <>
      <div className="a-head"><h1>Delivery Settings</h1></div>
      {server && !server.configured && <p className="a-msg error">The distance server (Edge Function “delivery” with ORS_API_KEY) is not set up yet.</p>}
      <form className="a-form" onSubmit={save} noValidate>
        <section className="a-box">
          <h2>Distance delivery</h2>
          <label className="a-check"><input type="checkbox" checked={form.enabled} onChange={(e) => set('enabled', e.target.checked)} /> Charge delivery by road distance</label>
          <p className="muted">When off, the single delivery charge in Payment Settings is used.</p>
        </section>
        <section className="a-box">
          <h2>Store / pickup location</h2>
          <label>Pickup address<textarea rows={2} value={form.store_address} onChange={(e) => set('store_address', e.target.value)} /></label>
          <div className="a-row">
            <button type="button" className="btn small outline" onClick={find}>Find on map</button>
            <button type="button" className="btn small outline" onClick={() => navigator.geolocation?.getCurrentPosition((p) => setPin({ lat: p.coords.latitude, lng: p.coords.longitude }), () => fail('Location was not shared.'))}><LocateFixed size={14} /> Use my location</button>
          </div>
          <PinMap pin={pin} onPin={setPin} />
          <label>Latitude<input inputMode="decimal" value={form.store_lat} onChange={(e) => set('store_lat', e.target.value)} /></label>
          <label>Longitude<input inputMode="decimal" value={form.store_lng} onChange={(e) => set('store_lng', e.target.value)} /></label>
          <p className="muted">Customers never see this location.</p>
        </section>
        <section className="a-box">
          <h2>Distance slabs</h2>
          {form.slabs.map((r, i) => (
            <div className="slab-row" key={r.key}>
              {[['min', 'Above km'], ['max', 'Up to km'], ['charge', 'Charge ₹']].map(([f, label]) => (
                <label key={f}>{label}<input type="number" min="0" step="any" aria-label={`Slab ${i + 1} ${label}`} value={r[f]} onChange={(e) => slab(r.key, f, e.target.value)} /></label>
              ))}
              <button type="button" className="btn small outline" aria-label={`Delete slab ${i + 1}`} onClick={() => set('slabs', form.slabs.filter((x) => x.key !== r.key))}><Trash2 size={14} /></button>
            </div>
          ))}
          <button type="button" className="btn small outline" onClick={() => set('slabs', [...form.slabs, { key: Date.now(), min: form.slabs.at(-1)?.max || '0', max: '', charge: '' }])}><Plus size={14} /> Add slab</button>
          <label>Maximum delivery distance (km)<input type="number" min="1" step="any" value={form.max_km} onChange={(e) => set('max_km', e.target.value)} /></label>
          <label>Free delivery for orders of ₹ or more (0 = never)<input type="number" min="0" value={form.free_above} onChange={(e) => set('free_above', e.target.value)} /></label>
          <label>Unavailable PIN codes or areas (comma separated)<textarea rows={2} value={form.blocked_pins} onChange={(e) => set('blocked_pins', e.target.value)} placeholder="421306, 4215" /></label>
        </section>
        {problem && <p className="a-msg error" role="alert">{problem}</p>}
        <div className="a-row end"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save delivery settings'}</button></div>
      </form>
      <Overrides say={say} fail={fail} />
    </>
  )
}

// A charge you approve yourself, for example when the map is wrong for one customer.
function Overrides({ say, fail }) {
  const [rows, setRows] = useState([])
  const [f, setF] = useState({ phone: '', charge: '', note: '' })
  const load = useCallback(() => db.from('delivery_overrides').select('*').order('created_at', { ascending: false }).limit(30).then(({ data }) => setRows(data || [])), [])
  useEffect(() => { load() }, [load])
  const add = async (e) => {
    e.preventDefault()
    const phone = f.phone.replace(/\D/g, '').slice(-10)
    if (!/^[6-9]\d{9}$/.test(phone) || f.charge === '' || !(Number(f.charge) >= 0)) return fail('Enter a 10-digit mobile number and a charge.')
    const { error } = await db.from('delivery_overrides').insert({ phone, charge: Number(f.charge), note: f.note.trim() })
    if (error) return fail(error.message)
    setF({ phone: '', charge: '', note: '' }); say('Charge approved for 3 days.'); load()
  }
  const remove = async (id) => { await db.from('delivery_overrides').delete().eq('id', id); load() }
  return (
    <form className="a-form" onSubmit={add} noValidate>
      <section className="a-box">
        <h2>Manual delivery charge</h2>
        <p className="muted">Applies to one order from that mobile number, within 3 days, even outside the normal area.</p>
        <label>Customer mobile<input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        <label>Approved charge (₹)<input type="number" min="0" value={f.charge} onChange={(e) => setF({ ...f, charge: e.target.value })} /></label>
        <label>Note<input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <button className="btn small">Approve charge</button>
        <ul className="a-list">
          {rows.map((r) => (
            <li key={r.id}>
              <div className="a-info"><b>{r.phone} · {money(Number(r.charge))}</b><small>{r.used_order ? `Used on ${r.used_order}` : new Date(r.expires_at) < new Date() ? 'Expired' : 'Waiting to be used'}{r.note && ` · ${r.note}`}</small></div>
              <button type="button" className="btn small outline" onClick={() => remove(r.id)}>Remove</button>
            </li>
          ))}
        </ul>
      </section>
    </form>
  )
}
