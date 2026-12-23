import { useEffect, useState } from 'react'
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
import Checkout from './pages/Checkout.jsx'
import Wishlist from './pages/Wishlist.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import NotFound from './pages/NotFound.jsx'
import { useRoute } from './utils/router.js'
import { useStore } from './context/StoreContext.jsx'
import { storeConfig, fullName } from './data/storeConfig.js'

export default function App() {
  const { path, query } = useRoute()
  const { toast } = useStore()
  const [search, setSearch] = useState(false)

  useEffect(() => {
    const title = { '/shop': 'Shop', '/new-arrivals': 'New Arrivals', '/cart': 'Your order', '/wishlist': 'Wishlist', '/about': 'About', '/contact': 'Contact' }[path]
    document.title = title ? `${title} | ${fullName}` : `${fullName} | ${storeConfig.category}`
  }, [path])

  const pages = { '/': <Home />, '/shop': <Shop query={query} />, '/new-arrivals': <NewArrivals />, '/cart': <Checkout />, '/wishlist': <Wishlist />, '/about': <About />, '/contact': <Contact /> }
  const productId = path.match(/^\/product\/([^/]+)$/)?.[1]

  return (
    <>
      <AnnouncementBar />
      <Header path={path} onSearch={() => setSearch(true)} />
      <main key={path} className="page-enter">
        {productId ? <Product id={productId} /> : pages[path] || <NotFound />}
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
