import { useStore } from '../store/useStore'
import Artwork, { SLEEVES } from './Artwork'

export function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export default function MyArt({ className = '' }: { className?: string }) {
  const me = useStore(s => s.me)
  const role = useStore(s => s.role)
  if (!me) return null
  const sleeve = role === 'producer' ? SLEEVES[0] : SLEEVES[1]
  return <Artwork style={role === 'producer' ? 'glyph' : 'orbit'} {...sleeve} seed={hash(me.name) % 100000} label={me.name} className={className} />
}
