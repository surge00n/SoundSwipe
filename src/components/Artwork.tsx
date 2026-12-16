import { memo, useMemo } from 'react'
import type { ArtStyle } from '../types'

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0
    return a / 4294967296
  }
}

/** Sleeve palettes for covers that have no artist palette (your own drops and sketch). Ink, accent, ground. */
export const SLEEVES = [
  { a: '#FF2E93', b: '#F2EFE6', ground: '#151515' },
  { a: '#F2EFE6', b: '#E4572E', ground: '#1B1A19' },
  { a: '#FFB000', b: '#3A86FF', ground: '#121826' },
  { a: '#C8F169', b: '#F2EFE6', ground: '#18221A' },
  { a: '#E9C46A', b: '#E76F51', ground: '#2A1D17' },
  { a: '#4CC9F0', b: '#F9C74F', ground: '#0D1B2A' },
] as const

export const ART_STYLES = ['vinyl', 'shard', 'halftone', 'orbit', 'stack', 'glyph'] as const

interface Props {
  style: ArtStyle
  a: string
  b: string
  ground?: string
  seed: number
  label: string
  className?: string
}

/** Generative record sleeve. Each artist has their own palette, so covers carry the color of the app. */
function Artwork({ style, a, b, ground = '#151515', seed, label, className = '' }: Props) {
  const shapes = useMemo(() => {
    const r = rng(seed)
    const id = `g${seed}`
    switch (style) {
      case 'vinyl':
        return (
          <>
            <circle cx="118" cy="104" r="92" fill="#0b0b0b" />
            {Array.from({ length: 18 }, (_, i) => (
              <circle key={i} cx="118" cy="104" r={30 + i * 3.4} fill="none" stroke={i % 5 === 0 ? a : 'rgba(255,255,255,0.08)'} strokeWidth={i % 5 === 0 ? 0.8 : 0.5} opacity={0.9} />
            ))}
            <circle cx="118" cy="104" r="26" fill={b} />
            <circle cx="118" cy="104" r="3" fill="#0b0b0b" />
            <path d="M118 78 A26 26 0 0 1 144 104 L118 104 Z" fill={a} />
            <rect x="0" y="150" width="200" height="50" fill={`url(#${id})`} opacity="0.85" />
          </>
        )
      case 'shard':
        return (
          <>
            {Array.from({ length: 9 }, (_, i) => {
              const cx = r() * 200
              const cy = r() * 200
              const pts = Array.from({ length: 3 + Math.floor(r() * 2) }, () => `${cx + (r() - 0.5) * 140},${cy + (r() - 0.5) * 140}`).join(' ')
              return <polygon key={i} points={pts} fill={i % 3 === 0 ? a : i % 3 === 1 ? b : 'none'} stroke={i % 3 === 2 ? a : 'none'} strokeWidth="1.2" opacity={0.25 + r() * 0.6} style={{ mixBlendMode: 'screen' }} />
            })}
            <line x1="0" y1="200" x2="200" y2="0" stroke="#f2efe6" strokeWidth="0.6" strokeDasharray="2 5" />
          </>
        )
      case 'halftone':
        return (
          <>
            {Array.from({ length: 15 }, (_, y) =>
              Array.from({ length: 15 }, (_, x) => {
                const d = Math.hypot(x - 10, y - 5) / 15
                const rad = Math.max(0.4, 6.2 * (1 - d))
                return <circle key={`${x}-${y}`} cx={7 + x * 13.2} cy={7 + y * 13.2} r={rad} fill={(x + y) % 4 === 0 ? b : a} opacity={0.85} />
              }),
            )}
            <rect x="18" y="118" width="70" height="64" fill={ground} />
            <rect x="18" y="118" width="70" height="64" fill="none" stroke={b} strokeWidth="1.5" />
          </>
        )
      case 'orbit':
        return (
          <>
            {Array.from({ length: 7 }, (_, i) => (
              <ellipse key={i} cx="100" cy="100" rx={92 - i * 6} ry={26 + i * 4} fill="none" stroke={i % 2 ? a : b} strokeWidth="1" transform={`rotate(${i * 26 + r() * 10} 100 100)`} opacity={0.9 - i * 0.08} />
            ))}
            <circle cx="100" cy="100" r="16" fill={a} />
            <circle cx={40 + r() * 120} cy={30 + r() * 40} r="5" fill={b} />
            <circle cx={40 + r() * 120} cy={130 + r() * 40} r="3" fill="#f2efe6" />
          </>
        )
      case 'stack':
        return (
          <>
            {Array.from({ length: 6 }, (_, i) => (
              <g key={i} transform={`translate(${100 + (r() - 0.5) * 30} ${160 - i * 24}) rotate(${(r() - 0.5) * 16})`}>
                <rect x="-62" y="-11" width="124" height="22" fill={i % 2 ? ground : 'rgba(255,255,255,0.06)'} stroke={i % 2 ? a : b} strokeWidth="1" />
                <rect x="-62" y="-11" width="22" height="22" fill={i % 2 ? a : b} />
                <text x="-14" y="4" fontFamily="Space Mono" fontSize="8" fill="rgba(242,239,230,0.6)">{`US ${7 + i}.5 · 0${i + 1}`}</text>
              </g>
            ))}
          </>
        )
      case 'glyph':
        return (
          <>
            <text x="-6" y="190" fontFamily="Bricolage Grotesque" fontWeight="600" fontSize="230" fill={a} opacity="0.9">
              {label.replace(/[^A-Za-z]/g, '').charAt(0).toUpperCase()}
            </text>
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} x="0" y={i * 17} width="200" height="5" fill={ground} />
            ))}
            <polygon points="140,20 190,20 190,70" fill={b} />
          </>
        )
    }
  }, [style, a, b, ground, seed, label])

  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <linearGradient id={`g${seed}`} x1="0" x2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="200" height="200" fill={ground} />
      {shapes}
    </svg>
  )
}

export default memo(Artwork)
