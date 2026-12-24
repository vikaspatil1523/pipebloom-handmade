import { useRef, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import SectionHeading from '../components/SectionHeading.jsx'
import NotFound from './NotFound.jsx'
import { FIELDS, categoryOf, usePrintProducts } from '../data/print.js'
import { createPrintOrder, newId, uploadArtwork } from '../data/payments.js'
import { money } from '../utils/format.js'
import { href } from '../utils/router.js'
import { printMessage, whatsappLink } from '../utils/whatsapp.js'

const FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']

export default function PrintOrder({ category, productId }) {
  const items = usePrintProducts()
  const [form, setForm] = useState({})
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const attempt = useRef({ key: '', id: '' })
  const info = categoryOf(category)
  if (!info) return <NotFound />
  const bulk = category === 'bulk'
  const product = items?.find((p) => p.id === productId && p.category === category)
  const set = (key) => (e) => { setForm({ ...form, [key]: e.target.value }); setDone(null); setError('') }

  const control = (f) => (
    <label key={f.key}>{f.label}{f.required ? '' : ' (optional)'}
      {f.options ? (
        <select aria-label={f.label} value={form[f.key] || ''} onChange={set(f.key)}><option value="">Choose…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
      ) : f.type === 'textarea' ? (
        <textarea aria-label={f.label} rows={3} maxLength={500} value={form[f.key] || ''} onChange={set(f.key)} />
      ) : (
        <input aria-label={f.label} type={f.type || 'text'} min={f.type === 'number' ? 0 : undefined} step={f.type === 'number' ? 'any' : undefined} maxLength={200} placeholder={f.placeholder} value={form[f.key] || ''} onChange={set(f.key)} />
      )}
    </label>
  )

  const send = async (kind) => {
    if (busy) return
    const value = (k) => (form[k] || '').trim()
    const phone = value('phone').replace(/[\s-]/g, '')
    const missing = FIELDS[category].find((f) => f.required && !value(f.key))
    const link = value('link')
    const problem = value('name').length < 2 ? 'Please enter your name.'
      : !/^(\+?91|0)?[6-9]\d{9}$/.test(phone) ? 'Enter a 10-digit Indian mobile number.'
      : bulk && !value('business') ? 'Please enter your business name.'
      : bulk && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(value('email')) ? 'Please enter your email address.'
      : missing ? `Please fill in: ${missing.label}.`
      : link && !link.startsWith('https://') ? 'The design link must start with https://'
      : file && !FILE_TYPES.includes(file.type) ? 'Upload a JPG, PNG, WebP or PDF file.'
      : file && file.size > 10 * 1024 * 1024 ? 'The file is larger than 10 MB. Share a link instead.' : ''
    if (problem) return setError(problem)
    setBusy(true); setError(''); setDone(null)
    const details = FIELDS[category].filter((f) => value(f.key)).map((f) => [f.label, value(f.key)])
    if (!bulk && value('location')) details.push(['Delivery location', value('location')])
    const order = { kind, category, product_id: product?.id, product: product?.name || info.name, name: value('name'), phone, business: value('business'), email: value('email'), link, details }
    const key = JSON.stringify(order)
    if (attempt.current.key !== key) attempt.current = { key, id: newId() }
    let ref = ''
    let fileState = ''
    let note = ''
    try {
      const saved = await createPrintOrder(attempt.current.id, order)
      ref = saved.ref
      if (file) {
        try { await uploadArtwork(saved.token, file); fileState = `uploaded on the website (ref ${ref})` }
        catch { note = 'Your file did not upload. Please attach it yourself in the WhatsApp chat.'; fileState = 'I will attach it in this chat' }
      }
    } catch {
      note = 'We could not save this on the website, but you can still send it on WhatsApp.' + (file ? ' Please attach your file in the chat.' : '')
      if (file) fileState = 'I will attach it in this chat'
    }
    const message = printMessage({ ...order, ref, fileState, price: product?.price != null ? `${money(Number(product.price))} ${product.price_note}`.trim() : '' })
    setDone({ url: whatsappLink(message), ref, note })
    setBusy(false)
  }

  return (
    <div className="section page">
      <SectionHeading as="h1" title={bulk ? 'Bulk Printing Quote' : product?.name || info.name} subtitle={info.blurb} />
      <form className="print-form" onSubmit={(e) => { e.preventDefault(); send(bulk ? 'bulk' : 'order') }} noValidate>
        {product?.price != null && <p className="price big"><strong>{money(Number(product.price))}</strong> <small>{product.price_note}</small></p>}
        {control({ key: 'name', label: 'Your name', required: true })}
        {bulk && control({ key: 'business', label: 'Business name', required: true })}
        {control({ key: 'phone', label: 'WhatsApp number', type: 'tel', required: true })}
        {bulk && control({ key: 'email', label: 'Email', type: 'email', required: true })}
        {FIELDS[category].map(control)}
        {!bulk && control({ key: 'location', label: 'Delivery location' })}
        <label>Upload your design (optional)
          <input type="file" accept={FILE_TYPES.join(',')} onChange={(e) => { setFile(e.target.files[0] || null); setDone(null); setError('') }} />
          <small className="muted">JPG, PNG, WebP or PDF, up to 10 MB. It is stored privately for our team.</small>
        </label>
        {control({ key: 'link', label: 'Or a link to your design (Google Drive etc.)' })}
        {error && <p className="warning" role="alert">{error}</p>}
        <button className="btn large block" disabled={busy}>{busy ? 'Please wait…' : bulk ? 'Request Bulk Printing Quote' : 'Place Order on WhatsApp'}</button>
        {!bulk && <button type="button" className="btn large block outline" disabled={busy} onClick={() => send('quote')}>Request a Custom Quote</button>}
        {done && (
          <div className="confirm" role="status" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}>
            <h3>One more step</h3>
            {done.ref && <p>Reference <strong>{done.ref}</strong></p>}
            {done.note && <p>{done.note}</p>}
            <a className="btn block wa" href={done.url} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Send on WhatsApp</a>
            <p className="muted">Press send in WhatsApp. WhatsApp does not attach your file for you.</p>
          </div>
        )}
        <p className="muted">We confirm the price and delivery on WhatsApp. Your details are saved so we can reply.</p>
        <a className="text-btn" href={href('/print')}>Back to Print Services</a>
      </form>
    </div>
  )
}
