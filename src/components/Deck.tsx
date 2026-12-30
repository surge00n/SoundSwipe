import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Pause, Play, X } from 'lucide-react'
import { engine } from '../audio/engine'
import { useEngine } from '../audio/useEngine'
import { REGIONS } from '../data/mockTracks'
import { useFeed, useStore } from '../store/useStore'
import type { Verdict } from '../types'
import SwipeCard, { type SwipeCardHandle } from './SwipeCard'

export default function Deck() {
  const feed = useFeed()
  const decide = useStore(s => s.decide)
  const lockModal = useStore(s => s.lockModal)
  const [picked, setPicked] = useState<Record<string, number>>({})
  const topRef = useRef<SwipeCardHandle>(null)
  const busy = useRef(false)
  const top = feed[0]
  const trackIdx = top ? picked[top.id] ?? 0 : 0
  const setTrackIdx = (i: number) => top && setPicked(p => ({ ...p, [top.id]: i }))
  const { key: playingKey, playing } = useEngine()
  const topKey = top ? `${top.id}:${trackIdx}` : null

  useEffect(() => {
    if (!top || lockModal) return
    const k = `${top.id}:${trackIdx}`
    if (engine.key !== k) engine.play(k, top.tracks[trackIdx].recipe)
    else if (!engine.playing) engine.play(k, top.tracks[trackIdx].recipe, engine.progress())
  }, [top?.id, trackIdx, lockModal])

  useEffect(() => {
    if (!top) engine.stop()
  }, [top])

  const act = useCallback(async (v: Verdict) => {
    if (busy.current || !topRef.current) return
    busy.current = true
    await topRef.current.fling(v)
    busy.current = false
  }, [])

  const togglePlay = useCallback(() => {
    if (!top || !topKey) return
    engine.toggle(topKey, top.tracks[trackIdx].recipe)
  }, [top, topKey, trackIdx])

  const isPlaying = playing && playingKey === topKey

  // Keyboard follows the same rule as the buttons and the swipe: left locks, right passes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = useStore.getState()
      if (st.lockModal || st.dropOpen) return
      const target = e.target as HTMLElement
      if (target.closest('input, textarea, select')) return
      if (e.key === 'ArrowLeft') void act('lock')
      else if (e.key === 'ArrowRight') void act('pass')
      else if (e.code === 'Space' && !target.closest('button')) togglePlay()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [act, togglePlay])

  return (
    <div className="relative flex h-full flex-col gap-3 px-4 pb-2 pt-1">
      {top && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="ambient left-[10%] top-[12%] h-[52%] w-[80%] opacity-[0.16]" style={{ backgroundColor: top.art.a }} />
          <div className="ambient bottom-[-6%] left-[25%] h-[18%] w-[50%] opacity-[0.1]" style={{ backgroundColor: top.art.b }} />
        </div>
      )}
      <div className="relative min-h-0 flex-1">
        {top ? (
          feed
            .slice(0, 2)
            .reverse()
            .map(p => {
              const isTop = p.id === top.id
              return (
                <SwipeCard
                  key={p.id}
                  ref={isTop ? topRef : undefined}
                  profile={p}
                  trackIdx={isTop ? trackIdx : 0}
                  onTrack={setTrackIdx}
                  isTop={isTop}
                  onLock={() => decide(p.id, 'lock')}
                  onPass={() => decide(p.id, 'pass')}
                />
              )
            })
        ) : (
          <EmptyCrate />
        )}
      </div>

      <div className="relative flex items-start justify-center gap-10">
        {/* The good side is on the left: Lock left, Pass right, matching the swipe. */}
        <CtrlButton label="Lock" onClick={() => act('lock')} disabled={!top} className="h-14 w-14 bg-pink text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-2px_0_rgba(0,0,0,0.15),0_10px_28px_rgba(255,34,122,0.38)] hover:bg-pink-hover">
          <Check size={24} strokeWidth={2} />
        </CtrlButton>
        <CtrlButton label={isPlaying ? 'Pause' : 'Play'} onClick={togglePlay} disabled={!top} className="relative h-16 w-16 bg-white text-canvas shadow-[inset_0_-2px_0_rgba(0,0,0,0.12),0_10px_28px_rgba(255,255,255,0.12)]" ring={<ProgressRing trackKey={topKey} />}>
          {isPlaying ? <Pause size={24} fill="currentColor" strokeWidth={0} /> : <Play size={24} fill="currentColor" strokeWidth={0} className="translate-x-0.5" />}
        </CtrlButton>
        <CtrlButton label="Pass" onClick={() => act('pass')} disabled={!top} className="glass relative h-14 w-14 text-white/80 hover:text-white">
          <X size={24} strokeWidth={1.5} className="relative z-[2]" />
        </CtrlButton>
      </div>
    </div>
  )
}

function CtrlButton({
  children,
  label,
  onClick,
  disabled,
  className,
  ring,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
  className: string
  ring?: React.ReactNode
}) {
  return (
    <div className="flex w-16 flex-col items-center gap-1">
      <div className="relative flex h-[68px] items-center">
        {ring}
        <button aria-label={label} onClick={onClick} disabled={disabled} className={`press flex items-center justify-center rounded-full ${className}`}>
          {children}
        </button>
      </div>
      <span className="text-[12px] leading-4 text-white/55">{label}</span>
    </div>
  )
}

/** Thin ring around the play button that follows playback progress. */
function ProgressRing({ trackKey }: { trackKey: string | null }) {
  const arc = useRef<SVGCircleElement>(null)
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const p = trackKey && engine.key === trackKey ? engine.progress() : 0
      arc.current?.setAttribute('stroke-dasharray', `${(p * 100).toFixed(2)} 100`)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [trackKey])
  return (
    <svg aria-hidden className="pointer-events-none absolute -inset-1 -rotate-90" viewBox="0 0 72 72">
      <circle cx="36" cy="36" r="35" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
      <circle ref={arc} cx="36" cy="36" r="35" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.5" strokeLinecap="round" pathLength={100} strokeDasharray="0 100" />
    </svg>
  )
}

function EmptyCrate() {
  const region = useStore(s => s.region)
  const setRegion = useStore(s => s.setRegion)
  const clearPasses = useStore(s => s.clearPasses)
  const name = REGIONS.find(r => r.code === region)?.name
  const local = region !== 'INTL'
  return (
    <div className="glass relative flex h-full flex-col items-center justify-center gap-4 rounded-[34px] px-8 text-center">
      <h3 className="text-[22px] font-semibold leading-7">{local ? `No more drops in ${name}` : 'You heard every drop'}</h3>
      <p className="max-w-[260px] text-[15px] leading-[22px] text-soft">
        {local ? 'Widen the search to every country, or revisit the ones you passed on.' : 'Revisit the ones you passed on, or check back later for new drops.'}
      </p>
      <div className="flex flex-col gap-2 pt-2">
        {local && (
          <button onClick={() => setRegion('INTL')} className="btn-primary h-11 rounded-full px-5">
            Show international
          </button>
        )}
        <button onClick={clearPasses} className="btn-ghost h-11 rounded-full px-5">
          Revisit passes
        </button>
      </div>
    </div>
  )
}
