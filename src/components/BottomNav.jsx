import { Heart, Home, LayoutGrid, MessageCircle, ShoppingBag } from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'
import { href } from '../utils/router.js'

export default function BottomNav({ path }) {
  const { count, setCartOpen } = useStore()
  const item = (to, label, Icon) => (
    <a href={href(to)} className={path === to ? 'active' : ''}><Icon size={21} />{label}</a>
  )
  return (
    <nav className="bottom-nav" aria-label="Quick links">
      {item('/', 'Home', Home)}
      {item('/shop', 'Shop', LayoutGrid)}
      <button className="fab" onClick={() => setCartOpen(true)} aria-label={`Cart, ${count} items`}>
        <ShoppingBag size={23} />{count > 0 && <i>{count}</i>}
      </button>
      {item('/wishlist', 'Wishlist', Heart)}
      {item('/contact', 'Contact', MessageCircle)}
    </nav>
  )
}
