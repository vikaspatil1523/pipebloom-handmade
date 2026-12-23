# Pipebloom Creations

React + Vite storefront that runs free on GitHub Pages. Everything can be edited in the browser on github.com. Nothing needs installing.

Website: https://vikaspatil1523.github.io/pipebloom-handmade/

## Before you share the site
- [x] WhatsApp number is set: `whatsappNumber` in `src/data/storeConfig.js`
- [ ] Check `contactEmail`, `instagramUrl`, `instagramHandle`
- [ ] Replace product names and descriptions with your Instagram wording, and add prices
- [ ] Upload your own photos
- [ ] Confirm the free shipping offer (`freeShippingAbove` and `announcements`), or set it to 0 and edit the text
- [ ] Send yourself a test order

## How to edit any file
1. Open the file on github.com and click the pencil (Edit).
2. Make the change, then **Commit changes**.
3. Open the **Actions** tab. A green tick means the site is updated (about 1–2 minutes).
4. A red cross means nothing changed on the live site. Open the run, open the "npm run build" step, and read "Please fix these".

## Products: `src/data/products.js`
| You want to | Do this |
|---|---|
| Add a product | Copy one whole block from `{` to `},`, paste it inside the list, give it a new `id` |
| Remove a product | Delete its whole block |
| Change the price | Edit `price` (numbers only: `899`). `null` shows "Price on request" |
| Run an offer | `price: 999, discountPrice: 799`. No offer: `discountPrice: null` |
| Edit description | Edit `description`. Use `’` rather than `'` inside the text |
| Change category | Set `category` to a name in the `categories` list |
| Add a category | Add `{ name: 'Keychains', image: 'images/categories/keychains.jpg' },` and upload that image |
| Mark sold out | `inStock: false` (`true` = In stock, `null` = confirm on WhatsApp) |
| Link the Instagram post | `instagramUrl: 'https://www.instagram.com/p/XXXX/'` |
| Feature on homepage | `featured: true` (first 4 show) |
| New Arrivals | `isNewArrival: true` (home shows the first 4; all appear on the New Arrivals page) |
| Bestsellers | `isBestSeller: true` (home shows the first 4) |

The order of products in the file is the order on the site.

## Photos
| Folder | Used for | Best shape |
|---|---|---|
| `public/images/products/` | product photos | square, about 1200×1200 |
| `public/images/banners/` | hero and story | hero: about 1400×1200 with the flowers centred |

1. Name the file simply, e.g. `rose-charm-1.jpg` (no spaces). Keep it under about 400 KB.
2. Open the folder on github.com → **Add file → Upload files** → commit.
3. Change the path in the data file, e.g. `image: 'images/products/rose-charm-1.jpg'`.
   Extra photos: `gallery: ['images/products/rose-charm-2.jpg', 'images/products/rose-charm-3.jpg'],`
4. Capital letters matter: `.JPG` and `.jpg` are different.

Upload the photo **before** you change the path.

## Store settings: `src/data/storeConfig.js`
Collection cards and the Instagram grid use the product photos set in `products.js`.

Brand name, logo, WhatsApp number, Instagram, email, announcement text, hero slides (heading, highlighted word, description, image, button), colours, brand story, Instagram heading and button, reviews and newsletter link.

To change the logo, upload your file to `public/images/` and set `logo`. The browser-tab icon is set in `index.html`.

Add only real reviews, with the customer's permission.

The "Why Choose" text is in `src/pages/Home.jsx` and the four perks are in `src/components/Perks.jsx`.

## How ordering works
The cart is saved in the visitor's browser. The order form opens WhatsApp with the items, total and delivery details, and the customer presses send. There is **no online payment** and no order database. Confirm prices in the chat against your own list.

## Project layout
- `src/data/` your content
- `src/components/`, `src/pages/` the site
- `src/styles.css`, `src/pages.css` design
- `scripts/check-data.js` catches mistakes before publishing
- `.github/workflows/main.yml` publishes to GitHub Pages

If you rename the repository, change `base` in `vite.config.js`.

Page links use `#` (for example `/#/shop`) so that refreshing works on GitHub Pages.
