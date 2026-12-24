import { useState } from 'react'
import { isPhoto } from '../../utils/instagram.js'
import { saveSettings, uploadImage } from '../api.js'
import { ImageField, preparing, STILL_PREPARING } from '../ui.jsx'

export default function StoreSettings({ data, run, fail }) {
  const s = data.settings
  const [form, setForm] = useState(() => s && { ...s, announcements: s.announcements.join('\n') })
  const [logo, setLogo] = useState(() => s && { url: s.logo })
  const [hero, setHero] = useState(() => s && { url: s.hero_image })
  const [phone, setPhone] = useState(() => (s?.hero_image_mobile ? { url: s.hero_image_mobile } : null))
  const photo = (url) => (url ? { url } : null)
  const [offers, setOffers] = useState(() => (s?.offer_banners || []).map((o, n) => ({ key: n, image: photo(o.image), mobile: photo(o.mobile), link: o.link || '' })))
  const [popup, setPopup] = useState(() => ({ on: Boolean(s?.popup_banner?.on), image: photo(s?.popup_banner?.image), link: s?.popup_banner?.link || '' }))
  const setOffer = (key, values) => setOffers((list) => list.map((o) => (o.key === key ? { ...o, ...values } : o)))
  const links = [['', 'Nothing'], ['/shop', 'Shop'], ['/best-sellers', 'Best Sellers'], ['/new-arrivals', 'New Arrivals'], ['/print', 'Print'],
    ...(data.categories || []).map((c) => [`/shop?category=${encodeURIComponent(c.name)}`, c.name])]
  const linkPick = (label, value, onChange) => (
    <label>{label}<select value={value} onChange={(e) => onChange(e.target.value)}>{links.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
  )
  const [busy, setBusy] = useState(false)
  const [photos, setPhotos] = useState(() => (s?.instagram_posts || []).filter(isPhoto).map((url) => ({ url })))
  if (!s) return <p className="a-msg error">Settings are missing. Run supabase/01_setup.sql again.</p>

  const input = (key, label, props = {}) => (
    <label>{label}<input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} /></label>
  )

  const save = async (e) => {
    e.preventDefault()
    if (preparing) return fail(STILL_PREPARING)
    const number = form.whatsapp_number.replace(/\D/g, '')
    const instagram = form.instagram_url.trim()
    const email = form.contact_email.trim()
    if (!form.brand_name.trim()) return fail('Enter the brand name.')
    if (!/^\d{10,15}$/.test(number)) return fail('WhatsApp number needs the country code, e.g. +91 8591681621.')
    if (!/^https:\/\/(www\.)?instagram\.com\/[\w.]+\/?/.test(instagram)) return fail('Instagram URL should look like https://www.instagram.com/yourname/')
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Check the contact email.')
    if (photos.length > 8) return fail('Keep up to 8 Instagram photos. Remove the extra ones.')
    if (photos.length && s.instagram_posts === undefined) return fail('Run supabase/06_instagram_posts.sql in Supabase first, then reload.')
    if (!logo || !hero) return fail('A logo and a banner image are required.')
    if (phone && s.hero_image_mobile === undefined) return fail('Run supabase/09_mobile_banner.sql in Supabase first, then reload.')
    if (offers.some((o) => !o.image)) return fail('Each offer banner needs a desktop photo. Add one or remove that banner.')
    if (popup.on && !popup.image) return fail('Add a popup photo, or untick the popup.')
    const hasOffers = s.offer_banners !== undefined
    if (!hasOffers && (offers.length || popup.image)) return fail('Run supabase/11_offer_and_popup.sql in Supabase first, then reload.')
    setBusy(true)
    await run(async () => {
      const send = async (item, name) => (item.blob ? uploadImage(item.blob, 'branding', name) : item.url)
      const [logoUrl, heroUrl] = [await send(logo, 'logo'), await send(hero, 'banner')]
      const phoneUrl = phone ? await send(phone, 'banner-mobile') : ''
      const banners = []
      for (const o of offers) banners.push({ image: await send(o.image, 'offer'), mobile: o.mobile ? await send(o.mobile, 'offer-mobile') : '', link: o.link })
      const popupSaved = { on: popup.on, image: popup.image ? await send(popup.image, 'popup') : '', link: popup.link }
      const posts = []
      for (const item of photos) posts.push(await send(item, 'instagram'))
      await saveSettings({
        brand_name: form.brand_name.trim(), whatsapp_number: number, instagram_url: instagram, contact_email: email,
        announcements: form.announcements.split('\n').map((x) => x.trim()).filter(Boolean),
        free_shipping_above: Math.max(0, Math.floor(Number(form.free_shipping_above)) || 0),
        hero_heading: form.hero_heading.trim(), hero_highlight: form.hero_highlight.trim(), hero_description: form.hero_description.trim(),
        logo: logoUrl, hero_image: heroUrl,
        ...(s.hero_image_mobile === undefined ? {} : { hero_image_mobile: phoneUrl }),
        ...(hasOffers ? { offer_banners: banners, popup_banner: popupSaved } : {}),
        ...(s.instagram_posts === undefined ? {} : { instagram_posts: posts }),
      })
      setPhone(phoneUrl ? { url: phoneUrl } : null); setOffers(banners.map((b, n) => ({ key: n, image: photo(b.image), mobile: photo(b.mobile), link: b.link })))
      setPopup({ on: popupSaved.on, image: photo(popupSaved.image), link: popupSaved.link })
      setLogo({ url: logoUrl }); setHero({ url: heroUrl }); setPhotos(posts.map((url) => ({ url })))
    }, 'Settings saved. The website shows them on its next load.')
    setBusy(false)
  }

  return (
    <>
      <div className="a-head"><h1>Store Settings</h1></div>
      <form className="a-form" onSubmit={save} noValidate>
        <section className="a-box a-grid">
          <h2>Store</h2>
          {input('brand_name', 'Brand name', { maxLength: 60 })}
          {input('whatsapp_number', 'WhatsApp number (with country code)', { inputMode: 'tel' })}
          {input('instagram_url', 'Instagram URL', { type: 'url' })}
          {input('contact_email', 'Contact email', { type: 'email' })}
          <div className="wide"><ImageField label="Instagram photos" hint="Up to 8 photos for the home page. Save each post from Instagram, then add it here. Tapping a photo opens your Instagram page." multiple value={photos} onChange={setPhotos} onError={fail} /></div>
          <label className="wide">Announcement bar (one message per line)<textarea rows={3} value={form.announcements} onChange={(e) => setForm({ ...form, announcements: e.target.value })} /></label>
          {input('free_shipping_above', 'Free shipping above (₹, 0 hides it)', { type: 'number', min: 0 })}
        </section>
        <section className="a-box a-grid">
          <h2>Homepage banner</h2>
          {input('hero_heading', 'Heading')}
          {input('hero_highlight', 'Highlighted last word')}
          <label className="wide">Description<textarea rows={2} value={form.hero_description} onChange={(e) => setForm({ ...form, hero_description: e.target.value })} /></label>
          <div className="wide"><ImageField label="Desktop banner" hint="Wide photo, about 1600 × 670. Keep the left half plain: the heading sits there." value={hero} onChange={setHero} library={['images/banners/pastel-bouquet-banner.webp']} onError={fail} /></div>
          <div className="wide"><ImageField label="Mobile banner" hint="Optional. About 1080 × 900, flowers on the right, left half plain. Leave empty to use the desktop banner on phones." value={phone} onChange={setPhone} onError={fail} /></div>
          <div className="wide"><ImageField label="Store logo" value={logo} onChange={setLogo} library={['images/logo.svg']} onError={fail} /></div>
        </section>
        <section className="a-box a-grid">
          <h2>Offer and festive banners (they scroll)</h2>
          <p className="wide muted">Up to 6. They slide after the main banner. Put your text inside the design. Desktop 1600 × 670, mobile 1080 × 900.</p>
          {offers.map((o, n) => (
            <div className="wide a-grid" key={o.key}>
              <ImageField label={`Offer ${n + 1} desktop`} value={o.image} onChange={(image) => setOffer(o.key, { image })} onError={fail} />
              <ImageField label={`Offer ${n + 1} mobile`} hint="Optional" value={o.mobile} onChange={(mobile) => setOffer(o.key, { mobile })} onError={fail} />
              {linkPick(`Offer ${n + 1}: tap opens`, o.link, (link) => setOffer(o.key, { link }))}
              <div><button type="button" className="btn small outline" onClick={() => setOffers((list) => list.filter((x) => x.key !== o.key))}>Remove offer {n + 1}</button></div>
            </div>
          ))}
          {offers.length < 6 && <div className="wide"><button type="button" className="btn small outline" onClick={() => setOffers((list) => [...list, { key: Date.now(), image: null, mobile: null, link: '' }])}>Add offer banner</button></div>}
        </section>
        <section className="a-box a-grid">
          <h2>Popup banner</h2>
          <label className="a-check wide"><input type="checkbox" checked={popup.on} onChange={(e) => setPopup({ ...popup, on: e.target.checked })} /> Show the popup on the home page</label>
          <div className="wide"><ImageField label="Popup photo" hint="About 1080 × 1350 (tall) or square. Each visitor sees it once per visit." value={popup.image} onChange={(image) => setPopup((p) => ({ ...p, image, on: image ? true : false }))} onError={fail} /></div>
          {linkPick('Popup: tap opens', popup.link, (link) => setPopup({ ...popup, link }))}
        </section>
        <div className="a-row end"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></div>
      </form>
    </>
  )
}
