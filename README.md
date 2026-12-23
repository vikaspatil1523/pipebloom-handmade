# Pipebloom Handmade — website starter

A premium, responsive handmade-products storefront built with React + Vite. It includes:
- Responsive landing page and product catalogue
- Category filters
- Add-to-bag cart with quantity controls
- Direct WhatsApp order from a product
- Cart checkout that sends the order summary to WhatsApp
- Editable product catalogue and brand settings

## 1. Before publishing: customize your store

### Brand and contact details
Open `src/data/siteConfig.js` and change:
- `brand`, `tagline`, `announcement`
- `whatsappNumber` — your WhatsApp number with country code, digits only (India: `91XXXXXXXXXX`)
- `email`, `instagramUrl`
- `heroTitle`, `heroDescription`, `heroImage`

### Products
Open `src/data/products.js`. Each product has:
- `id` (must be unique)
- `name`
- `category`
- `price` and optional `oldPrice` (INR)
- `tag`, `description`
- `image` (direct image URL)

Add or remove product objects in the `products` array. Update `categories` to match your product categories.

### Photos
Replace the demo Unsplash URLs with your own product photo URLs. Use clear, well-lit photos. For best results, use landscape/portrait images consistently and compress them before publishing.

### Colours and fonts
Open `src/styles.css`. At the top, edit the CSS variables:
- `--paper` = page background
- `--ink` = main text
- `--green` = rose-pink primary buttons and accents
- `--wine` = deeper rose secondary accent
- `--serif` = heading font

## 2. Run locally

Install Node.js (LTS), then open a terminal in this folder:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

To test the production build:

```bash
npm run build
npm run preview
```

## 3. Publish on GitHub Pages

1. Create a new GitHub repository, for example `pipebloom-handmade`.
2. Upload the complete contents of this folder to the repository (the `package.json` and `src` folder should be at the repository root).
3. Open **Settings → Pages** in the repository.
4. Under **Build and deployment → Source**, select **GitHub Actions**.
5. Commit and push the `.github/workflows/deploy.yml` file if it is not already uploaded.
6. Open the repository's **Actions** tab and wait for the `Deploy to GitHub Pages` workflow to finish successfully.
7. Your website will be available at:
   `https://YOUR-GITHUB-USERNAME.github.io/pipebloom-handmade/`

The included Vite config uses `base: './'`, so it supports a GitHub Pages project URL without hardcoding your repository name.

## 4. Important checkout note

The cart and product buttons prepare an order message and open WhatsApp. This starter does **not** process online card/UPI payments or create orders in a database. To accept online payments, connect a payment provider (such as Razorpay) and a secure backend before launch. Do not put secret API keys in frontend code.

## 5. Before going live checklist

- [ ] Replace demo product names, prices and descriptions
- [ ] Replace all demo photos with actual Pipebloom product photos
- [ ] Set your real WhatsApp number, email and Instagram URL
- [ ] Confirm shipping charges, delivery areas, return policy and terms
- [ ] Test on a mobile phone
- [ ] Test WhatsApp order links
- [ ] Add your own domain if required (optional)
