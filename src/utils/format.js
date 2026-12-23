export const money = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)

export const priceOf = (p) => p.discountPrice ?? p.price

export const asset = (path) =>
  /^https?:\/\//.test(path) ? path : import.meta.env.BASE_URL + path.replace(/^\//, '')
