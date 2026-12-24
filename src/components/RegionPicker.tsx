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
        className="glass glass-pill press relative inline-flex h-8 items-center gap-1.5 rounded-full pl-2.5 pr-2 text-[13px] text-white/80 hover:text-white"
      >
        <Globe size={15} strokeWidth={1.5} className="relative z-[2]" />
        <span className="relative z-[2]">{current?.name}</span>
        <ChevronDown size={15} strokeWidth={1.5} className={`relative z-[2] text-white/50 transition-transform duration-200 ease-out ${open ? 'rotate-180' : ''}`} />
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
            className="glass absolute right-0 top-[calc(100%+6px)] z-40 flex w-56 flex-col gap-0.5 rounded-[20px] p-1.5"
          >
            {REGIONS.map((r, i) => {
              const active = r.code === region
              return (
                <li key={r.code} className={i === 0 ? 'mb-1 border-b border-white/[0.08] pb-1' : ''}>
                  <button
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setRegion(r.code)
                      setOpen(false)
                    }}
                    className={`relative z-[2] flex h-9 w-full items-center gap-2 rounded-[14px] px-2 text-left text-[14px] transition-colors duration-150 ease-out ${
                      active ? 'glass-lens text-white' : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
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
