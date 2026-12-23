import { Heart, ShoppingBag } from 'lucide-react'
import { fullName } from '../data/storeConfig.js'
import SmartImage from './SmartImage.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { money, priceOf } from '../utils/format.js'
import { href } from '../utils/router.js'

export default function ProductCard({ product }) {
  const { addToCart, wishlist, toggleWish } = useStore()
  const liked = wishlist.includes(product.id)
  return (
    <article className={`card ${product.inStock ? '' : 'sold'}`}>
      <div className="card-media">
        <a href={href(`/product/${product.id}`)} aria-label={product.name}>
          <SmartImage src={product.image} alt={`${product.name} by ${fullName}`} />
          {product.gallery?.[0] && <SmartImage src={product.gallery[0]} className="alt-shot" />}
        </a>
        {!product.inStock && <span className="badge">Sold out</span>}
        <button
          className={`wish ${liked ? 'on' : ''}`}
          onClick={() => toggleWish(product.id)}
          aria-pressed={liked}
          aria-label={`${liked ? 'Remove from' : 'Add to'} wishlist: ${product.name}`}
        >
          <Heart size={17} fill={liked ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="card-body">
        <h3><a href={href(`/product/${product.id}`)}>{product.name}</a></h3>
        <div className="card-row">
          <p className="price">
            <strong>{money(priceOf(product))}</strong>
            {product.discountPrice != null && <del>{money(product.price)}</del>}
          </p>
          <button className="btn small" disabled={!product.inStock} onClick={() => addToCart(product.id)}>
            <ShoppingBag size={14} /> {product.inStock ? 'Add to Cart' : 'Sold out'}
          </button>
        </div>
      </div>
    </article>
  )
}
