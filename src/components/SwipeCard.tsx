import { forwardRef, useImperativeHandle, useState } from 'react'
import { animate, motion, useDragControls, useMotionValue, useTransform } from 'framer-motion'
import type { Profile, Verdict } from '../types'
import { matchRate } from '../data/mockTracks'
import { useStore } from '../store/useStore'
import Artwork from './Artwork'
import AudioWaveform from './AudioWaveform'
import Spectrum from './Spectrum'
import { Fact, ROLE_NAME, SIDES, SideMark, Stamp } from './ui'

export interface SwipeCardHandle {
  fling: (v: Verdict) => Promise<void>
}

interface Props {
  profile: Profile
  trackIdx: number
  onTrack: (i: number) => void
  isTop: boolean
  onLock: () => void
  onPass: () => void
}

const NO_TAGS: string[] = []
const THRESHOLD = 100
const FLICK_VELOCITY = 550
const EXIT_X = 620

const SwipeCard = forwardRef<SwipeCardHandle, Props>(function SwipeCard({ profile, trackIdx, onTrack, isTop, onLock, onPass }, ref) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-240, 240], [-12, 12])
  const lockOpacity = useTransform(x, [-THRESHOLD, -18], [1, 0])
  const passOpacity = useTransform(x, [18, THRESHOLD], [0, 1])
  const controls = useDragControls()
  const [gone, setGone] = useState(false)
  const tags = useStore(s => s.me?.tags) ?? NO_TAGS
  const track = profile.tracks[trackIdx]
  const key = `${profile.id}:${trackIdx}`
  const rate = matchRate(profile, tags)
  const vocal = profile.role === 'vocalist'

  const fling = async (v: Verdict) => {
    if (gone) return
    setGone(true)
    await animate(x, v === 'lock' ? -EXIT_X : EXIT_X, { duration: 0.22, ease: [0.22, 1, 0.36, 1] })
    if (v === 'lock') onLock()
    else onPass()
  }

  useImperativeHandle(ref, () => ({ fling }))

  return (
    <motion.div
      className="absolute inset-0 touch-none select-none"
      style={{ x, rotate, zIndex: isTop ? 2 : 1 }}
      initial={false}
      animate={isTop ? { scale: 1, opacity: 1, translateY: 0 } : { scale: 0.96, opacity: 0.5, translateY: 8 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      drag={isTop && !gone ? 'x' : false}
      dragListener={false}
      dragControls={controls}
      dragMomentum={false}
      dragElastic={0.9}
      dragSnapToOrigin
      onPointerDown={e => {
        if (!isTop || gone) return
        if ((e.target as HTMLElement).closest('[data-nodrag]')) return
        controls.start(e)
      }}
      onDragEnd={(_, info) => {
        if (info.offset.x < -THRESHOLD || info.velocity.x < -FLICK_VELOCITY) void fling('lock')
        else if (info.offset.x > THRESHOLD || info.velocity.x > FLICK_VELOCITY) void fling('pass')
      }}
    >
      <article className={`relative flex h-full flex-col gap-4 rounded-panel border border-line bg-surface p-3 ${isTop ? 'cursor-grab active:cursor-grabbing' : ''}`}>
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-[8px]">
          <Artwork style={profile.art.style} a={profile.art.a} b={profile.art.b} ground={profile.art.ground} seed={profile.drop * 31 + trackIdx * 7} label={profile.name} className="absolute inset-0 h-full w-full" />
          <Spectrum trackKey={key} color={profile.art.a} className="absolute inset-x-0 bottom-0 h-1/2 w-full" />
          <div className="absolute right-2 top-2 flex h-8 items-baseline gap-1 rounded-tag bg-canvas/85 px-2 pt-[7px]" aria-label={`${rate}% match`}>
            <span className="num font-mono text-[15px] leading-4 text-pink">{rate}%</span>
            <span className="text-[12px] leading-4 text-soft">match</span>
          </div>

          <motion.div className="absolute right-4 top-16" style={{ opacity: lockOpacity }}>
            <Stamp text="Lock" tone="lock" rotate={-12} />
          </motion.div>
          <motion.div className="absolute left-4 top-16" style={{ opacity: passOpacity }}>
            <Stamp text="Pass" tone="pass" rotate={12} />
          </motion.div>
        </div>

        <div className="flex flex-col gap-1 px-1">
          <h2 className="truncate text-[22px] font-semibold leading-7">{profile.name}</h2>
          <span className="truncate text-[13px] leading-5 text-soft">
            {ROLE_NAME[profile.role]} · {profile.city}, {profile.country}
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {profile.tracks.length > 1 && (
            <div data-nodrag role="group" aria-label="Tracks" className="flex gap-1 rounded-ctrl bg-canvas p-1">
              {profile.tracks.map((t, i) => {
                const active = i === trackIdx
                const side = SIDES[i] ?? String(i + 1)
                return (
                  <button
                    key={t.title}
                    onClick={() => onTrack(i)}
                    aria-label={`Side ${side}: ${t.title}`}
                    aria-pressed={active}
                    className={`press flex h-8 min-w-0 flex-1 items-center gap-2 rounded-tag px-2 text-left text-[13px] ${
                      active ? 'bg-raised text-ink shadow-top' : 'text-muted hover:text-soft'
                    }`}
                  >
                    <SideMark side={side} active={active} />
                    <span className="truncate">{t.title}</span>
                  </button>
                )
              })}
            </div>
          )}

          <AudioWaveform trackKey={key} recipe={track.recipe} />
        </div>

        <div className="flex flex-col gap-3 border-t border-line px-1 pt-3">
          <div className="grid grid-cols-[72px_1fr] gap-4">
            <Fact label="BPM" value={track.recipe.bpm} />
            <Fact label="Genre" value={profile.genre} mono={false} />
          </div>
          <div className="flex min-w-0 flex-col">
            <p className="truncate text-[13px] leading-5 text-soft">{vocal && profile.voice ? profile.voice : profile.reference}</p>
            {vocal && <p className="truncate text-[13px] leading-5 text-muted">Sounds like {profile.reference.replace(/^REF:\s*/i, '')}</p>}
          </div>
        </div>
      </article>
    </motion.div>
  )
})

export default SwipeCard
