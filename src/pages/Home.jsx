import { isPhoto } from '../utils/instagram.js'
import { ChevronRight, Instagram, Star } from 'lucide-react'
import Hero from '../components/Hero.jsx'
import PopupBanner from '../components/PopupBanner.jsx'
import Perks from '../components/Perks.jsx'
import Reveal from '../components/Reveal.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import ProductCard from '../components/ProductCard.jsx'
import SmartImage from '../components/SmartImage.jsx'
import Newsletter from '../components/Newsletter.jsx'
import { products, categories, collection } from '../data/catalog.js'
import { storeConfig, fullName } from '../data/storeConfig.js'
import { href } from '../utils/router.js'
import { openWhatsApp } from '../utils/whatsapp.js'
import { useStore } from '../context/StoreContext.jsx'

export default function Home() {
  const { notify } = useStore()
  const best = collection('isBestSeller').slice(0, 4)
  const fresh = collection('isNewArrival').slice(0, 4)
  const featured = products.filter((p) => p.featured).slice(0, 4)
  const { story, reviews } = storeConfig

  const posts = [...new Set((storeConfig.instagramPosts || []).filter(isPhoto))].slice(0, 8)

  return (
    <>
      <Hero />
      <PopupBanner />
      <Perks />

      <Reveal className="section">
        <SectionHeading title="Shop by Collection" subtitle="Find the perfect bloom for every occasion" />
        <div className="categories">
          {categories.map((c) => (
            <a key={c.name} href={href(`/shop?category=${encodeURIComponent(c.name)}`)}>
              <SmartImage src={c.image} alt="" />
              <span>{c.name}<ChevronRight size={15} /></span>
            </a>
          ))}
        </div>
      </Reveal>

      {best.length > 0 && (
        <Reveal className="section">
          <SectionHeading title="OUR BESTSELLERS" subtitle="Handmade floral gifts for every occasion" />
          <div className="grid home-row">{best.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          <p className="more"><a className="btn outline" href={href('/best-sellers')}>VIEW ALL BEST SELLERS</a></p>
        </Reveal>
      )}

      {fresh.length > 0 && (
        <Reveal className="section tinted">
          <SectionHeading title="NEW ARRIVALS" subtitle="Fresh designs, crafted with love" />
          <div className="grid home-row">{fresh.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          <p className="more"><a className="btn outline" href={href('/new-arrivals')}>VIEW ALL NEW ARRIVALS</a></p>
        </Reveal>
      )}

      {featured.length > 0 && (
        <Reveal className="section">
          <SectionHeading title="Featured Handmade" subtitle="Pieces we’re especially proud of" />
          <div className="grid">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </Reveal>
      )}

      <Reveal className="story">
        <SmartImage src={story.image} alt="Making handmade flowers" />
        <div>
          <p className="kicker">Our story</p>
          <h2>{story.title}</h2>
          {story.paragraphs.map((t) => <p key={t}>{t}</p>)}
          <a className="btn" href={href('/about')}>More about us</a>
        </div>
      </Reveal>

      <Reveal className="section">
        <SectionHeading title={`Why Choose ${fullName}`} />
        <ol className="why">
          <li><h3>Flowers that stay</h3><p>No watering and no wilting. A keepsake they can enjoy long after the occasion.</p></li>
          <li><h3>Shaped by hand</h3><p>Every petal is formed individually, so each piece has its own character.</p></li>
          <li><h3>Made for gifting</h3><p>Birthdays, anniversaries, thank-yous or a simple “thinking of you”.</p></li>
          <li><h3>Ordering is personal</h3><p>Talk to us on WhatsApp about colours, delivery and special requests.</p></li>
        </ol>
      </Reveal>

      <Reveal className="section tinted">
        <SectionHeading title="Customer Reviews" />
        {reviews.length ? (
          <div className="reviews">
            {reviews.map((r, n) => (
              <figure key={n}>
                <div className="stars" aria-label={`${r.rating} out of 5 stars`}>
                  {Array.from({ length: r.rating }, (_, k) => <Star key={k} size={15} fill="currentColor" />)}
                </div>
                <blockquote>{r.text}</blockquote>
                <figcaption>{r.name}{r.city && `, ${r.city}`}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="no-reviews">
            <p>Received something from {fullName}? We’d love to hear how it made someone feel.</p>
            <button className="btn" onClick={() => openWhatsApp(`Hello ${fullName}! Here is my review:`) || notify('Please email us your review.')}>Share your review</button>
          </div>
        )}
      </Reveal>

      <Reveal className="section">
        <SectionHeading title={storeConfig.instagramHeading} subtitle={storeConfig.instagramHandle} />
        {posts.length > 0 && (
          <div className="insta-strip">
            {posts.map((src, i) => (
              <a key={src} href={storeConfig.instagramUrl} target="_blank" rel="noreferrer" aria-label={`Instagram post ${i + 1}, opens our Instagram page`}>
                <img src={src} alt="" loading="lazy" />
              </a>
            ))}
          </div>
        )}
        <p className="follow">
          <a className="btn large" href={storeConfig.instagramUrl} target="_blank" rel="noreferrer">
            <Instagram size={18} /> {storeConfig.instagramButton}
          </a>
        </p>
      </Reveal>

      <Newsletter />
    </>
  )
}
