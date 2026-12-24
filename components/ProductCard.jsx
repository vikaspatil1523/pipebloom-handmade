import { Heart, ShoppingBag } from 'lucide-react'
import OrderButtons, { ColourSelect } from './OrderButtons.jsx'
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
        {!sold && (
          <button className="quick-cart" onClick={() => addToCart(product.id)} aria-label={`Add to cart: ${product.name}`}>
            <ShoppingBag size={17} />
          </button>
        )}
      </div>
      <div className="card-body">
        <h3><a href={href(`/product/${product.id}`)}>{product.name}</a></h3>
        <p className="price">
          <strong className={price == null ? 'ask' : ''}>{money(price)}</strong>
          {product.discountPrice != null && <del>{money(product.price)}</del>}
        </p>
        {!sold && <ColourSelect product={product} />}
        <OrderButtons product={product} small />
        <a className="text-btn card-more" href={href(`/product/${product.id}`)}>View Details</a>
      </div>
    </article>
  )
}
