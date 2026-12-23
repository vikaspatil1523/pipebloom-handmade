import { useState } from 'react'
import ProductCard from './ProductCard.jsx'

export const PAGE_SIZE = 12

export default function ProductGrid({ products }) {
  const [shown, setShown] = useState(PAGE_SIZE)
  return (
    <>
      <div className="grid">{products.slice(0, shown).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      {products.length > shown && (
        <p className="more"><button className="btn outline" onClick={() => setShown(shown + PAGE_SIZE)}>Load More</button></p>
      )}
    </>
  )
}
