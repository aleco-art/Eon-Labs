export default function Logo({ light = false, size = 40 }) {
  return (
    <span className="logo" style={{ '--n': light ? '#fff' : '#0f2a52' }}>
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19" fill="#f6a21a" />
        <path d="M23 5 11 22h8l-2 13 12-18h-8z" fill="#0f2a52" />
      </svg>
      <span className="logo-t"><b>Soluciones</b><i>Victoria</i></span>
    </span>
  )
}
