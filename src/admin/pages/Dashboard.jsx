import { href } from '../../utils/router.js'
import { useEffect, useState } from 'react'
import { imageUrl } from '../api.js'
import { db } from '../supabase.js'

export default function Dashboard({ data }) {
  const p = data.products
  const [waiting, setWaiting] = useState(0)
  useEffect(() => {
    db.from('orders').select('id', { count: 'exact', head: true }).eq('payment_status', 'pending_verification').not('submitted_at', 'is', null)
      .then(({ count }) => setWaiting(count || 0))
  }, [])
  const sold = (x) => x.stock_status === 'sold_out' || x.stock_quantity === 0
  const stats = [
    ['Total Products', p.length],
    ['Published', p.filter((x) => x.published).length],
    ['Drafts', p.filter((x) => !x.published).length],
    ['Sold Out', p.filter(sold).length],
    ['Best Sellers', p.filter((x) => x.is_best_seller).length],
    ['New Arrivals', p.filter((x) => x.is_new_arrival).length],
  ]
  const recent = [...p].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 5)
  return (
    <>
      <div className="a-head"><h1>Dashboard</h1><a className="btn" href={href('/admin/products/new')}>Add product</a></div>
      {waiting > 0 && <p className="a-msg"><a href={href('/admin/payments')}><b>{waiting}</b> payment{waiting === 1 ? '' : 's'} waiting for you to check →</a></p>}
      <ul className="a-stats">{stats.map(([label, n]) => <li key={label}><b>{n}</b><span>{label}</span></li>)}</ul>
      <section className="a-box">
        <h2>Recently changed</h2>
        {recent.map((x) => (
          <a className="a-item" key={x.id} href={href(`/admin/products/${x.id}`)}>
            {x.main_image ? <img src={imageUrl(x.main_image)} alt="" /> : <i />}
            <span><b>{x.name}</b><small>{x.sku} · {x.published ? 'Published' : 'Draft'}</small></span>
          </a>
        ))}
        {!recent.length && <p>No products yet.</p>}
      </section>
    </>
  )
}
