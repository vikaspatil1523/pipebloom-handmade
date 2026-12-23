import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Images, X } from 'lucide-react'
import { ACCEPT, prepareImage } from './images.js'
import { imageUrl, listImages } from './api.js'

// Saving must wait until picked photos have finished processing.
export let preparing = 0
export const STILL_PREPARING = 'Photos are still being prepared. Press Save again in a moment.'

export function Modal({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return (
    <dialog ref={ref} className="a-modal" onClose={onClose} aria-label={title}>
      <header><h2>{title}</h2><button type="button" className="icon" onClick={onClose} aria-label="Close"><X size={20} /></button></header>
      {children}
    </dialog>
  )
}

export function Confirm({ title, text, action, onConfirm, onClose, children }) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal title={title} onClose={onClose}>
      <p>{text}</p>
      {children}
      <div className="a-row end">
        <button type="button" className="btn outline" onClick={onClose}>Cancel</button>
        <button type="button" className="btn danger" disabled={busy} onClick={async () => { setBusy(true); await onConfirm(); onClose() }}>{action}</button>
      </div>
    </Modal>
  )
}

// A picked photo is {url} when already saved, or {url, blob} while waiting to upload.
export function ImageField({ label, hint, value, onChange, multiple = false, library = [], onError }) {
  const [busy, setBusy] = useState(false)
  const [picking, setPicking] = useState(false)
  const list = multiple ? value : value ? [value] : []
  const latest = useRef(list)
  latest.current = list
  const set = (next) => onChange(multiple ? next : next[0] || null)

  const add = async (files) => {
    setBusy(true)
    preparing++
    const added = []
    for (const file of files) {
      try {
        const blob = await prepareImage(file)
        added.push({ url: URL.createObjectURL(blob), blob })
      } catch (e) { onError(e.message) }
    }
    if (added.length) set(multiple ? [...latest.current, ...added] : added)
    preparing--
    setBusy(false)
  }

  return (
    <fieldset className="a-images">
      <legend>{label}</legend>
      {hint && <p className="muted">{hint}</p>}
      <div className="a-thumbs">
        {list.map((item, i) => (
          <figure key={item.url}>
            <img src={item.blob ? item.url : imageUrl(item.url)} alt="" />
            {item.blob && <span>Not saved yet</span>}
            <button type="button" onClick={() => set(list.filter((_, n) => n !== i))} aria-label={`Remove ${label} photo ${i + 1}`}><X size={15} /></button>
          </figure>
        ))}
        <label className="a-add">
          <ImagePlus size={22} />
          <span>{busy ? 'Preparing…' : multiple ? 'Add photos' : list.length ? 'Replace' : 'Upload'}</span>
          <input type="file" accept={ACCEPT} multiple={multiple} aria-label={`Upload ${label}`} onChange={(e) => { add([...e.target.files]); e.target.value = '' }} />
        </label>
        <button type="button" className="a-add" onClick={() => setPicking(true)}><Images size={22} /><span>From library</span></button>
      </div>
      {picking && (
        <Picker extra={library} onClose={() => setPicking(false)} onPick={(url) => {
          if (!list.some((i) => i.url === url)) set(multiple ? [...list, { url }] : [{ url }])
          setPicking(false)
        }} />
      )}
    </fieldset>
  )
}

function Picker({ extra, onPick, onClose }) {
  const [files, setFiles] = useState(null)
  useEffect(() => { listImages().then((f) => setFiles(f.map((x) => x.url))).catch(() => setFiles([])) }, [])
  const all = files && [...new Set([...files, ...extra])]
  return (
    <Modal title="Choose a photo" onClose={onClose}>
      {!all ? <p>Loading…</p> : !all.length ? <p>No photos yet.</p> : (
        <div className="a-thumbs">
          {all.map((url) => <button type="button" key={url} className="a-pick" onClick={() => onPick(url)}><img src={imageUrl(url)} alt="" /></button>)}
        </div>
      )}
    </Modal>
  )
}
