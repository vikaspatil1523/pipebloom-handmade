import ProductCard from '../components/ProductCard.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { findProduct, useStore } from '../context/StoreContext.jsx'
import { href } from '../utils/router.js'

export default function Wishlist() {
  const { wishlist } = useStore()
  return (
    <div className="section page">
      <SectionHeading as="h1" title="Your Wishlist" subtitle="Saved on this device" />
      {wishlist.length ? (
        <div className="grid">{wishlist.map((id) => <ProductCard key={id} product={findProduct(id)} />)}</div>
      ) : (
        <div className="empty"><p>Tap the heart on any bloom to save it here.</p><a className="btn" href={href('/shop')}>Browse blooms</a></div>
      )}
    </div>
  )
}
