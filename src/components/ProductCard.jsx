import { Heart, MessageCircle, ShoppingBag } from 'lucide-react'
import SmartImage from './SmartImage.jsx'
import { fullName } from '../data/storeConfig.js'
import { useStore } from '../context/StoreContext.jsx'
import { money, priceOf } from '../utils/format.js'
import { href } from '../utils/router.js'
import { openWhatsApp, productMessage } from '../utils/whatsapp.js'

export default function ProductCard({ product }) {
  const { addToCart, wishlist, toggleWish, notify } = useStore()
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
        <div className="card-actions">
          <a className="btn small outline" href={href(`/product/${product.id}`)}>View Details</a>
          <button className="btn small" disabled={sold}
            onClick={() => openWhatsApp(productMessage(product)) || notify('WhatsApp ordering is not set up yet.')}>
            <MessageCircle size={14} /> Order on WhatsApp
          </button>
        </div>
      </div>
    </article>
  )
}
