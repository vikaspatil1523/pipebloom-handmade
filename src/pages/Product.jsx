import { useState } from 'react'
import { Heart, ShoppingBag } from 'lucide-react'
import OrderButtons, { ColourSwatches } from '../components/OrderButtons.jsx'
import { colourOf, setOption, useOptions } from '../utils/options.js'
import { fullName } from '../data/storeConfig.js'
import SmartImage from '../components/SmartImage.jsx'
import Carousel from '../components/Carousel.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { Quantity } from '../components/CartLines.jsx'
import NotFound from './NotFound.jsx'
import { products } from '../data/catalog.js'
import { findProduct, useStore } from '../context/StoreContext.jsx'
import { money, priceOf } from '../utils/format.js'
import { href } from '../utils/router.js'

export default function Product({ id }) {
  const product = findProduct(id)
  const { addToCart, wishlist, toggleWish } = useStore()
  const options = useOptions()
  const [shot, setShot] = useState(0)
  const [qty, setQty] = useState(1)
  const [zoom, setZoom] = useState(null)
  if (!product) return <NotFound />

  const colour = colourOf(options, product)
  const colourPhoto = product.colours?.find((c) => c.name === colour)?.image
  const images = [...new Set([...(colourPhoto ? [colourPhoto] : []), product.image, ...(product.gallery || [])])]
  const related = products.filter((p) => p.id !== id).sort((a, b) => (b.category === product.category) - (a.category === product.category)).slice(0, 6)
  const liked = wishlist.includes(id)
  // Mouse: zoom follows the pointer. Touch: tap to zoom, tap again to reset.
  const point = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    return `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`
  }

  return (
    <div className="section page">
      <p className="crumbs"><a href={href('/')}>Home</a> / <a href={href(`/shop?category=${encodeURIComponent(product.category)}`)}>{product.category}</a> / {product.name}</p>
      <div className="product">
        <div className="gallery">
          <div className={`stage ${zoom ? 'zoomed' : ''}`} style={{ '--origin': zoom || 'center' }}
            onPointerMove={(e) => e.pointerType === 'mouse' && setZoom(point(e))}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setZoom(null)}
            onPointerUp={(e) => e.pointerType !== 'mouse' && setZoom(zoom ? null : point(e))}>
            <SmartImage key={images[shot] || images[0]} src={images[shot] || images[0]} alt={`${product.name} by ${fullName}`} position={product.imagePosition} eager />
          </div>
          {images.length > 1 && (
            <div className="thumbs">
              {images.map((src, n) => (
                <button key={src} className={n === shot ? 'on' : ''} onClick={() => { setShot(n); setZoom(null) }} aria-label={`Photo ${n + 1}`}><SmartImage src={src} /></button>
              ))}
            </div>
          )}
        </div>
        <div className="details">
          <p className="kicker">{product.category}</p>
          <h1>{product.name}</h1>
          <p className="price big">
            <strong>{money(priceOf(product))}</strong>
            {product.discountPrice != null && (<><del>{money(product.price)}</del><em>{Math.round((1 - product.discountPrice / product.price) * 100)}% off</em></>)}
          </p>
          <p>{product.description}</p>
          <p className={`stock ${product.inStock === false ? 'out' : ''}`}>
            {product.inStock === false ? 'Sold out' : product.inStock ? 'In stock' : 'Availability confirmed on WhatsApp'}
          </p>
          {product.inStock !== false && (
            <div className="choose" onClick={(e) => e.target.closest('.swatches button') && setShot(0)}>
              <ColourSwatches product={product} />
              <label className="custom-pick">Customisation (optional)
                <textarea rows={2} maxLength={300} value={options[id]?.custom || ''} placeholder="Ribbon, message card, wrapping…" onChange={(e) => setOption(id, 'custom', e.target.value)} />
              </label>
              <div className="buy">
                <Quantity value={qty} min={1} onChange={setQty} />
                <button className="btn large outline" onClick={() => addToCart(id, qty)}><ShoppingBag size={17} /> Add to Cart</button>
              </div>
              <OrderButtons product={product} qty={qty} />
            </div>
          )}
          <button className="text-btn wish-text" onClick={() => toggleWish(id)}>
            <Heart size={16} fill={liked ? 'currentColor' : 'none'} /> {liked ? 'Saved to wishlist' : 'Add to wishlist'}
          </button>
          {product.instagramUrl && <p><a className="view-all" href={product.instagramUrl} target="_blank" rel="noreferrer">See this on Instagram</a></p>}
          <p className="muted">Handmade, so small variations in shape and shade are natural.</p>
        </div>
      </div>
      <div className="related">
        <SectionHeading title="You may also love" />
        <Carousel products={related} label="Related products" />
      </div>
    </div>
  )
}
