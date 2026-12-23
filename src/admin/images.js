// Checks and shrinks photos in the browser before upload. Nothing is cropped or filtered.
export const ACCEPT = 'image/jpeg,image/png,image/webp'
const MAX_INPUT = 15 * 1024 * 1024
const MAX_OUTPUT = 5 * 1024 * 1024
const MAX_SIDE = 1600

const toBlob = (canvas, type) => new Promise((resolve) => canvas.toBlob(resolve, type, 0.86))

export async function prepareImage(file) {
  if (!ACCEPT.split(',').includes(file.type)) throw new Error(`${file.name}: only JPG, PNG and WebP photos can be used.`)
  if (file.size > MAX_INPUT) throw new Error(`${file.name}: the photo is larger than 15 MB.`)
  let bitmap
  try { bitmap = await createImageBitmap(file) } catch { throw new Error(`${file.name}: this file is not a readable photo.`) }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  let blob = await toBlob(canvas, 'image/webp')
  // Some browsers cannot create WebP and silently return PNG instead.
  if (blob?.type !== 'image/webp') blob = await toBlob(canvas, file.type === 'image/png' ? 'image/png' : 'image/jpeg')
  if (scale === 1 && file.size <= blob.size) blob = file
  if (blob.size > MAX_OUTPUT) throw new Error(`${file.name}: still larger than 5 MB after shrinking. Try a JPG version.`)
  return blob
}
