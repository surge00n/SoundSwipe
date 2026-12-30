import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ImagePlus, Music2, Shuffle, X } from 'lucide-react'
import { registerUpload } from '../audio/uploads'
import { GENRES } from '../data/mockTracks'
import { useStore } from '../store/useStore'
import Artwork, { ART_STYLES, SLEEVES } from './Artwork'

const ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const COVER_SIZE = 480

async function shrinkImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.min(COVER_SIZE, side)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.82)
}

function audioSeconds(url: string) {
  return new Promise<number>(res => {
    const a = new Audio()
    a.preload = 'metadata'
    a.onloadedmetadata = () => res(a.duration)
    a.onerror = () => res(-1)
    a.src = url
  })
}

export default function DropSheet() {
  const open = useStore(s => s.dropOpen)
  const setOpen = useStore(s => s.setDropOpen)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="absolute inset-0 z-40 bg-black/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Upload a drop"
            className="glass glass-sheet absolute inset-x-0 bottom-0 top-4 z-50 flex flex-col overflow-hidden rounded-t-panel"
            initial={{ transform: 'translateY(100%)' }}
            animate={{ transform: 'translateY(0%)' }}
            exit={{ transform: 'translateY(100%)' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <DropForm onClose={() => setOpen(false)} />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

function DropForm({ onClose }: { onClose: () => void }) {
  const publish = useStore(s => s.publishDrop)
  const go = useStore(s => s.go)
  const myTags = useStore(s => s.me?.tags)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [cover, setCover] = useState<string | null>(null)
  const [coverSeed, setCoverSeed] = useState(() => Math.floor(Math.random() * 100000))
  const [generated, setGenerated] = useState(false)
  const [audio, setAudio] = useState<{ name: string; seconds: number } | null>(null)
  const [title, setTitle] = useState('')
  const [bpm, setBpm] = useState('')
  const [root, setRoot] = useState('A')
  const [mode, setMode] = useState<'MIN' | 'MAJ'>('MIN')
  const [tags, setTags] = useState<string[]>(() => (myTags ?? []).slice(0, 1))
  const [error, setError] = useState('')

  useEffect(() => () => {
    if (coverPreview) URL.revokeObjectURL(coverPreview)
  }, [coverPreview])

  const onCover = async (f?: File) => {
    if (!f) return
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) {
      setError('The cover has to be a .jpg, .png or .webp')
      return
    }
    setError('')
    setCoverPreview(URL.createObjectURL(f))
    setGenerated(false)
    setCover(await shrinkImage(f))
  }

  const generateCover = () => {
    setCoverPreview(null)
    setCover(null)
    setGenerated(true)
    setCoverSeed(Math.floor(Math.random() * 100000))
  }

  const onAudio = async (f?: File) => {
    if (!f) return
    const url = URL.createObjectURL(f)
    const seconds = await audioSeconds(url)
    if (seconds < 0) {
      setError(`${f.name} isn't an audio file. Use .mp3 or .wav`)
      return
    }
    if (seconds > 60) {
      setError(`${f.name} is ${Math.round(seconds)}s long. Cut it down to your best 60s`)
      return
    }
    setError('')
    registerUpload(f.name, url)
    setAudio({ name: f.name, seconds: Math.round(seconds) })
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').slice(0, 40))
  }

  const toggleTag = (t: string) => setTags(cur => (cur.includes(t) ? cur.filter(x => x !== t) : cur.length < 3 ? [...cur, t] : cur))

  const bpmNum = Number(bpm)
  const bpmOk = Number.isInteger(bpmNum) && bpmNum >= 50 && bpmNum <= 220
  const missing = [!audio && 'audio', !title.trim() && 'title', !bpmOk && 'BPM (50–220)', tags.length === 0 && 'a genre'].filter(Boolean)
  const ready = missing.length === 0

  const submit = () => {
    if (!ready || !audio) return
    publish({ title: title.trim(), bpm: bpmNum, key: `${root} ${mode}`, tags, cover, coverSeed, audioName: audio.name, seconds: audio.seconds })
    go('profile')
  }

  const sleeve = SLEEVES[coverSeed % SLEEVES.length]

  return (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] pl-5 pr-3">
        <span className="text-[18px] font-semibold leading-6">Upload a drop</span>
        <button onClick={onClose} aria-label="Close" className="press glass-flat relative flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:text-white">
          <X size={20} strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 pb-6 pt-4">
        <div className="flex gap-4">
          <label className="group relative aspect-square w-[44%] shrink-0 cursor-pointer overflow-hidden rounded-[22px] border border-dashed border-white/15 bg-black/25 transition-colors duration-150 ease-out hover:border-white/30">
            {coverPreview ? (
              <img src={coverPreview} alt="Cover" className="h-full w-full object-cover" />
            ) : generated ? (
              <Artwork style={ART_STYLES[coverSeed % 6]} {...sleeve} seed={coverSeed} label={title || 'Drop'} className="h-full w-full" />
            ) : (
              <span className="flex h-full flex-col items-center justify-center gap-2 px-3 text-center">
                <ImagePlus size={20} strokeWidth={1.5} className="text-soft" />
                <span className="text-[13px] font-medium">Cover</span>
                <span className="meta">JPG, PNG or WEBP</span>
              </span>
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => onCover(e.target.files?.[0])} />
          </label>
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
            <p className="text-[13px] leading-5 text-soft">Pick a square image, or generate a sleeve if you don't have one yet.</p>
            <div className="flex flex-col gap-2">
              <button onClick={generateCover} className="btn-ghost h-10 w-full rounded-full text-[13px]">
                <Shuffle size={16} strokeWidth={1.5} /> Generate cover
              </button>
              <label className="btn-ghost h-10 w-full cursor-pointer rounded-full text-[13px]">
                <Music2 size={16} strokeWidth={1.5} /> {audio ? 'Replace audio' : 'Upload audio'}
                <input type="file" accept="audio/mpeg,audio/wav,audio/x-wav,.mp3,.wav" className="sr-only" onChange={e => onAudio(e.target.files?.[0])} />
              </label>
            </div>
          </div>
        </div>

        {audio && (
          <div className="glass-flat relative flex h-10 items-center justify-between gap-3 rounded-full px-4 text-[13px]">
            <span className="truncate">{audio.name}</span>
            <span className="meta">{audio.seconds}s</span>
          </div>
        )}

        <label className="flex flex-col gap-2">
          <span className="text-[13px] leading-5 text-soft">Title</span>
          <input value={title} onChange={e => setTitle(e.target.value)} maxLength={40} placeholder="Night in Lavapiés" className="field" />
        </label>

        <div className="grid grid-cols-[1fr_1.5fr] gap-3">
          <label className="flex flex-col gap-2">
            <span className="text-[13px] leading-5 text-soft">BPM</span>
            <input value={bpm} onChange={e => setBpm(e.target.value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" placeholder="140" className="field num font-mono" />
          </label>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] leading-5 text-soft">Key</span>
            <div className="flex gap-2">
              <select value={root} onChange={e => setRoot(e.target.value)} aria-label="Root note" className="field font-mono">
                {ROOTS.map(r => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <div className="flex h-11 shrink-0 gap-1 rounded-full bg-black/25 p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]" role="group" aria-label="Mode">
                {(['MIN', 'MAJ'] as const).map(m => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    aria-pressed={mode === m}
                    className={`press rounded-full px-2.5 text-[13px] ${mode === m ? 'glass-lens text-white' : 'text-white/50 hover:text-white/80'}`}
                  >
                    {m === 'MIN' ? 'Minor' : 'Major'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] leading-5 text-soft">Genres</span>
            <span className="meta">{tags.length} of 3</span>
          </div>
          <GenrePicker tags={tags} onToggle={toggleTag} />
        </div>

        {error && <span className="text-[13px] text-negative">{error}</span>}

        <div className="mt-auto flex flex-col gap-2 pt-2">
          <button onClick={submit} disabled={!ready} className="btn-primary h-12 w-full rounded-full">
            Publish drop
          </button>
          {!ready && <span className="text-center text-[13px] text-muted">Missing: {missing.join(', ')}</span>}
        </div>
      </div>
    </>
  )
}

/** Genre chips, up to three. Shared by onboarding and the drop sheet. */
export function GenrePicker({ tags, onToggle }: { tags: string[]; onToggle: (g: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {GENRES.map(g => {
        const on = tags.includes(g)
        const full = !on && tags.length === 3
        return (
          <button
            key={g}
            onClick={() => onToggle(g)}
            disabled={full}
            aria-pressed={on}
            className={`press flex h-8 items-center gap-1 rounded-full border px-3 text-[13px] disabled:opacity-40 ${
              on ? 'border-pink/50 bg-pink/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]' : 'border-white/10 bg-white/[0.05] text-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-white/[0.09] hover:text-white'
            }`}
          >
            {on && <Check size={14} strokeWidth={2} className="text-pink" />}
            {g}
          </button>
        )
      })}
    </div>
  )
}
