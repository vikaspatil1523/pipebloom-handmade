// ============================================================
//  PRODUCT CATALOGUE — the only file you need for products.
// ============================================================
//
//  id            unique, lowercase-with-dashes (used in the page link)
//  name          product name
//  category      must match a name in `categories` below
//  price         regular price in ₹ (numbers only)
//  discountPrice selling price when on offer, or null for no offer
//  description   text on the product page
//  image         main photo, path inside `public/`
//  gallery       extra photos, [] if none
//  inStock       false = "Sold out"
//  featured      true = "Featured Handmade" on the home page
//  newArrival    true = "New Arrivals"
//  bestSeller    true = "Our Bestsellers"
//
//  ⚠ These are SAMPLE products. Check every name, price and
//    description before you share your website.

export const categories = [
  { name: 'Bouquets', image: 'images/categories/bouquets.svg' },
  { name: 'Flower Pots', image: 'images/categories/flower-pots.svg' },
  { name: 'Gift Hampers', image: 'images/categories/gift-hampers.svg' },
  { name: 'Decor Accents', image: 'images/categories/decor-accents.svg' },
  { name: 'DIY Kits', image: 'images/categories/diy-kits.svg' },
]

const extraViews = ['images/products/detail-view.svg', 'images/products/back-view.svg']

export const products = [
  {
    id: 'pink-tulip-bouquet',
    name: 'Pink Tulip Bouquet',
    category: 'Bouquets',
    price: 999,
    discountPrice: 799,
    description: 'Handcrafted pink tulips wrapped in soft blush paper and tied with a ribbon.',
    image: 'images/products/pink-tulip-bouquet.svg',
    gallery: extraViews,
    inStock: true,
    featured: true,
    newArrival: true,
    bestSeller: true,
  },
  {
    id: 'sunflower-delight',
    name: 'Sunflower Delight',
    category: 'Bouquets',
    price: 899,
    discountPrice: 699,
    description: 'Cheerful handmade sunflowers with tiny white fillers in a warm kraft wrap.',
    image: 'images/products/sunflower-delight.svg',
    gallery: extraViews,
    inStock: true,
    featured: false,
    newArrival: true,
    bestSeller: true,
  },
  {
    id: 'rose-charm',
    name: 'Rose Charm',
    category: 'Bouquets',
    price: 1199,
    discountPrice: 899,
    description: 'Deep rose and blush blooms, rolled petal by petal into a keepsake bouquet.',
    image: 'images/products/rose-charm.svg',
    gallery: extraViews,
    inStock: true,
    featured: true,
    newArrival: false,
    bestSeller: true,
  },
  {
    id: 'blooming-pot',
    name: 'Blooming Pot',
    category: 'Flower Pots',
    price: 799,
    discountPrice: 599,
    description: 'Lavender and lilac blooms in a little ribbed pot. A sweet desk companion.',
    image: 'images/products/blooming-pot.svg',
    gallery: extraViews,
    inStock: true,
    featured: false,
    newArrival: false,
    bestSeller: true,
  },
  {
    id: 'sunday-tulip-bunch',
    name: 'The Sunday Tulip Bunch',
    category: 'Bouquets',
    price: 1099,
    discountPrice: 899,
    description: 'A cheerful bunch of handcrafted tulips, made to brighten an ordinary day.',
    image: 'images/products/sunday-tulip-bunch.svg',
    gallery: [],
    inStock: true,
    featured: false,
    newArrival: false,
    bestSeller: true,
  },
  {
    id: 'daisy-daydream-pot',
    name: 'Daisy Daydream Pot',
    category: 'Flower Pots',
    price: 549,
    discountPrice: null,
    description: 'A little pot of everlasting daisies. A sweet desk companion and an easy gift.',
    image: 'images/products/daisy-daydream-pot.svg',
    gallery: [],
    inStock: true,
    featured: true,
    newArrival: true,
    bestSeller: false,
  },
  {
    id: 'blush-garden-bouquet',
    name: 'Blush Garden Bouquet',
    category: 'Bouquets',
    price: 1299,
    discountPrice: null,
    description: 'Soft blush tones and thoughtful details, arranged into a keepsake bouquet. Made to order.',
    image: 'images/products/blush-garden-bouquet.svg',
    gallery: extraViews,
    inStock: true,
    featured: true,
    newArrival: false,
    bestSeller: false,
  },
  {
    id: 'bloom-gift-hamper',
    name: 'Bloom Gift Hamper',
    category: 'Gift Hampers',
    price: 1499,
    discountPrice: null,
    description: 'A ribbon-tied gift box with handmade blooms. Ask us about personalising it.',
    image: 'images/products/bloom-gift-hamper.svg',
    gallery: [],
    inStock: true,
    featured: false,
    newArrival: true,
    bestSeller: false,
  },
  {
    id: 'mini-jar-blooms',
    name: 'Mini Jar Blooms',
    category: 'Decor Accents',
    price: 449,
    discountPrice: null,
    description: 'Petite handmade flowers in a glass jar for shelves, desks and dressing tables.',
    image: 'images/products/mini-jar-blooms.svg',
    gallery: [],
    inStock: false,
    featured: false,
    newArrival: true,
    bestSeller: false,
  },
  {
    id: 'bloom-kit',
    name: 'Make Your Own Bloom Kit',
    category: 'DIY Kits',
    price: 699,
    discountPrice: null,
    description: 'A beginner-friendly craft kit with materials to make your own little floral moment.',
    image: 'images/products/bloom-kit.svg',
    gallery: [],
    inStock: true,
    featured: true,
    newArrival: false,
    bestSeller: false,
  },
]
