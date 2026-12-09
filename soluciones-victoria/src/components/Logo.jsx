export default function Logo({ light = false, size = 40 }) {
  return (
    <span className="logo" style={{ '--n': light ? '#fff' : '#c2410c' }}>
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19" fill="#f26a0f" />
        <path d="M23 5 11 22h8l-2 13 12-18h-8z" fill="#fff" />
      </svg>
      <span className="logo-t"><b>Soluciones</b><i>Victoria</i></span>
    </span>
  )
}
