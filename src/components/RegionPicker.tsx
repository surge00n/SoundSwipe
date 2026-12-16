import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { PROFILES, REGIONS } from '../data/mockTracks'
import { useStore } from '../store/useStore'

export default function RegionPicker() {
  const region = useStore(s => s.region)
  const role = useStore(s => s.role)
  const setRegion = useStore(s => s.setRegion)
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const count = (code: string) => PROFILES.filter(p => p.role !== role && (code === 'INTL' || p.country === code)).length
  const current = REGIONS.find(r => r.code === region)

  return (
    <div ref={root} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Feed region: ${current?.name}`}
        className="press inline-flex h-8 items-center gap-2 rounded-ctrl px-2 text-[13px] text-soft hover:bg-raised hover:text-ink"
      >
        <Globe size={16} strokeWidth={1.5} />
        {current?.name}
        <ChevronDown size={16} strokeWidth={1.5} className={`text-muted transition-transform duration-200 ease-out ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label="Feed region"
            initial={{ opacity: 0, transform: 'translateY(-4px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            exit={{ opacity: 0, transform: 'translateY(-4px)' }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-[calc(100%+4px)] z-40 flex w-56 flex-col gap-0.5 rounded-card border border-line bg-surface p-1 shadow-float"
          >
            {REGIONS.map((r, i) => {
              const active = r.code === region
              return (
                <li key={r.code} className={i === 0 ? 'mb-1 border-b border-line pb-1' : ''}>
                  <button
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setRegion(r.code)
                      setOpen(false)
                    }}
                    className={`flex h-9 w-full items-center gap-2 rounded-ctrl px-2 text-left text-[14px] transition-colors duration-150 ease-out ${
                      active ? 'bg-raised text-ink' : 'text-soft hover:bg-raised hover:text-ink'
                    }`}
                  >
                    <span className="w-8 shrink-0 font-mono text-[12px] text-muted">{r.code === 'INTL' ? <Globe size={16} strokeWidth={1.5} /> : r.code}</span>
                    <span className="flex-1">{r.name}</span>
                    {active ? <Check size={16} strokeWidth={1.5} className="text-pink" /> : <span className="meta">{count(r.code)}</span>}
                  </button>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
