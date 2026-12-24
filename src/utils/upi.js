// Builds the standard UPI payment link. Apps such as Google Pay, PhonePe and Paytm read it.
export function upiLink({ upiId, name, amount, orderNo, note }) {
  const params = { pa: upiId, pn: name, am: Number(amount).toFixed(2), cu: 'INR', tn: note || `Order ${orderNo}` }
  // encodeURIComponent keeps spaces as %20; some UPI apps show "+" literally.
  return 'upi://pay?' + Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, '@')}`).join('&')
}
