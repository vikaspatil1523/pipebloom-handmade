import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import Panel from './Panel.jsx'
import SmartImage from './SmartImage.jsx'
import { products } from '../data/products.js'
import { money, priceOf } from '../utils/format.js'
import { href, navigate } from '../utils/router.js'

export const matches = (p, q) => `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(q.trim().toLowerCase())

export default function SearchOverlay({ open, onClose }) {
  const [q, setQ] = useState('')
  useEffect(() => { if (!open) setQ('') }, [open])
  const results = q.trim() ? products.filter((p) => matches(p, q)).slice(0, 6) : []
  return (
    <Panel open={open} onClose={onClose} side="top" label="Search">
      <form className="search-form" role="search" onSubmit={(e) => {
        e.preventDefault()
        navigate(`/shop?q=${encodeURIComponent(q)}`)
        onClose()
      }}>
        <Search size={20} />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search bouquets, pots, hampers…" aria-label="Search products" />
        <button type="button" className="icon" onClick={onClose} aria-label="Close search"><X /></button>
      </form>
      {q.trim() && (
        <ul className="search-results">
          {results.map((p) => (
            <li key={p.id}>
              <a href={href(`/product/${p.id}`)} onClick={onClose}>
                <SmartImage src={p.image} />
                <span>{p.name}<small>{p.category}</small></span>
                <strong>{money(priceOf(p))}</strong>
              </a>
            </li>
          ))}
          {!results.length && <li className="muted">Nothing found for “{q}”.</li>}
        </ul>
      )}
    </Panel>
  )
}
