export default function Logo({ light = false, size = 44 }) {
  const navy = light ? '#fff' : '#281473'
  return (
    <span className="logo" style={{ '--n': navy }}>
      <svg width={size} height={size * 0.8} viewBox="0 0 50 40" aria-hidden="true">
        <path d="M3 34C3 18 12 6 25 4 18 12 17 24 19 34z" fill="#281473" style={light ? { fill: '#fff' } : null} />
        <path d="M47 34C47 18 38 6 25 4c7 8 8 20 6 30z" fill="#7ebe1f" />
        <path d="M22 34c0-12 1-22 3-30 2 8 3 18 3 30z" fill="#7ebe1f" opacity=".0" />
      </svg>
      <span className="logo-t"><b>Toldos</b><i>Fernando Nieto</i></span>
    </span>
  )
}
