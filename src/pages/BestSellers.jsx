import ProductGrid from '../components/ProductGrid.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { collection } from '../data/catalog.js'
import { href } from '../utils/router.js'

export default function BestSellers() {
  const list = collection('isBestSeller')
  return (
    <div className="section page">
      <SectionHeading as="h1" title="Best Sellers" subtitle="Handmade floral gifts for every occasion" />
      {list.length ? <ProductGrid products={list} /> : (
        <div className="empty"><p>Our favourites will appear here soon.</p><a className="btn" href={href('/shop')}>Shop all</a></div>
      )}
    </div>
  )
}
