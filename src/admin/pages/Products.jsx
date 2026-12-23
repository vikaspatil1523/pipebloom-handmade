import { useState } from 'react'
import { Copy, Pencil, Trash2 } from 'lucide-react'
import { Confirm } from '../ui.jsx'
import { createProduct, deleteProduct, imageUrl, imageUses, removeImages, slugify, storagePath, updateProduct } from '../api.js'
import { href } from '../../utils/router.js'
import { money } from '../../utils/format.js'

export default function Products({ data, run, fail }) {
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [filter, setFilter] = useState('')
  const [removing, setRemoving] = useState(null)
  const [photosToo, setPhotosToo] = useState(true)
  const [busy, setBusy] = useState('')
  const names = Object.fromEntries(data.categories.map((c) => [c.id, c.name]))

  const tests = {
    published: (p) => p.published, draft: (p) => !p.published,
    sold: (p) => p.stock_status === 'sold_out' || p.stock_quantity === 0,
    available: (p) => p.stock_status !== 'sold_out' && p.stock_quantity !== 0,
  }
  const list = data.products.filter((p) =>
    (!category || p.category_id === category) && (!filter || tests[filter](p)) &&
    `${p.name} ${p.sku}`.toLowerCase().includes(q.trim().toLowerCase()))

  const change = async (p, values, done) => { setBusy(p.id); await run(() => updateProduct(p.id, values), done); setBusy('') }

  const duplicate = async (p) => {
    setBusy(p.id)
    const { id, sku, created_at, updated_at, ...copy } = p
    const name = `${p.name} (copy)`.slice(0, 120)
    await run(() => createProduct({ ...copy, sku: '', name, slug: `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`, published: false }),
      'Copy saved as a draft.')
    setBusy('')
  }

  const remove = async () => {
    const p = removing
    await run(async () => {
      await deleteProduct(p.id)
      if (!photosToo) return
      const others = imageUses({ ...data, products: data.products.filter((x) => x.id !== p.id) })
      const unused = [p.main_image, ...p.gallery_images].filter((u) => !others.has(u)).map(storagePath).filter(Boolean)
      await removeImages(unused).catch(() => fail('Product deleted, but a photo stayed in the Image Library.'))
    }, 'Product deleted.')
  }

  const toggle = (p, key, label) => (
    <button type="button" className={`a-chip ${p[key] ? 'on' : ''}`} aria-pressed={p[key]} disabled={busy === p.id}
      onClick={() => change(p, { [key]: !p[key] })}>{label}</button>
  )

  return (
    <>
      <div className="a-head"><h1>All Products</h1><a className="btn" href={href('/admin/products/new')}>Add product</a></div>
      <div className="a-filters">
        <input type="search" placeholder="Search name or Product ID" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
          <option value="">Any status</option><option value="published">Published</option><option value="draft">Draft</option>
          <option value="available">Not sold out</option><option value="sold">Sold out</option>
        </select>
      </div>
      <ul className="a-list">
        {list.map((p) => (
          <li key={p.id} data-name={p.name}>
            {p.main_image ? <img src={imageUrl(p.main_image)} alt="" /> : <i />}
            <div className="a-info">
              <b>{p.name}</b>
              <small>{p.sku} · {names[p.category_id]}</small>
              <span>{money(p.price == null ? null : Number(p.price))}{p.original_price && <del>{money(Number(p.original_price))}</del>}</span>
            </div>
            <div className="a-toggles">
              {toggle(p, 'published', p.published ? 'Published' : 'Draft')}
              {toggle(p, 'is_best_seller', 'Best Seller')}
              {toggle(p, 'is_new_arrival', 'New Arrival')}
              <button type="button" className={`a-chip ${p.stock_status === 'sold_out' ? 'warn' : ''}`} aria-pressed={p.stock_status === 'sold_out'} disabled={busy === p.id}
                onClick={() => change(p, p.stock_status === 'sold_out' ? { stock_status: 'on_request', stock_quantity: null } : { stock_status: 'sold_out' })}>Sold Out</button>
            </div>
            <div className="a-actions">
              <a className="icon" href={href(`/admin/products/${p.id}`)} aria-label={`Edit ${p.name}`}><Pencil size={17} /></a>
              <button type="button" className="icon" disabled={busy === p.id} onClick={() => duplicate(p)} aria-label={`Duplicate ${p.name}`}><Copy size={17} /></button>
              <button type="button" className="icon" onClick={() => { setRemoving(p); setPhotosToo(true) }} aria-label={`Delete ${p.name}`}><Trash2 size={17} /></button>
            </div>
          </li>
        ))}
      </ul>
      {!list.length && <p>No products match.</p>}
      {removing && (
        <Confirm title="Delete product?" text={`“${removing.name}” will be removed permanently. This cannot be undone.`} action="Delete permanently" onConfirm={remove} onClose={() => setRemoving(null)}>
          <label className="a-check"><input type="checkbox" checked={photosToo} onChange={(e) => setPhotosToo(e.target.checked)} /> Also delete its uploaded photos that nothing else uses</label>
        </Confirm>
      )}
    </>
  )
}
