import { useState } from 'react'
import { ChevronDown, Heart, Menu, Search, ShoppingBag, X } from 'lucide-react'
import Logo from './Logo.jsx'
import Panel from './Panel.jsx'
import { PRINT_CATEGORIES } from '../data/print.js'
import { categories } from '../data/catalog.js'
import { useStore } from '../context/StoreContext.jsx'
import { href } from '../utils/router.js'

const categoryLink = (name) => href(`/shop?category=${encodeURIComponent(name)}`)

export default function Header({ path, onSearch }) {
  const { count, wishlist, setCartOpen } = useStore()
  const [menu, setMenu] = useState(false)
  const link = (to, label) => (
    <a href={href(to)} className={path === to ? 'active' : ''}>{label}</a>
  )
  return (
    <header className="header">
      <button className="icon menu-btn" onClick={() => setMenu(true)} aria-label="Open menu"><Menu size={23} /></button>
      <nav className="nav left" aria-label="Main">
        {link('/', 'Home')}
        {link('/shop', 'Shop')}
        <div className="dropdown">
          <button type="button">Collections <ChevronDown size={14} /></button>
          <div>{categories.map((c) => <a key={c.name} href={categoryLink(c.name)}>{c.name}</a>)}</div>
        </div>
        <div className="dropdown">
          <button type="button" className={path.startsWith('/print') ? 'active' : ''} onClick={() => { window.location.hash = '/print' }}>Print <ChevronDown size={14} /></button>
          <div>
            <a href={href('/print')}>All print services</a>
            {PRINT_CATEGORIES.map((c) => <a key={c.slug} href={href(`/print/${c.slug}`)}>{c.name}</a>)}
          </div>
        </div>
      </nav>
      <Logo />
      <div className="header-right">
        <nav className="nav" aria-label="More">
          {link('/about', 'About')}
          {link('/contact', 'Contact')}
        </nav>
        <button className="icon" onClick={onSearch} aria-label="Search"><Search size={21} /></button>
        <a className="icon wish-link" href={href('/wishlist')} aria-label={`Wishlist, ${wishlist.length} items`}>
          <Heart size={21} />{wishlist.length > 0 && <i>{wishlist.length}</i>}
        </a>
        <button className="icon" onClick={() => setCartOpen(true)} aria-label={`Cart, ${count} items`}>
          <ShoppingBag size={21} /><i>{count}</i>
        </button>
      </div>

      <Panel open={menu} onClose={() => setMenu(false)} side="left" label="Menu">
        <div className="panel-head"><Logo /><button className="icon" onClick={() => setMenu(false)} aria-label="Close menu"><X /></button></div>
        <nav className="mobile-nav" onClick={(e) => e.target.closest('a') && setMenu(false)}>
          <a href={href('/')}>Home</a>
          <a href={href('/shop')}>Shop all</a>
          <span>Collections</span>
          {categories.map((c) => <a key={c.name} className="sub" href={categoryLink(c.name)}>{c.name}</a>)}
          <details className="print-menu">
            <summary>Print <ChevronDown size={16} /></summary>
            <a className="sub" href={href('/print')}>All print services</a>
            {PRINT_CATEGORIES.map((c) => <a key={c.slug} className="sub" href={href(`/print/${c.slug}`)}>{c.name}</a>)}
          </details>
          <a href={href('/about')}>About</a>
          <a href={href('/contact')}>Contact</a>
        </nav>
      </Panel>
    </header>
  )
}
