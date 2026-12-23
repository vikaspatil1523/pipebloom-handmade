import { useState } from 'react'
import ProductCard from '../components/ProductCard.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { matches } from '../components/SearchOverlay.jsx'
import { products, categories } from '../data/products.js'
import { priceOf } from '../utils/format.js'
import { href } from '../utils/router.js'

export default function Shop({ query }) {
  const category = query.get('category')
  const q = query.get('q') || ''
  const [sort, setSort] = useState('default')
  let list = products.filter((p) => (!category || p.category === category) && (!q || matches(p, q)))
  if (sort !== 'default') list = [...list].sort((a, b) => (priceOf(a) == null) - (priceOf(b) == null) || (priceOf(a) - priceOf(b)) * (sort === 'low' ? 1 : -1))

  return (
    <div className="section page">
      <SectionHeading as="h1" title={category || (q ? `Results for “${q}”` : 'Shop All')} subtitle={`${list.length} handmade ${list.length === 1 ? 'find' : 'finds'}`} />
      <div className="toolbar">
        <div className="chips">
          <a className={!category ? 'on' : ''} href={href('/shop')}>All</a>
          {categories.map((c) => (
            <a key={c.name} className={category === c.name ? 'on' : ''} href={href(`/shop?category=${encodeURIComponent(c.name)}`)}>{c.name}</a>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
          <option value="default">Sort: Recommended</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>
      {list.length ? (
        <div className="grid">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      ) : (
        <div className="empty"><p>Nothing here yet.</p><a className="btn" href={href('/shop')}>See everything</a></div>
      )}
    </div>
  )
}
