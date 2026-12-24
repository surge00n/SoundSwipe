import { forwardRef, useImperativeHandle, useState } from 'react'
import { animate, motion, useDragControls, useMotionValue, useTransform } from 'framer-motion'
import type { Profile, Verdict } from '../types'
import { matchRate } from '../data/mockTracks'
import { useStore } from '../store/useStore'
import Artwork from './Artwork'
import AudioWaveform from './AudioWaveform'
import Spectrum from './Spectrum'
import { AudioLines } from 'lucide-react'
import { useEngine } from '../audio/useEngine'
import { ROLE_NAME, SIDES, SideMark, Stamp } from './ui'
import TagBarcode, { tagCode } from './TagBarcode'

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
  const side = SIDES[trackIdx] ?? String(trackIdx + 1)
  const { key: playingKey, playing } = useEngine()
  const live = playing && playingKey === key
  const tag = tagCode({ code: profile.code, bpm: track.recipe.bpm, name: profile.name, side })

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
      animate={isTop ? { scale: 1, opacity: 1, translateY: 0 } : { scale: 0.96, opacity: 0, translateY: 8 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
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
      <article className={`glass relative flex h-full flex-col gap-2.5 rounded-[34px] p-3.5 ${isTop ? 'cursor-grab active:cursor-grabbing' : ''}`}>
        <div className="relative min-h-[140px] w-full flex-1 overflow-hidden rounded-[20px] bg-black/40 [max-height:calc(min(100vw,420px)-60px)]">
          <Artwork style={profile.art.style} a={profile.art.a} b={profile.art.b} ground={profile.art.ground} seed={profile.drop * 31 + trackIdx * 7} label={profile.name} className="absolute inset-0 h-full w-full" />
          <Spectrum trackKey={key} color={profile.art.a} className="absolute inset-x-0 bottom-0 h-1/2 w-full" />
          <div className="glass glass-pill absolute right-2.5 top-2.5 flex h-7 items-center gap-1 rounded-full px-2.5" aria-label={`${rate}% match`}>
            <span className="num relative z-[2] font-mono text-[13px] font-bold leading-none text-white">{rate}%</span>
            <span className="relative z-[2] text-[12px] leading-none text-white/75">match</span>
          </div>

          <motion.div className="absolute right-4 top-14" style={{ opacity: lockOpacity }}>
            <Stamp text="Lock" tone="lock" rotate={-12} />
          </motion.div>
          <motion.div className="absolute left-4 top-14" style={{ opacity: passOpacity }}>
            <Stamp text="Pass" tone="pass" rotate={12} />
          </motion.div>
        </div>

        <div className="flex items-end justify-between gap-3 px-1.5">
          <div className="flex min-w-0 flex-col">
            <h2 className="truncate text-[21px] font-semibold leading-[26px] text-white">{profile.name}</h2>
            <span className="num truncate text-[13px] leading-[18px] text-white/60">
              {ROLE_NAME[profile.role]} · {profile.city}, {profile.country}
            </span>
          </div>
          <AudioLines size={18} strokeWidth={1.5} aria-label={live ? 'Playing' : 'Paused'} className={`mb-0.5 shrink-0 transition-colors duration-200 ease-out ${live ? 'text-white' : 'text-white/30'}`} />
        </div>

        {profile.tracks.length > 1 && (
          <div data-nodrag role="group" aria-label="Tracks" className="flex gap-1 rounded-full bg-black/25 p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.35),inset_0_-1px_0_rgba(255,255,255,0.05)]">
            {profile.tracks.map((t, i) => {
              const active = i === trackIdx
              const s = SIDES[i] ?? String(i + 1)
              return (
                <button
                  key={t.title}
                  onClick={() => onTrack(i)}
                  aria-label={`Side ${s}: ${t.title}`}
                  aria-pressed={active}
                  className={`press flex h-8 min-w-0 flex-1 items-center gap-2 rounded-full pl-1.5 pr-3 text-left text-[12px] font-medium tracking-[0.02em] ${
                    active ? 'glass-lens text-white' : 'text-white/45 hover:text-white/70'
                  }`}
                >
                  <SideMark side={s} active={active} />
                  <span className="truncate">{t.title}</span>
                </button>
              )
            })}
          </div>
        )}

        <AudioWaveform trackKey={key} recipe={track.recipe} height={30} />

        <div className="flex h-8 items-center rounded-[12px] bg-white/[0.035] px-3 text-[13px]">
          <span className="text-white/50">BPM</span>
          <span className="num ml-2 font-mono font-bold text-white">{track.recipe.bpm}</span>
          <span aria-hidden className="mx-3 h-4 w-px bg-white/10" />
          <span className="text-white/50">Genre</span>
          <span className="ml-2 truncate font-semibold text-white">{profile.genre}</span>
        </div>

        <div className="flex min-w-0 flex-col px-1.5 text-[13px] leading-[18px]">
          <p className="truncate text-white/80">{vocal && profile.voice ? profile.voice : profile.reference}</p>
          {vocal && <p className="truncate text-white/50">Sounds like {profile.reference.replace(/^REF:\s*/i, '')}</p>}
        </div>

        <div className="flex justify-center border-t border-white/[0.06] pt-2.5">
          <TagBarcode tag={`${profile.id}|${profile.code}|${track.recipe.bpm}|${side}|${t_title(track.title)}`} label={tag} />
        </div>
      </article>
    </motion.div>
  )
})

const t_title = (t: string) => t.toLowerCase()

export default SwipeCard
