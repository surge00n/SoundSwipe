import { useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Upload } from 'lucide-react'
import { sketchFor } from '../data/mockTracks'
import { normalizeLink } from '../lib/links'
import { useStore } from '../store/useStore'
import { engine } from '../audio/engine'
import { registerUpload } from '../audio/uploads'
import type { Role } from '../types'
import Artwork, { SLEEVES } from './Artwork'
import { GenrePicker } from './DropSheet'
import { Logo, SideMark } from './ui'

const EASE_OUT = [0.22, 1, 0.36, 1] as const

const SIDES = {
  producer: {
    label: 'Producer',
    line: 'You make beats. Find the voice that finishes them.',
    files: 'Your beats',
    side: 'A',
    art: { style: 'vinyl', ...SLEEVES[1], seed: 7 },
  },
  vocalist: {
    label: 'Vocalist',
    line: 'You sing or rap. Find the beat that fits your voice.',
    files: 'Your demos or acapellas',
    side: 'B',
    art: { style: 'orbit', ...SLEEVES[0], seed: 11 },
  },
} as const

const rise = (i: number) => ({
  initial: { opacity: 0, transform: 'translateY(8px)' },
  animate: { opacity: 1, transform: 'translateY(0px)' },
  transition: { duration: 0.4, ease: EASE_OUT, delay: 0.05 + i * 0.05 },
})

export default function Onboarding() {
  const role = useStore(s => s.role)
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative mx-auto flex min-h-full max-w-[420px] flex-col overflow-hidden border-x border-line bg-canvas">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="ambient -right-[20%] top-[8%] h-[34%] w-[70%] bg-pink opacity-[0.14]" />
          <div className="ambient -left-[25%] bottom-[10%] h-[30%] w-[70%] bg-[#7bdff2] opacity-[0.1]" />
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {!role ? <PickSide key="pick" /> : <ProfileForm key="form" role={role} />}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}

