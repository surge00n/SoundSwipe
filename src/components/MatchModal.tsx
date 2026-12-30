import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MessagesSquare } from 'lucide-react'
import { engine } from '../audio/engine'
import { uploadUrl } from '../audio/uploads'
import { useEngine } from '../audio/useEngine'
import { byId, matchRate } from '../data/mockTracks'
import { useStore } from '../store/useStore'
import Artwork from './Artwork'
import MyArt from './MyArt'
import { CoverPlay, SideMark } from './ui'

const EASE = [0.22, 1, 0.36, 1] as const

export default function MatchModal() {
  const id = useStore(s => s.lockModal)
  const me = useStore(s => s.me)
  const dismiss = useStore(s => s.dismissLock)
  const openChat = useStore(s => s.openChat)
  const { key, playing } = useEngine()
  const p = id ? byId(id) : undefined

  const theirKey = p ? `${p.id}:0` : ''
  const firstUpload = me?.uploads[0]
  const myUrl = firstUpload ? uploadUrl(firstUpload.name) : undefined
  const myKey = 'me:demo'

  const playMine = () => {
    if (!me) return
    if (key === myKey && playing) return engine.pause()
    if (myUrl) engine.playFile(myKey, myUrl)
    else engine.play(myKey, me.sketch)
  }
  const playTheirs = () => p && engine.toggle(theirKey, p.tracks[0].recipe)

  useEffect(() => {
    if (!id) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && dismiss()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [id, dismiss])

  return (
    <AnimatePresence>
      {p && me && (
        <motion.div
          key={p.id}
          role="dialog"
          aria-modal="true"
          aria-label={`Match with ${p.name}`}
          className="absolute inset-0 z-50 flex flex-col overflow-y-auto overflow-x-hidden bg-canvas px-4 pb-6 pt-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="ambient left-[-10%] top-[30%] h-[30%] w-[60%] opacity-[0.2]" style={{ backgroundColor: 'var(--accent-pink)' }} />
            <div className="ambient right-[-10%] top-[34%] h-[30%] w-[60%] opacity-[0.2]" style={{ backgroundColor: p.art.a }} />
          </div>
          <motion.div
            className="relative flex flex-col gap-2"
            initial={{ opacity: 0, transform: 'translateY(8px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <h2 className="text-[40px] font-semibold leading-[44px] tracking-[-0.02em]">It's a lock</h2>
            <p className="text-[15px] leading-[22px] text-soft">You and {p.name} both want this collab. Open the studio to swap stems and agree on a split.</p>
          </motion.div>

          <div className="relative my-10 flex h-60 w-full items-center justify-center">
            <motion.div
              className="absolute left-[2%] w-44"
              initial={{ opacity: 0, transform: 'translateX(-24px) rotate(-14deg)' }}
              animate={{ opacity: 1, transform: 'translateX(0px) rotate(-6deg)' }}
              transition={{ duration: 0.4, ease: EASE, delay: 0.08 }}
            >
              <Sleeve label={me.name} sub="You" playing={key === myKey && playing} onPlay={playMine}>
                <MyArt className="h-full w-full" />
              </Sleeve>
            </motion.div>
            <motion.div
              className="absolute right-[2%] w-44"
              initial={{ opacity: 0, transform: 'translateX(24px) rotate(14deg)' }}
              animate={{ opacity: 1, transform: 'translateX(0px) rotate(6deg)' }}
              transition={{ duration: 0.4, ease: EASE, delay: 0.08 }}
            >
              <Sleeve label={p.name} sub={`${p.city}, ${p.country}`} playing={key === theirKey && playing} onPlay={playTheirs}>
                <Artwork style={p.art.style} a={p.art.a} b={p.art.b} ground={p.art.ground} seed={p.drop * 31} label={p.name} className="h-full w-full" />
              </Sleeve>
            </motion.div>
          </div>

          <dl className="glass relative grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 rounded-card p-4">
            <dt className="label">Match rate</dt>
            <dt className="label">Where you meet</dt>
            <dd className="num font-mono text-[28px] leading-8 text-pink">{matchRate(p, me.tags)}%</dd>
            <dd className="self-center truncate text-[15px] leading-5 text-ink">
              {p.genre} × {me.tags[0]}
            </dd>
          </dl>

          <div className="relative mt-auto flex w-full flex-col gap-2 pt-8">
            <button onClick={() => openChat(p.id)} className="btn-primary h-12 w-full rounded-full">
              <MessagesSquare size={18} strokeWidth={1.5} /> Open studio
            </button>
            <button onClick={dismiss} className="btn-ghost h-12 w-full rounded-full">
              Back to the Cave <span className="keycap">Esc</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Sleeve({ children, label, sub, playing, onPlay }: { children: React.ReactNode; label: string; sub: string; playing: boolean; onPlay: () => void }) {
  return (
    <div className="glass relative flex flex-col gap-2 rounded-[26px] p-2">
      <div className="relative aspect-square overflow-hidden rounded-[18px]">
        {children}
        <div className="absolute bottom-2 right-2">
          <CoverPlay playing={playing} onClick={onPlay} label={label} />
        </div>
      </div>
      <div className="flex items-center gap-2 px-1 pb-1">
        <SideMark side="A" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[13px] font-medium leading-4">{label}</span>
          <span className="truncate text-[12px] leading-4 text-muted">{sub}</span>
        </span>
      </div>
    </div>
  )
}
