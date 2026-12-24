import { memo, useMemo } from 'react'

/** FNV-1a, then a small xorshift stream, so the same tag always draws the same bars. */
function stream(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  let x = h >>> 0 || 1
  return () => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return (x >>> 0) / 4294967296
  }
}

const GUARD = [2, 1, 1, 1, 2] // bar, gap, bar, gap, bar: the start and stop guards

/**
 * Deterministic barcode for a drop: each tag draws its own pattern, in the spirit of Code 128,
 * with guard bars on both ends. Pure SVG, no library.
 */
function TagBarcode({ tag, label, width = 132, height = 18, className = '' }: { tag: string; label: string; width?: number; height?: number; className?: string }) {
  const bars = useMemo(() => {
    const r = stream(tag)
    // Modules: alternate bar and gap widths of 1 to 3 units between the guards.
    const mods: number[] = [...GUARD, 1]
    let units = mods.reduce((a, b) => a + b, 0)
    const target = 96
    while (units < target - 6) {
      const w = 1 + Math.floor(r() * (mods.length % 2 === 0 ? 3 : 2.4))
      mods.push(w)
      units += w
    }
    if (mods.length % 2 === 0) mods.push(1)
    mods.push(1, ...GUARD)
    units = mods.reduce((a, b) => a + b, 0)
    const unit = width / units
    const out: { x: number; w: number; tall: boolean }[] = []
    let x = 0
    mods.forEach((m, i) => {
      if (i % 2 === 0) {
        const guard = i < GUARD.length || i >= mods.length - GUARD.length
        out.push({ x: x * unit, w: m * unit, tall: guard })
      }
      x += m
    })
    return out
  }, [tag, width])

  return (
    <div className={`flex flex-col items-center gap-1 ${className}`} role="img" aria-label={`Tag ${label}`}>
      <svg width={width} height={height + 2} viewBox={`0 0 ${width} ${height + 2}`} aria-hidden className="block">
        {bars.map((b, i) => (
          <rect key={i} x={b.x} y={0} width={b.w} height={b.tall ? height + 2 : height} fill="rgba(255, 255, 255, 0.6)" />
        ))}
      </svg>
      <span className="font-mono text-[8.5px] uppercase leading-3 tracking-[0.16em] text-white/[0.42]">{label}</span>
    </div>
  )
}

export default memo(TagBarcode)

/** Short, readable tag code for a drop, like SS · BER · 150 · YUNO-A. */
export function tagCode(parts: { code: string; bpm: number; name: string; side: string }) {
  const slug = parts.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4)
  return `SS · ${parts.code} · ${parts.bpm} · ${slug}-${parts.side}`
}
