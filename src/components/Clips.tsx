import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Play, Plus, X } from 'lucide-react'
import { engine } from '../audio/engine'
import { CAPTION_MAX, CLIP_MAX_COUNT, CLIP_MAX_SECONDS, readClip, type ClipDraft } from '../lib/readClip'
import { useStore } from '../store/useStore'
import type { Profile } from '../types'
import Artwork from './Artwork'

const RAIL = '-mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
const TILE = 'press relative aspect-[9/16] w-[124px] shrink-0 snap-start overflow-hidden rounded-[18px] bg-black/40 text-left'

function TileInfo({ caption, meta }: { caption: string; meta: string }) {
  return (
    <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 bg-gradient-to-t from-black/80 to-transparent px-2.5 pb-2.5 pt-10">
      {caption && <span className="line-clamp-2 text-[12px] font-medium leading-4 text-white">{caption}</span>}
      <span className="num flex items-center gap-1 font-mono text-[11px] leading-4 text-white/75">
        <Play aria-hidden size={10} fill="currentColor" strokeWidth={0} /> {meta}
      </span>
    </span>
  )
}

/** Clips on My tag: the add tile comes first, on the left. */
export function MyClips() {
  const clips = useStore(s => s.clips)
  const openClips = useStore(s => s.openClips)
  const [draft, setDraft] = useState<ClipDraft | null>(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')
  const full = clips.length >= CLIP_MAX_COUNT

  const pick = async (file?: File) => {
    if (!file) return
    setError('')
    setReading(true)
    try {
      engine.pause()
      setDraft(await readClip(file))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setReading(false)
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[18px] font-semibold leading-6">Your clips</h2>
        <span className="meta">
          {clips.length} of {CLIP_MAX_COUNT}
        </span>
      </div>

      <div className={RAIL}>
        {!full && (
          <label className={`${TILE} glass flex cursor-pointer flex-col items-center justify-center gap-2 px-3 text-center focus-within:outline focus-within:outline-2 focus-within:outline-pink`}>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pink text-white">
              <Plus size={20} strokeWidth={2} />
            </span>
            <span className="text-[13px] font-medium leading-4 text-white">{reading ? 'Reading video' : 'Add a clip'}</span>
            <span className="text-[12px] leading-4 text-white/60">Vertical, up to {CLIP_MAX_SECONDS}s</span>
            <input
              type="file"
              accept="video/*"
              className="sr-only"
              disabled={reading}
              onChange={e => {
                void pick(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
        )}
        {clips.map((c, i) => (
          <button key={c.id} className={TILE} onClick={() => openClips('me', i)} aria-label={`Play clip${c.caption ? `: ${c.caption}` : ` ${i + 1}`}`}>
            {c.poster && <img src={c.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            <TileInfo caption={c.caption} meta={`${c.seconds}s`} />
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-[13px] leading-5 text-negative">
          {error}
        </p>
      )}

      <ClipSheet draft={draft} onClose={() => setDraft(null)} />
    </section>
  )
}

function ClipSheet({ draft, onClose }: { draft: ClipDraft | null; onClose: () => void }) {
  // Pages are inside a transformed element, which would trap a fixed sheet below the header.
  return createPortal(<AnimatePresence>{draft && <ClipForm key={draft.url} draft={draft} onClose={onClose} />}</AnimatePresence>, document.body)
}

function ClipForm({ draft, onClose }: { draft: ClipDraft; onClose: () => void }) {
  const addClip = useStore(s => s.addClip)
  const [caption, setCaption] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => () => URL.revokeObjectURL(draft.url), [draft.url])

  const publish = async () => {
    setSaving(true)
    setError('')
    try {
      await addClip({ caption: caption.trim(), seconds: draft.seconds, poster: draft.poster }, draft.file)
      onClose()
    } catch {
      setError("There isn't enough space on this device to save the clip")
      setSaving(false)
    }
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="New clip"
      className="fixed inset-y-0 left-1/2 z-50 -ml-[min(50vw,210px)] flex w-full max-w-[420px] flex-col bg-canvas"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex h-14 shrink-0 items-center justify-between pl-4 pr-2">
        <span className="text-[18px] font-semibold leading-6">New clip</span>
        <button onClick={onClose} aria-label="Close" className="press flex h-11 w-11 items-center justify-center rounded-full text-soft hover:text-ink">
          <X size={20} strokeWidth={1.5} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 justify-center px-4">
        <video src={draft.url} poster={draft.poster ?? undefined} autoPlay loop muted playsInline className="h-full max-w-full rounded-[24px] bg-black object-contain" />
      </div>
      <div className="flex shrink-0 flex-col gap-3 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-4">
        <label className="flex flex-col gap-2">
          <span className="text-[13px] leading-5 text-soft">Caption (optional)</span>
          <input value={caption} onChange={e => setCaption(e.target.value)} maxLength={CAPTION_MAX} placeholder="Hook I cut last night" className="field h-11 text-[16px]" />
        </label>
        {error && (
          <p role="alert" className="text-[13px] leading-5 text-negative">
            {error}
          </p>
        )}
        <button onClick={publish} disabled={saving} className="btn-primary h-12 w-full">
          {saving ? 'Saving' : 'Add to My tag'}
        </button>
      </div>
    </motion.div>
  )
}

/** Clips on another artist's public profile. */
export function PeerClips({ profile: p }: { profile: Profile }) {
  const openClips = useStore(s => s.openClips)
  if (p.tracks.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[18px] font-semibold leading-6">Clips</h2>
      <div className={RAIL}>
        {p.tracks.map((t, i) => (
          <button key={t.title} className={TILE} onClick={() => openClips(p.id, i)} aria-label={`Play clip: ${t.title}`}>
            <Artwork style={p.art.style} a={p.art.a} b={p.art.b} ground={p.art.ground} seed={p.drop * 31 + i * 7} label={p.name} className="absolute inset-0 h-full w-full" />
            <TileInfo caption={t.title} meta="Sample" />
          </button>
        ))}
      </div>
    </section>
  )
}
