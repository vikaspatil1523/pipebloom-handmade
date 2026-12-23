import { useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, ShoppingBag, Menu, X, Plus, Minus, Instagram, Heart, Flower2, Truck, Gift, Sparkles } from 'lucide-react'
import { products, categories } from './data/products'
import { siteConfig } from './data/siteConfig'

const money = value => new Intl.NumberFormat(siteConfig.currencyLocale, {
  style: 'currency', currency: siteConfig.currency, maximumFractionDigits: 0
}).format(value)

function App() {
  const [cart, setCart] = useState([])
  const [activeCategory, setActiveCategory] = useState('All')
  const [cartOpen, setCartOpen] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [toast, setToast] = useState('')

  const filtered = useMemo(() => activeCategory === 'All'
    ? products : products.filter(p => p.category === activeCategory), [activeCategory])
  const count = cart.reduce((sum, item) => sum + item.qty, 0)
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0)

  const addToCart = product => {
    setCart(current => {
      const found = current.find(item => item.id === product.id)
      return found
        ? current.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item)
        : [...current, { ...product, qty: 1 }]
    })
    setToast(`${product.name} added to your bag`)
    window.setTimeout(() => setToast(''), 2300)
  }

  const changeQty = (id, delta) => setCart(current => current
    .map(item => item.id === id ? { ...item, qty: item.qty + delta } : item)
    .filter(item => item.qty > 0))

  const orderOnWhatsApp = (items = cart) => {
    if (!items.length) return
    const lines = items.map(item => `• ${item.name} × ${item.qty} — ${money(item.price * item.qty)}`).join('\n')
    const amount = items.reduce((sum, item) => sum + item.price * item.qty, 0)
    const message = `Hello ${siteConfig.brand}! I'd like to place an order:\n\n${lines}\n\nTotal: ${money(amount)}\n\nPlease share availability and delivery details.`
    window.open(`https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')
  }

  const quickOrder = product => orderOnWhatsApp([{ ...product, qty: 1 }])

  return (
    <div className="site-shell">
      <div className="announcement">{siteConfig.announcement}<span>✳</span></div>
      <header className="header">
        <button className="icon-btn mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Open menu">{mobileMenu ? <X/> : <Menu/>}</button>
        <a className="wordmark" href="#home" aria-label="Pipebloom home"><span className="wordmark-icon"><Flower2 size={23}/></span>{siteConfig.brand}<small>HANDMADE</small></a>
        <nav className={mobileMenu ? 'nav nav-open' : 'nav'}>
          <a href="#shop" onClick={() => setMobileMenu(false)}>Shop all</a>
          <a href="#story" onClick={() => setMobileMenu(false)}>Our story</a>
          <a href="#process" onClick={() => setMobileMenu(false)}>The little details</a>
          <a href="#contact" onClick={() => setMobileMenu(false)}>Contact</a>
        </nav>
        <button className="bag-button" onClick={() => setCartOpen(true)} aria-label="Open shopping bag">
          <ShoppingBag size={19}/><span>Bag</span><b>{count}</b>
        </button>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line"/>{siteConfig.heroEyebrow}</p>
            <h1>{siteConfig.heroTitle.split('\\n').map((line, i) => <span key={i}>{line}{i === 0 && <br/>}</span>)}</h1>
            <p className="hero-description">{siteConfig.heroDescription}</p>
            <div className="hero-actions">
              <a className="button button-dark" href="#shop">Explore the blooms <ArrowUpRight size={17}/></a>
              <a className="text-link" href="#story">A little about us <ArrowRight size={16}/></a>
            </div>
            <div className="hero-note"><span className="note-flower">✳</span><span>Made slowly.<br/><strong>Loved for longer.</strong></span></div>
          </div>
          <div className="hero-visual">
            <img src={siteConfig.heroImage} alt="A thoughtfully arranged floral bouquet" />
            <div className="image-stamp"><span>MADE BY HAND</span><Flower2 size={27}/><span>MADE WITH HEART</span></div>
            <div className="hero-caption">A bloom for every kind of feeling.</div>
          </div>
          <div className="hero-side-label">THE ART OF GIVING A LITTLE JOY — EST. 2026</div>
        </section>

        <section className="ticker" aria-label="Brand promise"><span>NOT JUST FLOWERS</span><i>✳</i><span>HANDMADE HAPPINESS</span><i>✳</i><span>MADE TO MAKE YOU SMILE</span><i>✳</i><span>NOT JUST FLOWERS</span></section>

        <section className="shop-section section-pad" id="shop">
          <div className="section-heading">
            <div><p className="eyebrow">A FEW FAVOURITE THINGS</p><h2>Find your <em>forever bloom.</em></h2></div>
            <p>Little pieces of joy, carefully made and ready to find their person.</p>
          </div>
          <div className="shop-toolbar">
            <div className="filters">{categories.map(category => <button key={category} className={activeCategory === category ? 'filter active' : 'filter'} onClick={() => setActiveCategory(category)}>{category}</button>)}</div>
            <span className="result-count">{filtered.length} LITTLE FINDS</span>
          </div>
          <div className="product-grid">
            {filtered.map((product, index) => <article className="product-card" key={product.id}>
              <div className="product-image-wrap">
                <img src={product.image} alt={product.name} style={{objectPosition: product.imagePosition || 'center'}} loading="lazy"/>
                <span className="product-tag">{product.tag}</span>
                <button className="quick-add" onClick={() => addToCart(product)} aria-label={`Add ${product.name} to bag`}><Plus size={19}/></button>
                <button className="quick-order" onClick={() => quickOrder(product)}>ORDER ON WHATSAPP <ArrowUpRight size={14}/></button>
              </div>
              <div className="product-info"><div><p className="product-category">{product.category}</p><h3>{product.name}</h3></div><strong>{money(product.price)}</strong></div>
              {product.oldPrice && <p className="old-price">{money(product.oldPrice)}</p>}
              <p className="product-description">{product.description}</p>
            </article>)}
          </div>
          <p className="catalogue-note">Every bloom is handmade. Small variations make each piece yours.</p>
        </section>

        <section className="story-section" id="story">
          <div className="story-image"><img src="https://images.unsplash.com/photo-1455659817273-f96807779a8a?auto=format&fit=crop&w=1200&q=85" alt="A handmade floral arrangement in a calm studio" loading="lazy"/><span className="story-image-label">A LITTLE JOY, MADE BY HAND</span></div>
          <div className="story-copy"><p className="eyebrow">HELLO, FLOWER PERSON</p><h2>Made with patience.<br/><em>Given with love.</em></h2><p>At Pipebloom, we believe the best gifts feel personal. Each piece is made with care, a little imagination and plenty of heart — so you can give someone something that feels like them.</p><a href="#contact" className="underlined-link">Get to know us <ArrowUpRight size={16}/></a><div className="story-doodle">✳</div></div>
        </section>

        <section className="values-section section-pad" id="process">
          <div className="values-title"><p className="eyebrow">THE PIPEBLOOM PROMISE</p><h2>It's the little things<br/>that make it <em>special.</em></h2></div>
          <div className="values-grid">
            <div className="value-item"><span><Heart/></span><h3>Made with heart</h3><p>Every detail is thoughtfully handmade, never mass-produced.</p></div>
            <div className="value-item"><span><Gift/></span><h3>Gift-ready goodness</h3><p>Beautiful little surprises, ready to make someone's day.</p></div>
            <div className="value-item"><span><Truck/></span><h3>Sent with care</h3><p>We pack every order with care so it arrives ready to delight.</p></div>
          </div>
        </section>

        <section className="closing-cta">
          <div className="closing-flower">✳</div><p className="eyebrow">A LITTLE SOMETHING FOR SOMEONE</p><h2>Make someone's day<br/><em>a little more lovely.</em></h2><a className="button button-light" href="#shop">Shop the collection <ArrowUpRight size={17}/></a>
        </section>
      </main>

      <footer className="footer" id="contact">
        <div className="footer-main"><div><a className="wordmark footer-logo" href="#home"><span className="wordmark-icon"><Flower2 size={23}/></span>{siteConfig.brand}<small>HANDMADE</small></a><p>Little blooms, lasting joy.<br/>Handmade with a whole lot of heart.</p></div><div className="footer-links"><div><h4>EXPLORE</h4><a href="#shop">Shop all</a><a href="#story">Our story</a><a href="#process">Our promise</a></div><div><h4>SAY HELLO</h4><a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a><a href={siteConfig.instagramUrl} target="_blank" rel="noreferrer"><Instagram size={14}/> Instagram</a><button onClick={() => orderOnWhatsApp([{id:0,name:'General enquiry',price:0,qty:1}])}>WhatsApp us <ArrowUpRight size={14}/></button></div></div></div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} {siteConfig.brand} Handmade. Made with love.</span><span>SMALL BATCHES · BIG FEELINGS</span></div>
      </footer>

      {cartOpen && <div className="overlay" onMouseDown={e => {if (e.target === e.currentTarget) setCartOpen(false)}}><aside className="cart-drawer">
        <div className="drawer-head"><div><p className="eyebrow">YOUR LITTLE FINDS</p><h2>Your bag <span>({count})</span></h2></div><button className="icon-btn" onClick={() => setCartOpen(false)} aria-label="Close bag"><X/></button></div>
        {cart.length === 0 ? <div className="empty-cart"><Flower2 size={40}/><h3>Your bag is waiting to bloom.</h3><p>Add a handmade favourite and it'll show up here.</p><button className="button button-dark" onClick={() => setCartOpen(false)}>Explore the shop</button></div> : <>
          <div className="cart-items">{cart.map(item => <div className="cart-item" key={item.id}><img src={item.image} alt={item.name}/><div className="cart-item-info"><h3>{item.name}</h3><p>{money(item.price)}</p><div className="quantity"><button onClick={() => changeQty(item.id,-1)} aria-label="Decrease quantity"><Minus size={13}/></button><span>{item.qty}</span><button onClick={() => changeQty(item.id,1)} aria-label="Increase quantity"><Plus size={13}/></button></div></div><strong>{money(item.price * item.qty)}</strong></div>)}</div>
          <div className="cart-total"><span>Subtotal</span><strong>{money(total)}</strong></div><p className="cart-small">Shipping and final details can be confirmed on WhatsApp.</p><button className="button button-dark checkout-button" onClick={() => orderOnWhatsApp()}>Continue to checkout <ArrowUpRight size={17}/></button><button className="continue-link" onClick={() => setCartOpen(false)}>Continue shopping</button>
        </>}
      </aside></div>}
      {toast && <div className="toast"><Sparkles size={16}/>{toast}</div>}
    </div>
  )
}

export default App
