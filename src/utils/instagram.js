// Turns a post or reel link into Instagram's official embed address; anything else is ignored.
export const embedUrl = (link = '') => {
  const found = link.trim().match(/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/)
  return found ? `https://www.instagram.com/${found[1]}/${found[2]}/embed` : null
}
