import { Instagram, Mail } from 'lucide-react'
import Logo from './Logo.jsx'
import { categories } from '../data/products.js'
import { storeConfig } from '../data/storeConfig.js'
import { href } from '../utils/router.js'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <Logo />
          <p>{storeConfig.tagline}</p>
          <div className="socials">
            <a href={storeConfig.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={18} /></a>
            <a href={`mailto:${storeConfig.contactEmail}`} aria-label="Email"><Mail size={18} /></a>
          </div>
        </div>
        <div>
          <h4>Collections</h4>
          {categories.map((c) => <a key={c.name} href={href(`/shop?category=${encodeURIComponent(c.name)}`)}>{c.name}</a>)}
        </div>
        <div>
          <h4>Explore</h4>
          <a href={href('/shop')}>Shop all</a>
          <a href={href('/about')}>Our story</a>
          <a href={href('/wishlist')}>Wishlist</a>
          <a href={href('/cart')}>Your order</a>
        </div>
        <div>
          <h4>Say hello</h4>
          <a href={href('/contact')}>Contact us</a>
          <a href={`mailto:${storeConfig.contactEmail}`}>{storeConfig.contactEmail}</a>
          <p>Orders are confirmed on WhatsApp.</p>
        </div>
      </div>
      <p className="copyright">© {new Date().getFullYear()} {storeConfig.brandName} {storeConfig.brandSubline}. Made with love.</p>
    </footer>
  )
}
