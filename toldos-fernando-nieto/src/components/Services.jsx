const ITEMS = [
  ['Toldos de brazos', 'Los clásicos para terrazas, jardines y locales de hostelería.', 'brazos.jpg'],
  ['Velas y palillerías', 'Sombra tensada para patios, piscinas y espacios grandes.', 'velas.jpg'],
  ['Pérgolas con lona', 'Cubren la terraza todo el año, con lona retráctil.', 'pergola.jpg'],
  ['Cortinas y verticales', 'Protegen balcones y ventanas del sol de la tarde.', 'vertical.jpg'],
]
export default function Services() {
  return (
    <section id="servicios" className="sec">
      <div className="wrap">
        <div className="head"><span className="kicker dark">Productos</span><h2>Todo para protegerte del sol</h2>
          <p>Trabajamos para particulares, comunidades y negocios de hostelería, con tejidos de primeras marcas y automatismos.</p></div>
        <div className="grid4">
          {ITEMS.map(([t, d, img]) => (
            <article className="pcard" key={t}>
              <img src={`./img/${img}`} alt={t} loading="lazy" />
              <div><h3>{t}</h3><p>{d}</p></div>
            </article>
          ))}
        </div>
        <p className="extras"><b>También:</b> automatismos, césped artificial, mobiliario de jardín, tumbonas, mesas, sillas, sombrillas y carpas.</p>
      </div>
    </section>
  )
}