function PickSide() {
  const setRole = useStore(s => s.setRole)
  return (
    <motion.div className="flex flex-1 flex-col px-4 pb-8 pt-6" exit={{ opacity: 0, transform: 'translateX(-12px)' }} transition={{ duration: 0.2, ease: EASE_OUT }}>
      <Logo />

      <div className="flex flex-1 flex-col justify-center gap-4 py-12">
        <motion.h1 {...rise(0)} className="text-[40px] font-semibold leading-[44px] tracking-[-0.02em]">
          Find the voice for your beat. Or the beat for your voice.
        </motion.h1>
        <motion.p {...rise(1)} className="max-w-[320px] text-[17px] leading-6 text-soft">
          Collabs for emerging producers and vocalists. Swipe through demos, lock in, and close the collab with a split sheet.
        </motion.p>
      </div>

      <div className="flex flex-col gap-3">
        <motion.span {...rise(2)} className="text-[13px] leading-5 text-soft">
          Which side are you on?
        </motion.span>
        {(['producer', 'vocalist'] as const).map((r, i) => (
          <motion.div key={r} {...rise(3 + i)}>
            <SideCard role={r} onPick={setRole} />
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

function SideCard({ role, onPick }: { role: Role; onPick: (r: Role) => void }) {
  const s = SIDES[role]
  return (
    <button
      onClick={() => onPick(role)}
      className="glass press relative flex w-full items-center gap-4 rounded-[28px] p-3 text-left hover:bg-white/[0.04]"
    >
      <span className="h-16 w-16 shrink-0 overflow-hidden rounded-[18px]">
        <Artwork style={s.art.style} a={s.art.a} b={s.art.b} ground={s.art.ground} seed={s.art.seed} label={s.label} className="h-full w-full" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2">
          <SideMark side={s.side} />
          <span className="text-[18px] font-semibold leading-6">{s.label}</span>
        </span>
        <span className="text-[13px] leading-5 text-soft">{s.line}</span>
      </span>
      <ArrowRight size={18} strokeWidth={1.5} className="shrink-0 text-muted" />
    </button>
  )
}

function ProfileForm({ role }: { role: Role }) {
  const complete = useStore(s => s.completeOnboarding)
  const side = SIDES[role]
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [ig, setIg] = useState('')
  const [sc, setSc] = useState('')
  const [uploads, setUploads] = useState<{ name: string; seconds: number }[]>([])
  const [error, setError] = useState('')

  const toggleTag = (t: string) => setTags(cur => (cur.includes(t) ? cur.filter(x => x !== t) : cur.length < 3 ? [...cur, t] : cur))

  const onFiles = async (files: FileList | null) => {
    if (!files) return
    setError('')
    for (const f of Array.from(files)) {
      if (uploads.length >= 3) break
      const url = URL.createObjectURL(f)
      const seconds = await new Promise<number>(res => {
        const a = new Audio()
        a.preload = 'metadata'
        a.onloadedmetadata = () => res(a.duration)
        a.onerror = () => res(-1)
        a.src = url
      })
      if (seconds < 0) {
        setError(`${f.name} isn't an audio file. Use .mp3 or .wav.`)
        continue
      }
      if (seconds > 60) {
        setError(`${f.name} is ${Math.round(seconds)}s long. Cut it down to the best 60s.`)
        continue
      }
      registerUpload(f.name, url)
      setUploads(u => (u.length < 3 ? [...u, { name: f.name, seconds: Math.round(seconds) }] : u))
    }
  }

  const hasName = name.trim().length > 1
  const hasCity = city.trim().length > 1
  const scUrl = sc.trim() ? normalizeLink('soundcloud', sc) : ''
  const scOk = scUrl !== null
  const ready = hasName && hasCity && tags.length === 3 && scOk
  const progress = ((hasName ? 1 : 0) + (hasCity ? 1 : 0) + tags.length / 3) / 3
  const missing = [!hasName && 'name', !hasCity && 'city', tags.length < 3 && `${3 - tags.length} more ${3 - tags.length === 1 ? 'genre' : 'genres'}`, !scOk && 'a valid SoundCloud link'].filter(Boolean)

  const enter = () => {
    if (!ready) return
    engine.unlock()
    complete({ name: name.trim(), city: city.trim(), tags, ig: ig.trim(), sc: scUrl ?? '', uploads, sketch: sketchFor(tags[0], role) })
  }

  return (
    <motion.div
      className="flex flex-1 flex-col gap-8 px-4 pb-8 pt-4"
      initial={{ opacity: 0, transform: 'translateX(12px)' }}
      animate={{ opacity: 1, transform: 'translateX(0px)' }}
      exit={{ opacity: 0, transform: 'translateX(12px)' }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex h-10 items-center justify-between">
          <button onClick={() => useStore.setState({ role: null })} className="press glass glass-pill relative -ml-1 flex h-9 items-center gap-2 rounded-full pl-2.5 pr-3.5 text-[13px] text-white/80 hover:text-white">
            <ArrowLeft size={16} strokeWidth={1.5} /> Change side
          </button>
          <span className="flex items-center gap-2 text-[13px] text-soft">
            <SideMark side={side.side} /> {side.label}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10 shadow-[inset_0_1px_1px_rgba(0,0,0,0.4)]" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Profile progress">
          <div className="meter-fill h-full w-full rounded-full bg-pink" style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>

      <motion.h1 {...rise(0)} className="text-[28px] font-semibold leading-8">
        Your artist profile
      </motion.h1>

      <motion.div {...rise(1)} className="grid grid-cols-2 gap-3">
        <Field label="Artist name" value={name} onChange={setName} placeholder={role === 'producer' ? 'Basement Theory' : 'Lua Negra'} />
        <Field label="City" value={city} onChange={setCity} placeholder="Valencia" />
      </motion.div>

      <motion.div {...rise(2)} className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] leading-5 text-soft">Your sound</span>
          <span className="meta">
            <span className={tags.length === 3 ? 'text-ink' : ''}>{tags.length}</span> of 3
          </span>
        </div>
        <GenrePicker tags={tags} onToggle={toggleTag} />
      </motion.div>

      <motion.div {...rise(3)} className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] leading-5 text-soft">{side.files}</span>
          <span className="text-[12px] text-muted">Optional · up to 3, 60s each</span>
        </div>
        <label className="glass relative flex cursor-pointer items-center gap-3 rounded-[24px] p-3 transition-colors duration-150 ease-out hover:bg-white/[0.04]">
          <span className="glass-lens flex h-10 w-10 items-center justify-center rounded-full text-white/80">
            <Upload size={18} strokeWidth={1.5} />
          </span>
          <span className="flex flex-col">
            <span className="text-[15px] font-medium leading-5">Upload your best hook</span>
            <span className="text-[13px] leading-5 text-muted">MP3 or WAV</span>
          </span>
          <input type="file" accept="audio/*" multiple className="sr-only" onChange={e => onFiles(e.target.files)} />
        </label>
        <AnimatePresence initial={false}>
          {uploads.map(u => (
            <motion.div
              key={u.name}
              initial={{ opacity: 0, transform: 'translateY(-6px)' }}
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="glass-flat relative flex h-10 items-center justify-between gap-3 rounded-full px-4 text-[13px]"
            >
              <span className="truncate">{u.name}</span>
              <span className="meta">{u.seconds}s</span>
            </motion.div>
          ))}
        </AnimatePresence>
        {error && <span className="text-[13px] text-negative">{error}</span>}
        {uploads.length === 0 && !error && (
          <span className="text-[13px] leading-5 text-muted">Skip it for now and we'll make a sketch from your first genre, so your profile still plays something.</span>
        )}
      </motion.div>

      <motion.div {...rise(4)} className="grid grid-cols-2 gap-3">
        <Field label="Instagram" value={ig} onChange={setIg} placeholder="@handle" optional />
        <Field label="SoundCloud" value={sc} onChange={setSc} placeholder="soundcloud.com/you" optional />
      </motion.div>

      <motion.div {...rise(5)} className="mt-auto flex flex-col gap-2">
        <button onClick={enter} disabled={!ready} className="btn-primary h-12 w-full justify-between rounded-full px-6">
          Start swiping
          <ArrowRight size={18} strokeWidth={1.5} />
        </button>
        <span className={`text-center text-[13px] text-muted transition-opacity duration-150 ${ready ? 'opacity-0' : ''}`} aria-live="polite">
          {ready ? 'Ready' : `Missing: ${missing.join(', ')}`}
        </span>
      </motion.div>
    </motion.div>
  )
}

function Field({ label, value, onChange, placeholder, optional = false }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; optional?: boolean }) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="text-[13px] leading-5 text-soft">
        {label}
        {optional && <span className="text-muted"> · optional</span>}
      </span>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} maxLength={40} className="field" />
    </label>
  )
}
