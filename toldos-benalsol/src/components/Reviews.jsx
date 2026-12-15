import { useEffect, useState } from 'react'
import { BUSINESS, GOOGLE, REVIEWS } from '../config'
import { Stars } from './Icons'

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
const live = !!(GOOGLE.apiKey && GOOGLE.placeId)
const fromStatic = REVIEWS.map(r => ({ name: r.name, rating: r.rating ?? 5, when: r.when || '', text: r.text }))

export default function Reviews() {
  const [list, setList] = useState(fromStatic)
  const [meta, setMeta] = useState({ rating: BUSINESS.rating, count: BUSINESS.reviewCount, url: BUSINESS.reviewsUrl })

  useEffect(() => {
    if (!live) return
    let dead = false
    ;(async () => {
      try {
        await loadMaps()
        const { Place } = await google.maps.importLibrary('places')
        const p = new Place({ id: GOOGLE.placeId, requestedLanguage: 'es' })
        await p.fetchFields({ fields: ['rating', 'userRatingCount', 'reviews', 'googleMapsURI'] })
        if (dead) return
        setMeta({ rating: p.rating ?? BUSINESS.rating, count: p.userRatingCount ?? BUSINESS.reviewCount, url: p.googleMapsURI || BUSINESS.reviewsUrl })
        const g = (p.reviews || []).filter(r => r.text).map(r => ({ name: r.authorAttribution?.displayName, photo: r.authorAttribution?.photoURI, rating: r.rating, when: r.relativePublishTimeDescription, text: r.text }))
        if (g.length) setList(g)
      } catch { /* se mantienen las reseñas fijas */ }
    })()
    return () => { dead = true }
  }, [])

  const score = meta.rating.toFixed(1).replace('.', ',')
  return (
    <section className="sec" id="opiniones">
      <div className="wrap">
        <div className="rv-head">
          <div className="head"><span className="kicker">Opiniones</span><h2>Lo que dicen los vecinos</h2>
            <p>Nuestra mejor publicidad son los clientes que repiten y nos recomiendan.</p></div>
          <a className="score" href={meta.url} target="_blank" rel="noopener">
            <span className="big">{score}</span>
            <span><Stars n={meta.rating} /><small>{meta.count} reseñas en Google</small></span>
          </a>
        </div>
        {list.length > 0 ? (
          <div className="revs">
            {list.map((r, i) => (
              <figure className="rev" key={i}>
                <Stars n={r.rating} />
                <blockquote>“{r.text}”</blockquote>
                <figcaption>{r.photo ? <img src={r.photo} alt="" referrerPolicy="no-referrer" /> : <span className="av">{(r.name || '?')[0]}</span>}
                  <span><b>{r.name}</b><small>{r.when ? `${r.when} · ` : ''}Reseña en Google</small></span></figcaption>
              </figure>))}
          </div>
        ) : (
          <div className="rv-empty">
            <p><b>{score} de 5</b> con {meta.count} opiniones de clientes reales en Google.</p>
            <a className="btn dark" href={meta.url} target="_blank" rel="noopener">Leer las reseñas en Google</a>
          </div>
        )}
        <p className="fine center">Reseñas publicadas en Google. <a href={meta.url} target="_blank" rel="noopener">Ver todas o dejar la tuya →</a></p>
      </div>
    </section>
  )
}
