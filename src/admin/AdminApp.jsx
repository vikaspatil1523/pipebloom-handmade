import { useCallback, useEffect, useState } from 'react'
import { Award, ExternalLink, FolderTree, Images, LayoutDashboard, LogOut, Menu, Package, PlusCircle, Settings, Sparkles, UserRound, Palette, Printer, ClipboardList, Truck, IndianRupee, QrCode } from 'lucide-react'
import { db, isRecovery, linkError } from './supabase.js'
import { loadCatalog } from '../data/catalog.js'
import { loadAll } from './api.js'
import { href, navigate } from '../utils/router.js'
import { asset } from '../utils/format.js'
import { AuthScreen, ResetPassword } from './pages/Auth.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Products from './pages/Products.jsx'
import ProductForm from './pages/ProductForm.jsx'
import Categories from './pages/Categories.jsx'
import Library from './pages/Library.jsx'
import Collection from './pages/Collection.jsx'
import StoreSettings from './pages/StoreSettings.jsx'
import Profile from './pages/Profile.jsx'
import Colours from './pages/Colours.jsx'
import PrintProducts from './pages/PrintProducts.jsx'
import PrintOrders from './pages/PrintOrders.jsx'
import DeliverySettings from './pages/DeliverySettings.jsx'
import Payments from './pages/Payments.jsx'
import PaymentSettings from './pages/PaymentSettings.jsx'
import './admin.css'

const MENU = [
  ['/admin', 'Dashboard', LayoutDashboard],
  ['/admin/payments', 'Payment Verification', IndianRupee],
  ['/admin/products', 'Handmade Products', Package],
  ['/admin/products/new', 'Add Product', PlusCircle],
  ['/admin/colours', 'Bouquet Colour Variants', Palette],
  ['/admin/print-products', 'Print Products', Printer],
  ['/admin/print-orders', 'Print Orders', ClipboardList],
  ['/admin/delivery', 'Delivery Settings', Truck],
  ['/admin/categories', 'Categories', FolderTree],
  ['/admin/images', 'Image Library', Images],
  ['/admin/best-sellers', 'Best Sellers', Award],
  ['/admin/new-arrivals', 'New Arrivals', Sparkles],
  ['/admin/settings', 'Store Settings', Settings],
  ['/admin/payment-settings', 'Payment Settings', QrCode],
  ['/admin/profile', 'Admin Profile', UserRound],
]

