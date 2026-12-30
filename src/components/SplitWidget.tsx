import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, X } from 'lucide-react'
import { useStore } from '../store/useStore'
import type { Split } from '../types'

const TERMS = ['Credit both on DSPs', 'No release without mutual OK', 'Stems shared after lock', 'Each side can pitch to labels']
const PRESETS = [50, 60, 40]

export function SplitComposer({ matchId, onClose }: { matchId: string; onClose: () => void }) {
  const propose = useStore(s => s.proposeSplit)
  const role = useStore(s => s.role)
  const [prod, setProd] = useState(50)
  const [pub, setPub] = useState(50)
  const [terms, setTerms] = useState<string[]>([TERMS[0], TERMS[2]])

  const submit = () => {
    propose(matchId, { producerPct: prod, publishingPct: pub, terms })
    onClose()
  }

  return (
    <motion.div
      className="glass glass-sheet absolute inset-x-0 bottom-0 z-20 flex flex-col gap-5 rounded-t-panel px-4 pb-6 pt-5"
      initial={{ transform: 'translateY(100%)' }}
      animate={{ transform: 'translateY(0%)' }}
      exit={{ transform: 'translateY(100%)' }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[18px] font-semibold leading-6">Split sheet</span>
        <button onClick={onClose} aria-label="Close split sheet" className="press flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:bg-white/[0.08] hover:text-white">
          <X size={18} strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex gap-1 rounded-full bg-black/25 p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]" role="group" aria-label="Presets">
        {PRESETS.map(v => {
          const on = prod === v && pub === v
          return (
            <button
              key={v}
              onClick={() => {
                setProd(v)
                setPub(v)
              }}
              aria-pressed={on}
              className={`press num h-8 flex-1 rounded-full font-mono text-[13px] ${on ? 'glass-lens text-white' : 'text-white/50 hover:text-white/80'}`}
            >
              {v}/{100 - v}
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-4">
        <Slider label="Master royalties" value={prod} onChange={setProd} you={role} />
        <Slider label="Publishing" value={pub} onChange={setPub} you={role} />
      </div>

      <div className="flex flex-col gap-2">
        {TERMS.map(t => {
          const on = terms.includes(t)
          return (
            <button key={t} onClick={() => setTerms(cur => (on ? cur.filter(x => x !== t) : [...cur, t]))} aria-pressed={on} className="flex h-7 items-center gap-3 text-left text-[15px]">
              <span className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors duration-150 ease-out ${on ? 'border-pink bg-pink text-canvas' : 'border-muted'}`}>
                {on && <Check size={12} strokeWidth={2.5} />}
              </span>
              <span className={on ? 'text-ink' : 'text-soft'}>{t}</span>
            </button>
          )
        })}
      </div>

      <button onClick={submit} className="btn-primary h-12 w-full rounded-full">
        Send split sheet
      </button>
    </motion.div>
  )
}

function Slider({ label, value, onChange, you }: { label: string; value: number; onChange: (v: number) => void; you: string | null }) {
  return (
    <div data-nodrag className="flex flex-col gap-2">
      <span className="text-[13px] leading-5 text-soft">{label}</span>
      <input
        type="range"
        min={10}
        max={90}
        step={5}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        aria-label={label}
        className="split-range w-full"
        style={{ ['--p' as string]: `${((value - 10) / 80) * 100}%` }}
      />
      <div className="num flex justify-between font-mono text-[12px] leading-4">
        <span className={you === 'producer' ? 'text-ink' : 'text-muted'}>
          Producer {value}%{you === 'producer' ? ' (you)' : ''}
        </span>
        <span className={you === 'vocalist' ? 'text-ink' : 'text-muted'}>
          Vocalist {100 - value}%{you === 'vocalist' ? ' (you)' : ''}
        </span>
      </div>
    </div>
  )
}

/** The split sheet as a printed ticket on paper, stamped once both sides sign. */
export function SplitTicket({ split, mine }: { split: Split; mine: boolean }) {
  const accept = useStore(s => s.acceptSplit)
  const locked = split.status === 'locked'
  const canSign = !locked && split.by === 'them'
  return (
    <div className="ticket relative my-2 w-[88%] self-center rounded-[4px] bg-paper px-6 py-4 text-paper-ink">
      <div className="flex items-baseline justify-between">
        <span className="text-[15px] font-semibold leading-5">Split sheet</span>
        <span className="num font-mono text-[12px] opacity-60">No. {split.id.split(':')[1].toUpperCase().slice(0, 5)}</span>
      </div>
      <div className="perf-x my-3 h-1" />
      <div className="flex flex-col gap-3">
        <Row k="Master" a={split.producerPct} />
        <Row k="Publishing" a={split.publishingPct} />
      </div>
      <ul className="mt-3 flex flex-col gap-0.5">
        {split.terms.map(t => (
          <li key={t} className="text-[13px] leading-5 opacity-75">
            {t}
          </li>
        ))}
      </ul>
      <div className="perf-x my-3 h-1" />
      <div className="flex min-h-9 items-center justify-between">
        <span className="text-[12px] opacity-60">{mine ? 'Sent by you' : 'Sent by them'}</span>
        {locked ? (
          <span className="-rotate-6 rounded-tag border-2 border-stamp-ink px-2 py-0.5 font-mono text-[13px] font-bold uppercase text-stamp-ink">Signed</span>
        ) : canSign ? (
          <button onClick={() => accept(split.id)} className="btn-paper h-9 px-4 text-[13px]">
            Accept and sign
          </button>
        ) : (
          <span className="text-[12px] opacity-60">Waiting for their signature</span>
        )}
      </div>
    </div>
  )
}

function Row({ k, a }: { k: string; a: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="num flex justify-between font-mono text-[12px] leading-4">
        <span className="opacity-60">{k}</span>
        <span>
          Producer {a} · Vocalist {100 - a}
        </span>
      </div>
      <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
        <div className="rounded-full bg-paper-ink" style={{ width: `${a}%` }} />
        <div className="flex-1 rounded-full bg-paper-ink/25" />
      </div>
    </div>
  )
}
