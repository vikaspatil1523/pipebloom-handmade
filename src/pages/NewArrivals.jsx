import ProductGrid from '../components/ProductGrid.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { products } from '../data/products.js'
import { href } from '../utils/router.js'

export default function NewArrivals() {
  const list = products.filter((p) => p.isNewArrival)
  return (
    <div className="section page">
      <SectionHeading as="h1" title="New Arrivals" subtitle="Fresh designs, crafted with love" />
      {list.length ? <ProductGrid products={list} /> : (
        <div className="empty"><p>New designs are on the way.</p><a className="btn" href={href('/shop')}>Shop all</a></div>
      )}
    </div>
  )
}
