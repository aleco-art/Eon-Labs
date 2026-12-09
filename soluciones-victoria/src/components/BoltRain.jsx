import { useMemo } from 'react'

/* Rayitos que titilan y caen muy despacio. Decorativo, sin interacción. */
export default function BoltRain({ color = '#f26a0f', opacity = 0.2, count = 14 }) {
  const bolts = useMemo(() => Array.from({ length: count }, (_, i) => {
    const r = (a, b) => a + Math.random() * (b - a)
    return {
      left: `${(i / count) * 100 + r(-3, 3)}%`, s: `${r(12, 26).toFixed(0)}px`, d: `${r(16, 30).toFixed(1)}s`,
      w: `${(-r(0, 30)).toFixed(1)}s`, f: `${r(2.6, 5.5).toFixed(1)}s`, x: `${r(-40, 40).toFixed(0)}px`,
      r: `${r(-16, 16).toFixed(0)}deg`, o: (opacity * r(0.6, 1)).toFixed(2),
    }
  }), [count, opacity])
  return (
    <div className="bolt-rain" aria-hidden="true">
      {bolts.map((b, i) => (
        <i key={i} className="rb" style={{ left: b.left, '--s': b.s, '--d': b.d, '--w': b.w, '--f': b.f, '--x': b.x, '--r': b.r, '--o': b.o, '--c': color }} />
      ))}
    </div>
  )
}
