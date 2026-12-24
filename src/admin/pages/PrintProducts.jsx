import { useState } from 'react'
import { db } from '../supabase.js'
import { uploadImage } from '../api.js'
import { Confirm, ImageField, Modal, preparing, STILL_PREPARING } from '../ui.jsx'
import { PRINT_CATEGORIES, categoryOf } from '../../data/print.js'
import { money } from '../../utils/format.js'
import { NEEDS_05 } from './Colours.jsx'

const blank = { category: 'visiting-cards', name: '', description: '', specifications: '', price: '', price_note: '', image: null, gallery: [], available: true, published: true, display_order: 0 }

export default function PrintProducts({ data, reload, say, fail }) {
  const [edit, setEdit] = useState(null)
  const [gone, setGone] = useState(null)
  if (!data.print) return <p className="a-msg error">{NEEDS_05}</p>
  const remove = async () => {
    const { data: rows, error } = await db.from('print_products').delete().eq('id', gone.id).select('id')
    if (error || !rows.length) return fail(error?.message || 'Nothing was deleted.')
    say('Print product deleted.'); await reload()
  }
  return (
    <>
      <div className="a-head"><h1>Print Products</h1><button className="btn" onClick={() => setEdit(blank)}>Add print product</button></div>
      <p className="muted">Leave the price empty to show no price.</p>
      <ul className="a-list">
        {data.print.map((p) => (
          <li key={p.id} data-name={p.name}>
            <div className="a-info">
              <b>{p.name}</b>
              <small>{categoryOf(p.category)?.name} · {p.price == null ? 'No price' : `${money(Number(p.price))} ${p.price_note}`}</small>
            </div>
            <span className={`a-chip ${p.published ? 'on' : ''}`}>{p.published ? 'Published' : 'Hidden'}</span>
            {!p.available && <span className="a-chip">Unavailable</span>}
            <button className="btn small outline" onClick={() => setEdit(p)} aria-label={`Edit ${p.name}`}>Edit</button>
            <button className="btn small danger" onClick={() => setGone(p)} aria-label={`Delete ${p.name}`}>Delete</button>
          </li>
        ))}
      </ul>
      {!data.print.length && <p>No print products yet. Customers can still send enquiries for every category.</p>}
      {edit && <Form product={edit} onClose={() => setEdit(null)} reload={reload} say={say} fail={fail} />}
      {gone && <Confirm title="Delete print product?" text={`${gone.name} will be removed. This cannot be undone.`} action="Delete permanently" onClose={() => setGone(null)} onConfirm={remove} />}
    </>
  )
}

function Form({ product, onClose, reload, say, fail }) {
  const [f, setF] = useState({ ...product, price: product.price ?? '' })
  const [photo, setPhoto] = useState(product.image ? { url: product.image } : null)
  const [gallery, setGallery] = useState((product.gallery || []).map((url) => ({ url })))
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const set = (key) => (e) => setF({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const save = async (e) => {
    e.preventDefault()
    if (preparing) return setProblem(STILL_PREPARING)
    if (!f.name.trim()) return setProblem('Enter the product name.')
    if (f.price !== '' && !(Number(f.price) >= 0)) return setProblem('Check the price.')
    setBusy(true); setProblem('')
    try {
      const up = async (item) => (item.blob ? uploadImage(item.blob, 'items', f.name) : item.url)
      const row = {
        category: f.category, name: f.name.trim(), description: f.description.trim(), specifications: f.specifications.trim(),
        price: f.price === '' ? null : Number(f.price), price_note: f.price_note.trim(), image: photo ? await up(photo) : null,
        gallery: await Promise.all(gallery.map(up)), available: f.available, published: f.published, display_order: Number(f.display_order) || 0,
      }
      const table = db.from('print_products')
      const { data, error } = await (product.id ? table.update(row).eq('id', product.id) : table.insert(row)).select('id')
      if (error || !data.length) throw new Error(error?.message || 'Nothing was saved. Please sign in again.')
      say('Print product saved.'); await reload(); onClose()
    } catch (x) { setProblem(x.message); setBusy(false) }
  }
  return (
    <Modal title={product.id ? 'Edit print product' : 'Add print product'} onClose={onClose}>
      <form className="a-form" onSubmit={save} noValidate>
        <label>Category<select value={f.category} onChange={set('category')}>{PRINT_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
        <label>Product name<input value={f.name} onChange={set('name')} maxLength={120} /></label>
        <label>Description<textarea rows={3} value={f.description} onChange={set('description')} /></label>
        <label>Specifications<textarea rows={3} value={f.specifications} onChange={set('specifications')} placeholder="One per line" /></label>
        <label>Price (₹, optional)<input type="number" min="0" step="any" value={f.price} onChange={set('price')} /></label>
        <label>Price note<input value={f.price_note} onChange={set('price_note')} placeholder="e.g. per 100 cards" /></label>
        <ImageField label="Print photo" value={photo} onChange={setPhoto} onError={setProblem} />
        <ImageField label="More photos" multiple value={gallery} onChange={setGallery} onError={setProblem} />
        <label>Display order<input type="number" value={f.display_order} onChange={set('display_order')} /></label>
        <label className="a-check"><input type="checkbox" checked={f.available} onChange={set('available')} /> Available to order</label>
        <label className="a-check"><input type="checkbox" checked={f.published} onChange={set('published')} /> Show on website</label>
        {problem && <p className="a-msg error" role="alert">{problem}</p>}
        <div className="a-row end"><button type="button" className="btn outline" onClick={onClose}>Cancel</button><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save print product'}</button></div>
      </form>
    </Modal>
  )
}
