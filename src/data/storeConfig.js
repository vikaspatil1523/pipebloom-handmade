// ============================================================
//  STORE SETTINGS — edit this file to customise your shop.
//  Keep the quotes and commas. Image paths are inside `public/`.
// ============================================================

export const storeConfig = {
  // ---------- Brand ----------
  brandName: 'Pipebloom',
  brandSubline: 'Creations',
  category: 'Handmade Flower Bouquets & Creative Handmade Gifts',
  tagline: 'Flowers that stay, feelings that bloom.',
  logo: 'images/logo.svg',

  // ---------- Contact ----------
  // Country code + number, digits only. India example: '91XXXXXXXXXX'
  // While this is empty, the order button shows a warning instead of
  // sending customers to a wrong number.
  whatsappNumber: '918591681621',
  instagramUrl: 'https://www.instagram.com/pipebloomcreations/',
  instagramHandle: '@pipebloomcreations',
  instagramHeading: 'Follow Our Creative Journey',
  instagramButton: 'Follow Us on Instagram',
  contactEmail: 'hello@pipebloom.com',

  // ---------- Announcement bar (rotates if more than one) ----------
  announcements: [
    'Free shipping above ₹999  |  Handmade with love ♥',
    'Every bloom is made by hand, petal by petal',
  ],

  // Cart shows "free shipping" at or above this amount. Use 0 to hide.
  freeShippingAbove: 999,

  // ---------- Hero banner (add more slides to get a slideshow) ----------
  // Best with a wide photo that has empty space on the left.
  hero: [
    {
      heading: 'Flowers that stay. Feelings that',
      highlight: 'bloom.',
      description: 'Handcrafted with love, just for you.',
      image: 'images/banners/pastel-bouquet-banner.webp',
      buttonText: 'Explore Collection',
      buttonLink: '/shop',
    },
  ],

  // ---------- Brand colours ----------
  colors: {
    primary: '#b83a66', // rose pink: buttons, prices, announcement bar
    primaryDark: '#8f2a4e', // button hover, footer headings
    blush: '#fbdfe6', // soft panels
    background: '#fff6f8', // page background
    text: '#24181c',
  },

  // ---------- About / brand story ----------
  story: {
    title: 'Made with patience. Given with love.',
    image: 'images/banners/about-lavender-closeup.webp',
    paragraphs: [
      'At Pipebloom Creations, we believe the best gifts feel personal. Each flower is shaped by hand with care, a little imagination and plenty of heart.',
      'No two pieces are exactly alike. Those small differences are what make yours yours.',
    ],
  },

  // The Instagram grid shows your product photos from products.js.

  // ---------- Customer reviews ----------
  // Add ONLY real reviews from real customers (with their permission).
  // Example:
  // { name: 'Customer name', city: 'Mumbai', rating: 5, text: 'Their words.' },
  reviews: [],

  // ---------- Newsletter ----------
  // Paste a free Google Form link to collect sign-ups there.
  // Leave empty to have people join by sending a WhatsApp message.
  newsletterFormUrl: '',
}

// Official name, e.g. 'Pipebloom Creations'
export let fullName = `${storeConfig.brandName} ${storeConfig.brandSubline}`
// Called after the admin's settings are loaded.
export const refreshName = () => { fullName = `${storeConfig.brandName} ${storeConfig.brandSubline}`.trim() }
