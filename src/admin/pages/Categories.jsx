import { useState } from 'react'
import { deleteCategory, imageUrl, saveCategory, slugify, uploadImage } from '../api.js'
import { Confirm, ImageField, Modal, preparing, STILL_PREPARING } from '../ui.jsx'

export default function Categories({ data, run, fail }) {
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)
  const count = (id) => data.products.filter((p) => p.category_id === id).length
  const open = (c) => setEditing(c
    ? { id: c.id, name: c.name, display_order: c.display_order, image: c.image ? { url: c.image } : null }
    : { name: '', display_order: Math.max(0, ...data.categories.map((x) => x.display_order)) + 10, image: null })

  const save = async (e) => {
    e.preventDefault()
    if (preparing) return fail(STILL_PREPARING)
    const name = editing.name.trim()
    if (!name || !slugify(name)) return fail('Enter a category name using English letters or numbers.')
    setBusy(true)
    const ok = await run(async () => {
      const image = editing.image ? (editing.image.blob ? await uploadImage(editing.image.blob, 'items', name) : editing.image.url) : null
      await saveCategory(editing.id, { name, slug: slugify(name), display_order: Math.floor(Number(editing.display_order)) || 0, image })
    }, 'Category saved.')
    setBusy(false)
    if (ok) setEditing(null)
  }

  return (
    <>
      <div className="a-head"><h1>Categories</h1><button className="btn" onClick={() => open()}>Add category</button></div>
      <ul className="a-list">
        {data.categories.map((c) => (
          <li key={c.id} data-name={c.name}>
            {c.image ? <img src={imageUrl(c.image)} alt="" /> : <i />}
            <div className="a-info"><b>{c.name}</b><small>{count(c.id)} products · order {c.display_order}</small></div>
            <div className="a-actions">
              <button className="btn small outline" onClick={() => open(c)}>Edit</button>
              <button className="btn small outline" onClick={() => (count(c.id) ? fail('This category still has products. Move them to another category first.') : setRemoving(c))}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
      {editing && (
        <Modal title={editing.id ? 'Edit category' : 'Add category'} onClose={() => setEditing(null)}>
          <form className="a-form" onSubmit={save}>
            <label>Name<input value={editing.name} maxLength={60} autoFocus onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></label>
            <label>Display order<input type="number" value={editing.display_order} onChange={(e) => setEditing({ ...editing, display_order: e.target.value })} /></label>
            <ImageField label="Category photo" value={editing.image} onChange={(image) => setEditing((c) => ({ ...c, image }))} onError={fail} hint="Optional. Without one, a product photo from this category is used." />
            <button className="btn block" disabled={busy}>{busy ? 'Saving…' : 'Save category'}</button>
          </form>
        </Modal>
      )}
      {removing && <Confirm title="Delete category?" text={`“${removing.name}” will be removed.`} action="Delete" onClose={() => setRemoving(null)} onConfirm={() => run(() => deleteCategory(removing.id), 'Category deleted.')} />}
    </>
  )
}
