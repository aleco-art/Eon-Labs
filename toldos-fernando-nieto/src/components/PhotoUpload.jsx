import { useEffect, useMemo, useRef } from 'react'
import { useQuote } from '../quote'
import { CamIcon } from './Icons'

export default function PhotoUpload() {
  const { q, addPhotos, removePhoto } = useQuote()
  const ref = useRef()
  const urls = useMemo(() => q.photos.map(f => URL.createObjectURL(f)), [q.photos])
  useEffect(() => () => urls.forEach(URL.revokeObjectURL), [urls])
  const onFiles = e => {
    const ok = [...e.target.files].filter(f => f.type.startsWith('image/') && f.size < 15e6)
    addPhotos(ok); e.target.value = ''
  }
  return (
    <div className="panel">
      <h3><i>6</i>Fotos del lugar o del problema <small>(opcional)</small></h3>
      <p className="hint">Una foto de la terraza, la fachada o el toldo roto nos ayuda a afinar el presupuesto.</p>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={onFiles} />
      <button type="button" className="drop" onClick={() => ref.current.click()} disabled={q.photos.length >= 6}>
        <CamIcon /> {q.photos.length >= 6 ? 'Máximo 6 fotos' : 'Añadir fotos'}
      </button>
      {!!q.photos.length && <ul className="thumbs">
        {urls.map((u, i) => <li key={u}><img src={u} alt={`Foto ${i + 1}`} /><button type="button" aria-label={`Quitar foto ${i + 1}`} onClick={() => removePhoto(i)}>×</button></li>)}
      </ul>}
    </div>
  )
}
