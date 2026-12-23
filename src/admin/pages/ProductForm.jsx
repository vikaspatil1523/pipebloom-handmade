import { useState } from 'react'
import { createProduct, slugify, updateProduct, uploadImage } from '../api.js'
import { ImageField, preparing, STILL_PREPARING } from '../ui.jsx'
import { href, navigate } from '../../utils/router.js'

const SITE_PHOTOS = ['pink-tulip', 'pink-rose', 'white-daisy', 'lavender-white'].map((n) => `images/products/${n}-bouquet.webp`)

const blank = (data) => ({
  name: '', sku: '', slug: '', category_id: data.categories[0]?.id || '', price: '', original_price: '', description: '',
  stock_status: 'on_request', stock_quantity: '', is_best_seller: false, is_new_arrival: true, is_featured: false,
  published: true, display_order: Math.max(0, ...data.products.map((p) => p.display_order)) + 10,
})

export default function ProductForm({ id, data, run, fail }) {
  const existing = id && data.products.find((p) => p.id === id)
  const [form, setForm] = useState(() => (existing
    ? Object.fromEntries(Object.keys(blank(data)).map((k) => [k, existing[k] ?? '']))
    : blank(data)))
  const [main, setMain] = useState(existing?.main_image ? { url: existing.main_image } : null)
  const [gallery, setGallery] = useState(() => (existing?.gallery_images || []).map((url) => ({ url })))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (id && !existing) return <p>Product not found. <a href={href('/admin/products')}>Back to products</a></p>

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const input = (key, label, props = {}) => (
    <label>{label}<input value={form[key]} onChange={(e) => set(key, e.target.value)} {...props} /></label>
  )
  const check = (key, label) => (
    <label className="a-check"><input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} /> {label}</label>
  )

  const save = async (e) => {
    e.preventDefault()
    if (busy) return
    const name = form.name.trim()
    const slug = slugify(form.slug || name)
    const price = form.price === '' ? null : Number(form.price)
    const original = form.original_price === '' ? null : Number(form.original_price)
    const problem =
      preparing ? STILL_PREPARING
      : !name ? 'Enter the product name.'
      : !slug ? 'Enter a web address (slug) using English letters or numbers.'
      : !form.category_id ? 'Create a category first.'
      : price != null && !(price > 0) ? 'Price must be more than 0, or left empty.'
      : original != null && !(price != null && original > price) ? 'Original price must be higher than the price.'
      : form.published && !main ? 'Add a main photo before publishing.'
      : ''
    setError(problem)
    if (problem) return
    setBusy(true)
    const ok = await run(async () => {
      const send = async (item) => (item.blob ? uploadImage(item.blob, 'items', name) : item.url)
      const mainUrl = main ? await send(main) : ''
      const galleryUrls = []
      for (const item of gallery) galleryUrls.push(await send(item))
      const row = {
        ...form, name, slug, price, original_price: original, sku: form.sku.trim(), description: form.description.trim(),
        stock_quantity: form.stock_quantity === '' ? null : Math.max(0, Math.floor(Number(form.stock_quantity))),
        display_order: Math.floor(Number(form.display_order)) || 0,
        main_image: mainUrl, gallery_images: galleryUrls,
      }
      // An empty Product ID keeps the current one when editing.
      if (existing && !row.sku) row.sku = existing.sku
      await (existing ? updateProduct(existing.id, row) : createProduct(row))
    }, existing ? 'Changes saved.' : 'Product added.')
    setBusy(false)
    if (ok) navigate('/admin/products')
  }

  return (
    <>
      <div className="a-head"><h1>{existing ? 'Edit Product' : 'Add Product'}</h1></div>
      <form className="a-form" onSubmit={save} noValidate>
        <section className="a-box">
          <h2>Photos</h2>
          <ImageField label="Main image" value={main} onChange={setMain} library={SITE_PHOTOS} onError={fail} hint="A real photo of this product. JPG, PNG or WebP." />
          <ImageField label="Gallery images" value={gallery} onChange={setGallery} multiple library={SITE_PHOTOS} onError={fail} />
        </section>
        <section className="a-box a-grid">
          <h2>Details</h2>
          {input('name', 'Product name', { maxLength: 120, required: true })}
          <label>Category
            <select value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
              {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          {input('price', 'Price (₹)', { type: 'number', min: 1, step: 'any', inputMode: 'decimal', placeholder: 'Empty = Price on request' })}
          {input('original_price', 'Original price (₹)', { type: 'number', min: 1, step: 'any', inputMode: 'decimal', placeholder: 'Optional, shown crossed out' })}
          <label className="wide">Description<textarea rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} /></label>
          {input('sku', 'Product ID', { placeholder: 'Made automatically if empty' })}
          {input('slug', 'Web address (slug)', { placeholder: slugify(form.name) || 'made-from-the-name' })}
          <label>Stock status
            <select value={form.stock_status} onChange={(e) => set('stock_status', e.target.value)}>
              <option value="on_request">Confirm on WhatsApp</option><option value="in_stock">In stock</option><option value="sold_out">Sold out</option>
            </select>
          </label>
          {input('stock_quantity', 'Stock quantity', { type: 'number', min: 0, step: 1, placeholder: 'Optional. 0 = Sold out' })}
          {input('display_order', 'Display order', { type: 'number', step: 1 })}
        </section>
        <section className="a-box">
          <h2>Show it in</h2>
          {check('published', 'Published (visible on the website)')}
          {check('is_best_seller', 'Best Seller')}
          {check('is_new_arrival', 'New Arrival')}
          {check('is_featured', 'Featured')}
        </section>
        {error && <p className="a-msg error" role="alert">{error}</p>}
        <div className="a-row end">
          <a className="btn outline" href={href('/admin/products')}>Cancel</a>
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
        </div>
      </form>
    </>
  )
}
