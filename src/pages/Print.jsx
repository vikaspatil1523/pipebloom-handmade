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

export default function Print() {
  const items = usePrintProducts()
  useEffect(() => { window.scrollTo(0, 0) }, [])
  // Everything in one grid: each service's products, or the service itself until it has one.
  const cards = items && PRINT_CATEGORIES.flatMap((c) => {
    const own = items.filter((p) => p.category === c.slug)
    return own.length ? own.map((p) => <Card key={p.id} category={c.slug} product={p} />) : [<Card key={c.slug} category={c.slug} />]
  })
  return (
    <div className="section page">
      <SectionHeading as="h1" title="Our Print Services" subtitle="Creative printing solutions for your business, brand and special occasions." />
      {!cards ? <p className="loading">Loading…</p> : <div className="print-grid">{cards}</div>}
      <p className="center"><a className="btn outline" href={href('/print/bulk')}>Request Bulk Printing Quote</a></p>
    </div>
  )
}
