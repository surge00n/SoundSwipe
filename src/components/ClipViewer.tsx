import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Play, Trash2, Volume2, VolumeX } from 'lucide-react'
import { engine } from '../audio/engine'
import { useEngine } from '../audio/useEngine'
import { byId } from '../data/mockTracks'
import { useClipUrl } from '../lib/clipFiles'
import { useStore } from '../store/useStore'
import type { Clip, Profile, Track } from '../types'
import Artwork from './Artwork'
import Spectrum from './Spectrum'

/** Full screen, one clip at a time, swipe up for the next. Used for your clips and for other artists'. */
export default function ClipViewer() {
  const open = useStore(s => s.clipView)
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key={open.owner}
          role="dialog"
          aria-modal="true"
          aria-label="Clips"
          className="absolute inset-0 z-50 bg-black"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <Feed owner={open.owner} start={open.index} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Feed({ owner, start }: { owner: string; start: number }) {
  const close = useStore(s => s.closeClips)
  const clips = useStore(s => s.clips)
  const me = useStore(s => s.me)
  const removeClip = useStore(s => s.removeClip)
  const peer = owner === 'me' ? undefined : byId(owner)
  const count = peer ? peer.tracks.length : clips.length
  const [active, setActive] = useState(start)
  const [muted, setMuted] = useState(false)
  const [asking, setAsking] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const current = Math.min(active, count - 1)

  useEffect(() => {
    // A sample slide has already started its own track by now, so only silence the app for videos.
    if (!peer) engine.pause()
    const el = scroller.current
    if (el) {
      el.scrollTop = start * el.clientHeight
      el.focus({ preventScroll: true })
    }
    return () => engine.pause()
  }, [])

  useEffect(() => {
    if (count === 0) close()
  }, [count, close])

  useEffect(() => setAsking(false), [current])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      const el = scroller.current
      if (!step || !el) return
      e.preventDefault()
      el.scrollTo({ top: (Math.round(el.scrollTop / el.clientHeight) + step) * el.clientHeight, behavior: 'smooth' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  return (
    <>
      <div
        ref={scroller}
        tabIndex={-1}
        onScroll={e => setActive(Math.round(e.currentTarget.scrollTop / e.currentTarget.clientHeight))}
        className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {peer
          ? peer.tracks.map((t, i) => <SampleSlide key={t.title} profile={peer} track={t} index={i} active={i === current} />)
          : clips.map((c, i) => (
              <VideoSlide key={c.id} clip={c} name={me?.name ?? ''} active={i === current} near={Math.abs(i - current) <= 1} muted={muted} onBlocked={() => setMuted(true)} />
            ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 bg-gradient-to-b from-black/60 to-transparent px-3 pb-8 pt-[max(12px,env(safe-area-inset-top))]">
        <RoundButton label="Back to profile" onClick={close}>
          <ArrowLeft size={20} strokeWidth={1.5} />
        </RoundButton>
        {!peer && (
          <RoundButton label={muted ? 'Turn sound on' : 'Turn sound off'} onClick={() => setMuted(m => !m)}>
            {muted ? <VolumeX size={20} strokeWidth={1.5} /> : <Volume2 size={20} strokeWidth={1.5} />}
          </RoundButton>
        )}
        <span className="num ml-auto px-1 font-mono text-[13px] text-white/80">
          {current + 1}/{count}
        </span>
        {!peer &&
          (asking ? (
            <button
              onClick={() => {
                setAsking(false)
                void removeClip(clips[current].id)
              }}
              className="press pointer-events-auto h-11 rounded-full bg-negative px-4 text-[13px] font-medium text-white"
            >
              Delete clip
            </button>
          ) : (
            <RoundButton label="Delete this clip" onClick={() => setAsking(true)}>
              <Trash2 size={18} strokeWidth={1.5} />
            </RoundButton>
          ))}
      </div>
    </>
  )
}

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} className="glass glass-pill press pointer-events-auto relative flex h-11 w-11 items-center justify-center rounded-full text-white">
      {children}
    </button>
  )
}

function Slide({ children, name, caption, note, playing, onToggle, bar }: { children: ReactNode; name: string; caption: string; note?: string; playing: boolean; onToggle: () => void; bar: React.RefObject<HTMLSpanElement> }) {
  return (
    <section className="relative h-full w-full snap-start snap-always overflow-hidden">
      {children}
      <button onClick={onToggle} aria-label={playing ? 'Pause clip' : 'Play clip'} className="absolute inset-0 flex items-center justify-center focus-visible:-outline-offset-4">
        {!playing && (
          <span className="glass glass-pill relative flex h-16 w-16 items-center justify-center rounded-full text-white">
            <Play size={26} fill="currentColor" strokeWidth={0} className="translate-x-0.5" />
          </span>
        )}
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-gradient-to-t from-black/80 to-transparent px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-20">
        <span className="text-[18px] font-semibold leading-6 text-white">{name}</span>
        {caption && <p className="break-words text-[15px] leading-[22px] text-white/90">{caption}</p>}
        {note && <p className="text-[13px] leading-5 text-white/65">{note}</p>}
        <span className="mt-3 block h-[3px] overflow-hidden rounded-full bg-white/25">
          <span ref={bar} className="block h-full origin-left scale-x-0 bg-white" />
        </span>
      </div>
    </section>
  )
}

/** Moves the progress bar without re-rendering the slide. */
function useBar(active: boolean, read: () => number) {
  const bar = useRef<HTMLSpanElement>(null)
  const latest = useRef(read)
  latest.current = read
  useEffect(() => {
    if (!active) return
    let raf = 0
    const tick = () => {
      if (bar.current) bar.current.style.transform = `scaleX(${latest.current() || 0})`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active])
  return bar
}

function VideoSlide({ clip, name, active, near, muted, onBlocked }: { clip: Clip; name: string; active: boolean; near: boolean; muted: boolean; onBlocked: () => void }) {
  const url = useClipUrl(clip.id, near)
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const bar = useBar(active, () => (video.current ? video.current.currentTime / video.current.duration : 0))

  const play = () => {
    const v = video.current
    if (!v) return
    v.play().catch((e: DOMException) => {
      // Some phones only autoplay without sound. Start muted; the sound button turns it back on.
      if (e.name !== 'NotAllowedError' || v.muted) return
      v.muted = true
      onBlocked()
      v.play().catch(() => undefined)
    })
  }

  useEffect(() => {
    const v = video.current
    if (!v || !url) return
    if (active) play()
    else {
      v.pause()
      v.currentTime = 0
    }
  }, [active, url])

  return (
    <Slide name={name} caption={clip.caption} note={url === null ? 'This video is no longer saved on this device.' : undefined} playing={playing || url === undefined} onToggle={() => (playing ? video.current?.pause() : play())} bar={bar}>
      {url ? (
        <video ref={video} src={url} poster={clip.poster ?? undefined} loop playsInline muted={muted} preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        clip.poster && <img src={clip.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
    </Slide>
  )
}

/** Demo artists have no video files, so their clip is their cover moving to their own track. */
function SampleSlide({ profile: p, track, index, active }: { profile: Profile; track: Track; index: number; active: boolean }) {
  const key = `clip:${p.id}:${index}`
  const { key: playingKey, playing } = useEngine()
  const live = playing && playingKey === key
  const bar = useBar(active, () => (engine.key === key ? engine.progress() : 0))

  useEffect(() => {
    if (active) engine.play(key, track.recipe)
  }, [active, key])

  return (
    <Slide name={p.name} caption={track.title} note="Sample clip made from their cover and track" playing={live} onToggle={() => engine.toggle(key, track.recipe)} bar={bar}>
      <motion.div className="absolute inset-0" animate={live ? { scale: [1, 1.18, 1], rotate: [0, 3, 0] } : undefined} transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}>
        <Artwork style={p.art.style} a={p.art.a} b={p.art.b} ground={p.art.ground} seed={p.drop * 31 + index * 7} label={p.name} className="h-full w-full" />
      </motion.div>
      <Spectrum trackKey={key} color={p.art.a} className="absolute inset-x-0 bottom-0 h-3/5 w-full" />
    </Slide>
  )
}
