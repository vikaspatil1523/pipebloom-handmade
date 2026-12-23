// ============================================================
//  PRODUCT CATALOGUE — add, remove or change products here only.
//  The home page, shop, collections and Instagram grid all use this file.
// ============================================================
//
//  id            unique, lowercase-with-dashes
//  name          product name
//  category      must match a name in `categories` below
//  price         in ₹, e.g. 899. null shows "Price on request"
//  discountPrice offer price lower than price, or null
//  description   text on the product page, '' if none
//  image         photo path inside `public/`
//  imagePosition which part stays visible when cropped, e.g. '50% 30%'
//  gallery       extra photos of the SAME product, [] if none
//  instagramUrl  link to the post, e.g. 'https://www.instagram.com/p/XXXX/', or ''
//  inStock       true = In stock, false = Sold out, null = confirm on WhatsApp
//  isBestSeller / isNewArrival   true lists it there (home shows the first 4 of each)
//  featured      true shows it in "Featured Handmade"
//
//  ⚠ Names and descriptions below describe the photos. Replace them
//    with the wording from your Instagram captions.

export const categories = [
  { name: 'Tulip Bouquets', image: 'images/products/pink-tulip-bouquet.webp' },
  { name: 'Rose Bouquets', image: 'images/products/pink-rose-bouquet.webp' },
  { name: 'Daisy Bouquets', image: 'images/products/white-daisy-bouquet.webp' },
  { name: 'Mixed Bouquets', image: 'images/products/lavender-white-bouquet.webp' },
]

const item = (details) => ({
  price: null,
  discountPrice: null,
  gallery: [],
  imagePosition: '50% 50%',
  instagramUrl: '',
  inStock: null,
  featured: false,
  isNewArrival: false,
  isBestSeller: false,
  ...details,
})

export const products = [
  item({
    id: 'pink-tulip-bouquet',
    name: 'Pink Tulip Bouquet',
    category: 'Tulip Bouquets',
    description: 'Pipe-cleaner tulips in two shades of pink, with green leaves, white wrapping and a sheer ribbon.',
    image: 'images/products/pink-tulip-bouquet.webp',
    isBestSeller: true,
    isNewArrival: true,
  }),
  item({
    id: 'pink-rose-bouquet',
    name: 'Pink Rose Bouquet',
    category: 'Rose Bouquets',
    description: 'Bright pink pipe-cleaner roses with green sprigs, gold-edged wrapping and a gold ribbon.',
    image: 'images/products/pink-rose-bouquet.webp',
    isBestSeller: true,
    isNewArrival: true,
  }),
  item({
    id: 'white-daisy-bouquet',
    name: 'White Daisy Bouquet',
    category: 'Daisy Bouquets',
    description: 'White pipe-cleaner daisies with yellow centres, wrapped in purple and lilac with a white ribbon.',
    image: 'images/products/white-daisy-bouquet.webp',
    isBestSeller: true,
    isNewArrival: true,
  }),
  item({
    id: 'lavender-white-bouquet',
    name: 'Lavender & White Bouquet',
    category: 'Mixed Bouquets',
    description: 'Lavender and white pipe-cleaner blooms with curled greenery in pale pink wrapping.',
    image: 'images/products/lavender-white-bouquet.webp',
    isBestSeller: true,
    isNewArrival: true,
  }),
]
