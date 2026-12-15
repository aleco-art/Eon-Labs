const S = [
  ['Toldos de brazos', 'El clásico para terrazas y patios. Salida amplia, lona a tu gusto y recogida limpia.', 'p05.jpg'],
  ['Toldos cofre', 'La lona queda guardada en un cajón cuando lo recoges. Más duración, menos mantenimiento.', 'p01.jpg'],
  ['Palillería y pérgolas', 'Para cubrir grandes superficies con lona plisada que corre sobre guías.', 'p11.jpg'],
  ['Verticales y screen', 'Cierra porches y balcones del sol y el viento sin perder las vistas.', 'p15.jpg'],
]
export default function Services() {
  return (
    <section className="sec" id="servicios">
      <div className="wrap">
        <div className="head"><span className="kicker">Lo que hacemos</span><h2>Un toldo para cada rincón</h2>
          <p>Y si ya tienes uno: cambiamos lonas, reparamos brazos y motorizamos el que tengas.</p></div>
        <div className="svc">
          {S.map(([t, d, img]) => (
            <article key={t}><div className="svc-img"><img src={`./img/${img}`} alt="" loading="lazy" /></div><h3>{t}</h3><p>{d}</p></article>
          ))}
        </div>
      </div>
    </section>
  )
}
