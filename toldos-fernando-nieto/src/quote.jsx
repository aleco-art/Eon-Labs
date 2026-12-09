import { createContext, useContext, useMemo, useState } from 'react'
import { PRODUCTS, FABRICS, MOTORS, ZONES, INSTALL, MIN_M2 } from './config'

const Ctx = createContext(null)
export const useQuote = () => useContext(Ctx)

const initial = {
  product: PRODUCTS[0], width: 4, projection: 3, fabric: FABRICS[0], motor: MOTORS[0],
  install: true, tall: false, zone: ZONES[0], date: null, slot: null, photos: [], name: '', note: '',
}

const r10 = n => Math.round(n / 10) * 10

export function computeEstimate(q) {
  const w = +q.width, p = +q.projection
  if (!(w >= 0.5 && w <= 15 && p >= 0.5 && p <= 8)) return null
  const m2 = w * p
  const billed = Math.max(m2, MIN_M2)
  const [pLo, pHi] = q.product.price
  const lines = []
  let lo = pLo * billed * q.fabric.f, hi = pHi * billed * q.fabric.f
  lines.push(['Toldo y tejido', lo, hi])
  if (!q.product.noMotor && q.motor.add[1]) {
    lo += q.motor.add[0]; hi += q.motor.add[1]; lines.push(['Motorización', q.motor.add[0], q.motor.add[1]])
  }
  let iLo = 0, iHi = 0
  if (q.install) {
    iLo = INSTALL.base[0] + INSTALL.perM2[0] * billed + (q.tall ? INSTALL.tall[0] : 0) + q.zone.add[0]
    iHi = INSTALL.base[1] + INSTALL.perM2[1] * billed + (q.tall ? INSTALL.tall[1] : 0) + q.zone.add[1]
    lo += iLo; hi += iHi; lines.push(['Montaje y desplazamiento', iLo, iHi])
  }
  return { m2, billed, lo: r10(lo), hi: r10(hi), lines }
}

export function QuoteProvider({ children }) {
  const [q, setQ] = useState(initial)
  const api = useMemo(() => ({
    q, est: computeEstimate(q),
    set: patch => setQ(s => ({ ...s, ...patch })),
    addPhotos: files => setQ(s => ({ ...s, photos: [...s.photos, ...files].slice(0, 6) })),
    removePhoto: i => setQ(s => ({ ...s, photos: s.photos.filter((_, k) => k !== i) })),
  }), [q])
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
