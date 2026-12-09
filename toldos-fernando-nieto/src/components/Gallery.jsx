const PICS = [['velas.jpg', 'Velas de sombra en un patio', 'Velas en patio de colegio'], ['pergola.jpg', 'Pérgola con lona retráctil blanca', 'Pérgola con lona retráctil'], ['lona.jpg', 'Lona retráctil beige sobre terraza', 'Lona retráctil en terraza'], ['vertical.jpg', 'Toldo vertical naranja en balcón', 'Toldo vertical en balcón']]
export default function Gallery() {
  return (
    <section id="trabajos" className="sec alt">
      <div className="wrap">
        <div className="head"><span className="kicker dark">Trabajos</span><h2>Sombra que se nota</h2></div>
        <div className="gal">
          {PICS.map(([f, alt, cap]) => <figure key={f}><img src={`./img/${f}`} alt={alt} loading="lazy" /><figcaption>{cap}</figcaption></figure>)}
        </div>
      </div>
    </section>
  )
}
