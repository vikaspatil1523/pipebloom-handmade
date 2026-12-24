import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { updateProduct, uploadImage } from '../api.js'
import { ImageField, preparing, STILL_PREPARING } from '../ui.jsx'

export const NEEDS_05 = 'Run supabase/05_print_and_colours.sql in the Supabase SQL Editor, then reload this page.'

export default function Colours({ data, reload, say, fail }) {
  const [id, setId] = useState('')
  const product = data.products.find((p) => p.id === id)
  if (data.products.length && data.products[0].colours === undefined) return <p className="a-msg error">{NEEDS_05}</p>
  return (
    <>
      <div className="a-head"><h1>Bouquet Colour Variants</h1></div>
      <div className="a-form">
        <label>Bouquet
          <select value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">Choose a bouquet…</option>
            {data.products.map((p) => <option key={p.id} value={p.id}>{p.name}{p.colours.length ? ` (${p.colours.length} colours)` : ''}</option>)}
          </select>
        </label>
      </div>
      {product && <Editor key={product.id} product={product} reload={reload} say={say} fail={fail} />}
    </>
  )
}

function Editor({ product, reload, say, fail }) {
  const [rows, setRows] = useState(() => product.colours.map((c, i) => ({ key: i, name: c.name, photo: c.image ? { url: c.image } : null })))
  const [busy, setBusy] = useState(false)
  const change = (key, values) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...values } : r)))
  const save = async (e) => {
    e.preventDefault()
    if (preparing) return fail(STILL_PREPARING)
    const names = rows.map((r) => r.name.trim())
    if (names.some((n) => !n)) return fail('Give every colour a name.')
    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) return fail('Each colour name must be different.')
    setBusy(true)
    try {
      const colours = []
      for (const r of rows) {
        const image = r.photo ? (r.photo.blob ? await uploadImage(r.photo.blob, 'items', `${product.name}-${r.name}`) : r.photo.url) : null
        colours.push({ name: r.name.trim(), ...(image ? { image } : {}) })
      }
      await updateProduct(product.id, { colours })
      setRows(colours.map((c, i) => ({ key: i, name: c.name, photo: c.image ? { url: c.image } : null })))
      say('Colours saved.')
      await reload()
    } catch (x) { fail(x.message) }
    setBusy(false)
  }
  return (
    <form className="a-form" onSubmit={save} noValidate>
      <p className="muted">Add only colours you can really make. Customers must pick one of them. Remove all to let them type a preference.</p>
      {rows.map((r, i) => (
        <section className="a-box" key={r.key}>
          <label>Colour {i + 1} name<input value={r.name} maxLength={60} onChange={(e) => change(r.key, { name: e.target.value })} /></label>
          <ImageField label={`Colour ${i + 1} photo`} hint="Optional. Use a real photo of this colour." value={r.photo} onChange={(photo) => change(r.key, { photo })} onError={fail} />
          <button type="button" className="btn small outline" onClick={() => setRows(rows.filter((x) => x.key !== r.key))}><Trash2 size={14} /> Remove colour</button>
        </section>
      ))}
      <div className="a-row">
        <button type="button" className="btn outline" onClick={() => setRows([...rows, { key: Date.now(), name: '', photo: null }])}><Plus size={16} /> Add colour</button>
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save colours'}</button>
      </div>
    </form>
  )
}
