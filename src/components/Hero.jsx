import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import SmartImage from './SmartImage.jsx'
import { storeConfig, fullName } from '../data/storeConfig.js'
import { href } from '../utils/router.js'
import { asset } from '../utils/format.js'

// Slide 1 is the store banner with its heading; the rest are uploaded offer or festive designs.
export default function Hero() {
  const slides = [...storeConfig.hero, ...(storeConfig.offers || []).map((o) => ({ offer: true, image: o.image, mobileImage: o.mobile, link: o.link }))]
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const touch = useRef(null)
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width:700px)').matches)
  useEffect(() => {
    const m = window.matchMedia('(max-width:700px)')
    const change = () => setPhone(m.matches)
    m.addEventListener('change', change)
    return () => m.removeEventListener('change', change)
  }, [])
  const count = slides.length
  const go = (n) => setI((n + count) % count)
  useEffect(() => {
    if (count < 2 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setI((x) => (x + 1) % count), 4500)
    return () => clearTimeout(t)
  }, [i, paused, count])
  const s = slides[i] || slides[0]
  // The main banner takes the same height as the first offer design, so the page does not jump.
  const first = slides.find((x) => x.offer)
  const firstImage = first ? (phone ? first.mobileImage : first.image) : ''
  const [ratio, setRatio] = useState(0)
  useEffect(() => {
    setRatio(0)
    if (!firstImage) return
    let live = true
    const img = new Image()
    img.onload = () => live && img.naturalHeight && setRatio(img.naturalWidth / img.naturalHeight)
    img.src = asset(firstImage)
    return () => { live = false }
  }, [firstImage])
  // A banner made for phones fills the whole width; without one, phones show the desktop photo.
  const own = phone && Boolean(s.mobileImage)
  const image = own ? s.mobileImage : s.image
  const picture = <SmartImage key={image} src={image} alt={s.offer ? `${fullName} offer` : `${fullName} handmade flowers`} eager />
  const swipeEnd = (e) => {
    const moved = touch.current == null ? 0 : e.changedTouches[0].clientX - touch.current
    touch.current = null
    if (count > 1 && Math.abs(moved) > 40) go(i + (moved < 0 ? 1 : -1))
  }
  return (
    <section
      className={`hero ${s.offer ? (!phone || s.mobileImage ? 'offer natural' : 'offer') : own ? 'own-mobile' : ''} ${count > 1 ? 'sliding' : ''}`}
      style={!s.offer && ratio ? { minHeight: `calc(100vw / ${ratio})` } : undefined}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)} onPointerLeave={() => setPaused(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX }} onTouchEnd={swipeEnd}
    >
      {s.offer ? (
        <div className="hero-offer" key={`offer-${i}`}>
          {s.link ? <a href={href(s.link)} aria-label={`Offer ${i}`}>{picture}</a> : picture}
        </div>
      ) : (
        <>
          <div className="hero-copy" key={`copy-${i}`}>
            <h1>{s.heading} <em>{s.highlight}</em></h1>
            <p>{s.description}</p>
            <a className="btn large" href={href(s.buttonLink)}>{s.buttonText} <ArrowRight size={17} /></a>
          </div>
          <div className="hero-media" key={`img-${i}`}>{picture}</div>
        </>
      )}
      {count > 1 && (
        <div className="dots">
          {slides.map((_, n) => <button key={n} className={n === i ? 'on' : ''} onClick={() => go(n)} aria-label={`Show slide ${n + 1}`} />)}
        </div>
      )}
    </section>
  )
}
