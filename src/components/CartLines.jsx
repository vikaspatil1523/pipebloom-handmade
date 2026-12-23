import { Minus, Plus, Trash2 } from 'lucide-react'
import SmartImage from './SmartImage.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { money, priceOf } from '../utils/format.js'
import { href } from '../utils/router.js'

export function Quantity({ value, onChange, min = 0 }) {
  return (
    <div className="qty">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease quantity"><Minus size={14} /></button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= 99} aria-label="Increase quantity"><Plus size={14} /></button>
    </div>
  )
}

export default function CartLines({ onNavigate }) {
  const { lines, setQty } = useStore()
  return (
    <ul className="lines">
      {lines.map(({ id, qty, product }) => (
        <li key={id}>
          <a href={href(`/product/${id}`)} onClick={onNavigate}><SmartImage src={product.image} alt={product.name} /></a>
          <div>
            <h4>{product.name}</h4>
            <p>{money(priceOf(product))}</p>
            <Quantity value={qty} min={1} onChange={(n) => setQty(id, n)} />
          </div>
          <div className="line-end">
            <strong>{priceOf(product) == null ? '—' : money(priceOf(product) * qty)}</strong>
            <button onClick={() => setQty(id, 0)} aria-label={`Remove ${product.name}`}><Trash2 size={16} /></button>
          </div>
        </li>
      ))}
    </ul>
  )
}