export default function AdminApp({ path }) {
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [admin, setAdmin] = useState(undefined)
  const [recovering, setRecovering] = useState(isRecovery)
  const [notice, setNotice] = useState(linkError || '')

  useEffect(() => {
    document.title = 'Admin | Pipebloom Creations'
    const robots = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' })
    document.head.append(robots)
    // Leaving the admin panel refreshes the shop with your changes.
    return () => { robots.remove(); loadCatalog() }
  }, [])

  useEffect(() => {
    if (!db) return
    db.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = db.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // The database decides who is an admin. This only chooses which screen to show;
  // the security rules block everyone else even if this were bypassed.
  const userId = session?.user.id
  useEffect(() => {
    if (!userId) { setAdmin(undefined); return }
    let live = true
    db.from('admin_users').select('*').eq('user_id', userId).maybeSingle().then(async ({ data, error }) => {
      if (!live) return
      if (data) return setAdmin(data)
      setNotice(error ? 'Could not check admin access. Please try again.' : 'This account is not authorised as an admin.')
      await db.auth.signOut()
    })
    return () => { live = false }
  }, [userId])

  // Redirects: signed-out visitors go to the login page.
  useEffect(() => {
    if (!db || session === undefined) return
    if (recovering && session) { if (path !== '/admin/reset') navigate('/admin/reset') }
    else if (!session && path !== '/admin/login') navigate('/admin/login')
    else if (session && admin && (path === '/admin/login' || path === '/admin/reset' || !path.startsWith('/admin'))) navigate('/admin')
  }, [session, admin, path, recovering])

  if (!db)
    return (
      <div className="a-auth"><div className="a-card">
        <h1>Admin not connected yet</h1>
        <p>Add your Supabase address and publishable key to GitHub, then run the deployment again. The steps are in <b>ADMIN_SETUP.md</b>.</p>
        <a className="btn" href={href('/')}>Back to the shop</a>
      </div></div>
    )
  if (session === undefined) return <p className="loading">Checking your sign-in…</p>
  if (!session) return <AuthScreen notice={notice} clearNotice={() => setNotice('')} />
  if (recovering) return <ResetPassword onDone={() => { setRecovering(false); navigate('/admin') }} />
  if (!admin) return <p className="loading">Checking admin access…</p>
  return <Panel path={path} admin={admin} setAdmin={setAdmin} />
}

function Panel({ path, admin, setAdmin }) {
  const [data, setData] = useState(null)
  const [failure, setFailure] = useState('')
  const [message, setMessage] = useState(null)
  const [open, setOpen] = useState(false)

  const reload = useCallback(async () => {
    try { setData(await loadAll()); setFailure('') }
    catch (e) { setFailure(e.message) }
  }, [])
  useEffect(() => { reload() }, [reload])
  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    if (!message || message.error) return
    const t = setTimeout(() => setMessage(null), 4000)
    return () => clearTimeout(t)
  }, [message])

  const say = useCallback((text) => setMessage({ text }), [])
  const fail = useCallback((text) => setMessage({ text, error: true }), [])
  // Runs a change, reports the result and refreshes the lists.
  const run = useCallback(async (work, done) => {
    try { await work(); if (done) say(done); return true }
    catch (e) { fail(e.message); return false }
    finally { await reload() }
  }, [reload, say, fail])

  const shared = { data, reload, run, say, fail }
  const editId = path.match(/^\/admin\/products\/([0-9a-f-]{36})$/)?.[1]
  const screen = () => {
    if (editId) return <ProductForm key={editId} id={editId} {...shared} />
    switch (path) {
      case '/admin/colours': return <Colours {...shared} />
      case '/admin/print-products': return <PrintProducts {...shared} />
      case '/admin/print-orders': return <PrintOrders {...shared} />
      case '/admin/delivery': return <DeliverySettings {...shared} />
      case '/admin/payments': return <Payments {...shared} />
      case '/admin/payment-settings': return <PaymentSettings {...shared} />
      case '/admin/products': return <Products {...shared} />
      case '/admin/products/new': return <ProductForm key="new" {...shared} />
      case '/admin/categories': return <Categories {...shared} />
      case '/admin/images': return <Library {...shared} />
      case '/admin/best-sellers': return <Collection key="best" flag="is_best_seller" title="Best Sellers" {...shared} />
      case '/admin/new-arrivals': return <Collection key="new" flag="is_new_arrival" title="New Arrivals" {...shared} />
      case '/admin/settings': return <StoreSettings {...shared} />
      case '/admin/profile': return <Profile admin={admin} setAdmin={setAdmin} {...shared} />
      default: return <Dashboard {...shared} />
    }
  }

  return (
    <div className="admin">
      <header className="a-top">
        <button className="icon" onClick={() => setOpen(!open)} aria-label="Admin menu" aria-expanded={open}><Menu /></button>
        <b>Pipebloom Creations</b>
      </header>
      <aside className={`a-side ${open ? 'open' : ''}`}>
        <div className="a-brand"><img src={asset('images/logo.svg')} alt="" /><span>Pipebloom Creations<small>Admin</small></span></div>
        <nav>
          {MENU.map(([to, label, Icon]) => (
            <a key={to} href={href(to)} className={path === to ? 'on' : ''} aria-current={path === to ? 'page' : undefined}><Icon size={18} />{label}</a>
          ))}
          <a href={href('/')} target="_blank" rel="noreferrer"><ExternalLink size={18} />View website</a>
          <button type="button" onClick={async () => { await db.auth.signOut(); navigate('/admin/login') }}><LogOut size={18} />Logout</button>
        </nav>
      </aside>
      {open && <button className="a-shade" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <main className="a-main">
        {failure && <p className="a-msg error" role="alert">{failure} <button className="text-btn" onClick={reload}>Retry</button></p>}
        {data ? screen() : !failure && <p>Loading your store…</p>}
      </main>
      {message && (
        <div className={`a-toast ${message.error ? 'error' : ''}`} role={message.error ? 'alert' : 'status'}>
          {message.text}<button onClick={() => setMessage(null)} aria-label="Dismiss">×</button>
        </div>
      )}
    </div>
  )
}
