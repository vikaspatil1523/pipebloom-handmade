import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import AnnouncementBar from './components/AnnouncementBar.jsx'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import BottomNav from './components/BottomNav.jsx'
import FloatingWhatsApp from './components/FloatingWhatsApp.jsx'
import NewArrivals from './pages/NewArrivals.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import SearchOverlay from './components/SearchOverlay.jsx'
import Home from './pages/Home.jsx'
import Shop from './pages/Shop.jsx'
import Product from './pages/Product.jsx'
import Print from './pages/Print.jsx'
import PrintOrder from './pages/PrintOrder.jsx'
import Cart from './pages/Cart.jsx'
import Order from './pages/Order.jsx'
import Policy from './pages/Policy.jsx'
import Checkout from './pages/Checkout.jsx'
import Wishlist from './pages/Wishlist.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import NotFound from './pages/NotFound.jsx'
import Pay from './pages/Pay.jsx'
import Track from './pages/Track.jsx'
import BestSellers from './pages/BestSellers.jsx'
import { useCatalog } from './data/catalog.js'
import { useRoute } from './utils/router.js'
import { useStore } from './context/StoreContext.jsx'
import { storeConfig, fullName } from './data/storeConfig.js'

// The admin panel is downloaded only when someone opens it.
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))
// Password-reset emails return with tokens in the address; send those to the admin panel.
const fromAuthEmail = /^#(access_token|error)=/.test(window.location.hash)

export default function App() {
  const { path, query } = useRoute()
  const { toast } = useStore()
  const [search, setSearch] = useState(false)
  const { ready, version } = useCatalog()
  // The sign-in library clears the tokens from the address, so stay in the admin
  // panel until it has moved to one of its own pages.
  const authReturn = useRef(fromAuthEmail)
  const adminPath = path === '/admin' || path.startsWith('/admin/')
  if (adminPath) authReturn.current = false
  const admin = adminPath || authReturn.current

  useEffect(() => {
    const title = { '/shop': 'Shop', '/best-sellers': 'Best Sellers', '/new-arrivals': 'New Arrivals', '/cart': 'Your cart', '/checkout': 'Checkout', '/print': 'Print Services', '/order': 'Your order', '/wishlist': 'Wishlist', '/about': 'About', '/contact': 'Contact', '/pay': 'Pay by UPI', '/track': 'Track your order' }[path]
    document.title = title ? `${title} | ${fullName}` : `${fullName} | ${storeConfig.category}`
    if (admin) document.title = 'Admin | ' + fullName
  }, [path, version, admin])

  const pages = { '/': <Home />, '/shop': <Shop query={query} />, '/new-arrivals': <NewArrivals />, '/best-sellers': <BestSellers />, '/pay': <Pay />, '/track': <Track key={query.get('order') || ''} order={(query.get('order') || '').trim().toUpperCase()} />, '/cart': <Cart />, '/checkout': <Checkout key={query.get('buy') ? 'buy' : 'cart'} buy={query.get('buy') === '1'} />, '/print': <Print />, '/order': <Order />, '/wishlist': <Wishlist />, '/about': <About />, '/contact': <Contact /> }
  const productId = path.match(/^\/product\/([^/]+)$/)?.[1]

  const policy = path.match(/^\/policy\/([a-z]+)$/)?.[1]

  const printBulk = path === '/print/bulk'
  const printForm = path.match(/^\/print\/([a-z-]+)\/order$/)?.[1]
  const printCategory = !printBulk && path.match(/^\/print\/([a-z-]+)$/)?.[1]
  const printPage = printBulk ? <PrintOrder key="bulk" category="bulk" />
    : printForm ? <PrintOrder key={printForm} category={printForm} productId={query.get('product')} />
    : printCategory ? <Print /> : null

  if (admin)
    return (
      <Suspense fallback={<p className="loading">Opening admin…</p>}>
        <AdminApp path={path} />
      </Suspense>
    )
  if (!ready) return <p className="loading">Gathering blooms…</p>

  return (
    <>
      <AnnouncementBar />
      <Header path={path} onSearch={() => setSearch(true)} />
      <main key={path} className="page-enter">
        {productId ? <Product id={productId} /> : policy ? <Policy id={policy} /> : printPage || pages[path] || <NotFound />}
      </main>
      <Footer />
      <BottomNav path={path} />
      <FloatingWhatsApp />
      <CartDrawer />
      <SearchOverlay open={search} onClose={() => setSearch(false)} />
      <div className="toast" role="status">{toast}</div>
    </>
  )
}
