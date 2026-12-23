import { useState } from 'react'
import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { imageUrl, updateProduct } from '../api.js'

// Choose and order Best Sellers / New Arrivals. The first 4 visible ones are on the homepage.
export default function Collection({ flag, title, data, run }) {
  const [busy, setBusy] = useState(false)
  const chosen = data.products.filter((p) => p[flag])
  const sold = (p) => p.stock_status === 'sold_out' || p.stock_quantity === 0
  const home = chosen.filter((p) => p.published).sort((a, b) => sold(a) - sold(b)).slice(0, 4).map((p) => p.id)
  const others = data.products.filter((p) => !p[flag])

  const act = async (work, done) => { setBusy(true); await run(work, done); setBusy(false) }

  // Swap two neighbours in the overall product order, saving only what changed.
  const move = (index, step) => {
    const all = [...data.products]
    const a = all.indexOf(chosen[index])
    const b = all.indexOf(chosen[index + step])
    ;[all[a], all[b]] = [all[b], all[a]]
    act(async () => {
      for (const [n, p] of all.entries())
        if (p.display_order !== (n + 1) * 10) await updateProduct(p.id, { display_order: (n + 1) * 10 })
    })
  }

  return (
    <>
      <div className="a-head"><h1>{title}</h1></div>
      <p className="muted">The homepage shows the first 4 published products in this list (sold-out ones move back). “View All” shows every published one. Changing the order here also changes the Shop order.</p>
      {home.length < 4 && <p className="a-msg">Only {home.length} on the homepage. Add {4 - home.length} more to fill all 4 places.</p>}
      <select value="" disabled={busy || !others.length} aria-label={`Add to ${title}`} onChange={(e) => e.target.value && act(() => updateProduct(e.target.value, { [flag]: true }), 'Added.')}>
        <option value="">+ Add a product…</option>
        {others.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
      </select>
      <ul className="a-list">
        {chosen.map((p, i) => (
          <li key={p.id} data-name={p.name}>
            {p.main_image ? <img src={imageUrl(p.main_image)} alt="" /> : <i />}
            <div className="a-info"><b>{p.name}</b><small>{!p.published ? 'Draft: hidden from website' : home.includes(p.id) ? 'On homepage' : 'View All page only'}</small></div>
            <div className="a-actions">
              <button className="icon" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={`Move ${p.name} up`}><ArrowUp size={17} /></button>
              <button className="icon" disabled={busy || i === chosen.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${p.name} down`}><ArrowDown size={17} /></button>
              <button className="icon" disabled={busy} onClick={() => act(() => updateProduct(p.id, { [flag]: false }), 'Removed from this list.')} aria-label={`Remove ${p.name} from ${title}`}><X size={17} /></button>
            </div>
          </li>
        ))}
      </ul>
      {!chosen.length && <p>Nothing chosen yet.</p>}
    </>
  )
}
