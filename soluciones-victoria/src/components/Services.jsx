const ITEMS = [
  ['Averías y urgencias', 'Sin luz, saltan los plomos o huele a quemado: lo localizamos y lo arreglamos.'],
  ['Cuadros eléctricos', 'Renovación con magnetotérmicos y diferenciales para tu seguridad.'],
  ['Iluminación y enchufes', 'Puntos de luz, focos LED, mecanismos y tomas donde los necesitas.'],
  ['Boletines y certificados', 'Documentación de tu instalación para contratar o legalizar.'],
  ['Puntos de recarga', 'Instalación de cargador para coche eléctrico en garaje o vivienda.'],
  ['Reformas', 'Instalación eléctrica completa en reformas de vivienda y local.'],
]
export default function Services() {
  return (
    <section id="servicios" className="sec">
      <div className="wrap">
        <div className="head"><span className="kicker dark">Servicios</span><h2>Todo lo eléctrico de tu casa o negocio</h2>
          <p>Un solo profesional, del diagnóstico a la instalación final.</p></div>
        <div className="svc">
          {ITEMS.map(([t, d]) => <article className="scard" key={t}><span className="bolt sm">⚡</span><h3>{t}</h3><p>{d}</p></article>)}
        </div>
        <div className="duo">
          <img src="./img/instalacion.jpg" alt="Electricista instalando cableado en una caja de mecanismos" loading="lazy" />
          <div><h3>Trabajo limpio y seguro</h3><p>Cada instalación se revisa antes de dar corriente. Si hay que abrir pared, lo hacemos con el menor daño posible y lo dejamos recogido.</p></div>
        </div>
      </div>
    </section>
  )
}
