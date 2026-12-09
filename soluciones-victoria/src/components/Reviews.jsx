import { useEffect, useState } from 'react'
import { BUSINESS, GOOGLE } from '../config'

let loader
function loadMaps() {
  if (window.google?.maps?.importLibrary) return Promise.resolve()
  loader ||= new Promise((res, rej) => {
    const s = document.createElement('script')
    s.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE.apiKey}&loading=async&v=weekly&language=es`
    s.async = true; s.onload = res; s.onerror = () => rej(new Error('maps'))
    document.head.appendChild(s)
  })
  return loader
}

const Stars = ({ n }) => <span className="stars" role="img" aria-label={`${n} de 5`}>{'★'.repeat(Math.round(n))}{'☆'.repeat(5 - Math.round(n))}</span>
const configured = !!(GOOGLE.apiKey && GOOGLE.placeId)

export default function Reviews() {
  const [state, setState] = useState(configured ? 'loading' : 'off')
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!configured) return
    let dead = false
    ;(async () => {
      try {
        await loadMaps()
        const { Place } = await google.maps.importLibrary('places')
        const place = new Place({ id: GOOGLE.placeId, requestedLanguage: 'es' })
        await place.fetchFields({ fields: ['rating', 'userRatingCount', 'reviews', 'googleMapsURI'] })
        if (!dead) { setData(place); setState('ok') }
      } catch { if (!dead) setState('error') }
    })()
    return () => { dead = true }
  }, [])

  const link = data?.googleMapsURI || BUSINESS.googleSearchUrl
  return (
    <section id="resenas" className="sec alt">
      <div className="wrap">
        <div className="head"><span className="kicker dark">Opiniones</span><h2>Lo que dicen nuestros clientes</h2></div>
        {state === 'ok' && data && <>
          <div className="rv-top">
            <div className="score"><div className="big">{data.rating?.toFixed(1).replace('.', ',')}</div>
              <div><Stars n={data.rating || 0} /><small>{data.userRatingCount} reseñas en Google</small></div></div>
            <a className="btn line sm" href={link} target="_blank" rel="noopener">Ver todas en Google</a>
          </div>
          <div className="track" tabIndex={0} aria-label="Reseñas de Google">
            {(data.reviews || []).map((r, i) => (
              <article className="rev" key={i}>
                <Stars n={r.rating} />
                <p>{r.text || ''}</p>
                <div className="who"><span className="av">{(r.authorAttribution?.displayName || '?')[0]}</span>
                  <div><b>{r.authorAttribution?.displayName}</b><small>{r.relativePublishTimeDescription}</small></div></div>
              </article>))}
          </div>
          <p className="fine">Reseñas de Google, actualizadas automáticamente.</p>
        </>}
        {state === 'loading' && <p className="hint">Cargando reseñas de Google…</p>}
        {(state === 'off' || state === 'error') && (
          <div className="rv-empty">
            <p>Mira las valoraciones de nuestros clientes y deja la tuya en Google.</p>
            <a className="btn lime" href={link} target="_blank" rel="noopener">Ver reseñas en Google</a>
          </div>)}
      </div>
    </section>
  )
}
