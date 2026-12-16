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

  return (
    <div className="flex h-full flex-col gap-4 px-3 pb-4 pt-1">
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

      <div className="flex items-start justify-center gap-10">
        <CtrlButton label="Pass" onClick={() => act('pass')} disabled={!top} className="h-14 w-14 border border-line bg-raised text-soft shadow-top hover:bg-hover hover:text-ink">
          <X size={24} strokeWidth={1.5} />
        </CtrlButton>
        <CtrlButton label={isPlaying ? 'Pause' : 'Play'} onClick={togglePlay} disabled={!top} className="relative h-16 w-16 bg-ink text-canvas" ring={<ProgressRing trackKey={topKey} />}>
          {isPlaying ? <Pause size={24} fill="currentColor" strokeWidth={0} /> : <Play size={24} fill="currentColor" strokeWidth={0} className="translate-x-0.5" />}
        </CtrlButton>
        <CtrlButton label="Lock" onClick={() => act('lock')} disabled={!top} className="h-14 w-14 bg-pink text-canvas hover:bg-pink-hover">
          <Check size={24} strokeWidth={2} />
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
    <div className="flex w-16 flex-col items-center gap-2">
      <div className="relative flex h-16 items-center">
        {ring}
        <button aria-label={label} onClick={onClick} disabled={disabled} className={`press flex items-center justify-center rounded-full ${className}`}>
          {children}
        </button>
      </div>
      <span className="text-[12px] leading-4 text-muted">{label}</span>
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
      <circle cx="36" cy="36" r="35" fill="none" stroke="rgba(237,237,237,0.08)" strokeWidth="1.5" />
      <circle ref={arc} cx="36" cy="36" r="35" fill="none" stroke="rgba(237,237,237,0.6)" strokeWidth="1.5" strokeLinecap="round" pathLength={100} strokeDasharray="0 100" />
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
    <div className="flex h-full flex-col items-center justify-center gap-4 rounded-panel border border-dashed border-line px-8 text-center">
      <h3 className="text-[22px] font-semibold leading-7">{local ? `No more drops in ${name}` : 'You heard every drop'}</h3>
      <p className="max-w-[260px] text-[15px] leading-[22px] text-soft">
        {local ? 'Widen the search to every country, or revisit the ones you passed on.' : 'Revisit the ones you passed on, or check back later for new drops.'}
      </p>
      <div className="flex flex-col gap-2 pt-2">
        {local && (
          <button onClick={() => setRegion('INTL')} className="btn-primary h-11 px-5">
            Show international
          </button>
        )}
        <button onClick={clearPasses} className="btn-ghost h-11 px-5">
          Revisit passes
        </button>
      </div>
    </div>
  )
}
