import { Heart } from 'lucide-react'
import SmartImage from './SmartImage.jsx'
import { fullName } from '../data/storeConfig.js'
import { useStore } from '../context/StoreContext.jsx'
import { money, priceOf } from '../utils/format.js'
import { href } from '../utils/router.js'

export default function ProductCard({ product }) {
  const { addToCart, wishlist, toggleWish } = useStore()
  const liked = wishlist.includes(product.id)
  const sold = product.inStock === false
  const price = priceOf(product)
  return (
    <article className={`card ${sold ? 'sold' : ''}`}>
      <div className="card-media">
        <a href={href(`/product/${product.id}`)} aria-label={product.name}>
          <SmartImage src={product.image} alt={`${product.name} by ${fullName}`} position={product.imagePosition} />
        </a>
        {sold && <span className="badge">Sold out</span>}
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
        <p className="price">
          <strong className={price == null ? 'ask' : ''}>{money(price)}</strong>
          {product.discountPrice != null && <del>{money(product.price)}</del>}
        </p>
        <div className="card-buy">
          <button type="button" className="btn small outline block" disabled={sold} onClick={() => addToCart(product.id)}>Add to Cart</button>
          {sold
            ? <button type="button" className="btn small block" disabled>Sold out</button>
            : <a className="btn small block" href={href(`/product/${product.id}`)}>Buy Now</a>}
        </div>
      </div>
    </article>
  )
}
