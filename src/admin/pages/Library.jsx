import { useCallback, useEffect, useState } from 'react'
import { imageUrl, imageUses, listImages, removeImages, uploadImage } from '../api.js'
import { ACCEPT, prepareImage } from '../images.js'
import { Confirm } from '../ui.jsx'

export default function Library({ data, say, fail }) {
  const [files, setFiles] = useState(null)
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState(null)
  const load = useCallback(() => listImages().then(setFiles).catch((e) => { fail(e.message); setFiles([]) }), [fail])
  useEffect(() => { load() }, [load])
  const uses = imageUses(data)
  const builtIn = [...uses.keys()].filter((u) => u.startsWith('images/'))

  const upload = async (list) => {
    setBusy(true)
    let done = 0
    for (const file of list) {
      try { await uploadImage(await prepareImage(file), 'items', file.name.replace(/\.\w+$/, '')); done++ }
      catch (e) { fail(e.message) }
    }
    await load()
    setBusy(false)
    if (done === list.length) say(`${done} photo${done === 1 ? '' : 's'} uploaded.`)
  }

  const card = (url, path) => {
    const used = uses.get(url)
    return (
      <figure key={url}>
        <img src={imageUrl(url)} alt="" loading="lazy" />
        <figcaption>{used ? `Used by: ${[...new Set(used)].join(', ')}` : 'Not used'}</figcaption>
        {path && <button className="btn small outline" disabled={!!used} onClick={() => setRemoving(path)}>Delete</button>}
      </figure>
    )
  }

  return (
    <>
      <div className="a-head">
        <h1>Image Library</h1>
        <label className="btn a-file">{busy ? 'Uploading…' : 'Upload photos'}
          <input type="file" accept={ACCEPT} multiple disabled={busy} aria-label="Upload photos to library" onChange={(e) => { upload([...e.target.files]); e.target.value = '' }} />
        </label>
      </div>
      <p className="muted">A photo in use cannot be deleted. Remove it from the product first.</p>
      {!files ? <p>Loading…</p> : <div className="a-gallery">{files.map((f) => card(f.url, f.path))}</div>}
      {files && !files.length && <p>No uploaded photos yet.</p>}
      {builtIn.length > 0 && <><h2 className="a-sub">Came with the website</h2><div className="a-gallery">{builtIn.map((u) => card(u))}</div></>}
      {removing && <Confirm title="Delete photo?" text="This removes the file permanently." action="Delete" onClose={() => setRemoving(null)}
        onConfirm={async () => { try { await removeImages([removing]); say('Photo deleted.') } catch (e) { fail(e.message) } await load() }} />}
    </>
  )
}
