import { useEffect } from 'react'
import { Printer } from 'lucide-react'
import SectionHeading from '../components/SectionHeading.jsx'
import SmartImage from '../components/SmartImage.jsx'
import { PRINT_CATEGORIES, categoryOf, usePrintProducts } from '../data/print.js'
import { money } from '../utils/format.js'
import { href } from '../utils/router.js'

const orderLink = (category, product) => href(category === 'bulk' ? '/print/bulk' : `/print/${category}/order${product ? `?product=${product.id}` : ''}`)

function Card({ category, product }) {
  const image = product?.image
  const sold = product && !product.available
  return (
    <article className="card print-card">
      <div className="card-media">
        {image ? <SmartImage src={image} alt={product.name} /> : <div className="no-photo"><Printer size={34} aria-hidden="true" /><span>{categoryOf(category).name}</span></div>}
        {sold && <span className="badge">Unavailable</span>}
      </div>
      <div className="card-body">
        <h3>{product?.name || categoryOf(category).name}</h3>
        <p>{product ? product.description : categoryOf(category).blurb}</p>
        {product?.specifications && <p className="specs">{product.specifications}</p>}
        {product?.price != null && <p className="price"><strong>{money(Number(product.price))}</strong> <small>{product.price_note}</small></p>}
        {!sold && <a className="btn small block" href={orderLink(category, product)}>Order or get a quote</a>}
      </div>
    </article>
  )
}

// Categories with products get their own section; the rest share one grid.
function Sections({ shown, items }) {
  const filled = shown.filter((c) => items.some((p) => p.category === c.slug))
  const empty = shown.filter((c) => !filled.includes(c))
  return (
    <>
      {filled.map((c) => (
        <section key={c.slug} className="print-section">
          <h2>{c.name}</h2>
          <div className="print-grid">{items.filter((p) => p.category === c.slug).map((p) => <Card key={p.id} category={c.slug} product={p} />)}</div>
        </section>
      ))}
      {empty.length > 0 && (
        <section className="print-section">
          {filled.length > 0 && <h2>{empty.length > 1 ? 'More we can print' : empty[0].name}</h2>}
          <div className="print-grid">{empty.map((c) => <Card key={c.slug} category={c.slug} />)}</div>
        </section>
      )}
    </>
  )
}

export default function Print({ category }) {
  const items = usePrintProducts()
  const shown = category ? PRINT_CATEGORIES.filter((c) => c.slug === category) : PRINT_CATEGORIES
  useEffect(() => { window.scrollTo(0, 0) }, [category])
  return (
    <div className="section page">
      <SectionHeading as="h1" title="Our Print Services" subtitle="Creative printing solutions for your business, brand and special occasions." />
      <nav className="print-tabs" aria-label="Print categories">
        <a href={href('/print')} className={category ? '' : 'on'}>All</a>
        {PRINT_CATEGORIES.map((c) => <a key={c.slug} href={href(`/print/${c.slug}`)} className={category === c.slug ? 'on' : ''}>{c.name}</a>)}
      </nav>
      {!items ? <p className="loading">Loading…</p> : <Sections shown={shown} items={items} />}
      <p className="center"><a className="btn outline" href={href('/print/bulk')}>Request Bulk Printing Quote</a></p>
    </div>
  )
}
