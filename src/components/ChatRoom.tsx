import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, AtSign, FileSignature, Link2, Mic, Pause, Play, Send, Square } from 'lucide-react'
import { engine } from '../audio/engine'
import { useEngine } from '../audio/useEngine'
import { byId } from '../data/mockTracks'
import { useStore } from '../store/useStore'
import type { Message } from '../types'
import Artwork from './Artwork'
import { SplitComposer, SplitTicket } from './SplitWidget'
import { CoverPlay, ROLE_NAME } from './ui'

type Panel = null | 'split' | 'link'
const EMPTY: Message[] = []

export default function ChatRoom() {
  const id = useStore(s => s.chatId)
  const messages = useStore(s => (id ? s.messages[id] : undefined)) ?? EMPTY
  const splits = useStore(s => s.splits)
  const typing = useStore(s => s.typing)
  const me = useStore(s => s.me)
  const send = useStore(s => s.send)
  const go = useStore(s => s.go)
  const openPeer = useStore(s => s.openPeer)
  const [text, setText] = useState('')
  const [panel, setPanel] = useState<Panel>(null)
  const [linkUrl, setLinkUrl] = useState('https://')
  const [linkLabel, setLinkLabel] = useState('')
  const [rec, setRec] = useState<{ start: number; stop: () => void } | null>(null)
  const [recSec, setRecSec] = useState(0)
  const [micError, setMicError] = useState('')
  const scroller = useRef<HTMLDivElement>(null)
  const { key, playing } = useEngine()
  const p = id ? byId(id) : undefined

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length, typing])

  useEffect(() => {
    if (!rec) return
    const t = setInterval(() => {
      const s = (Date.now() - rec.start) / 1000
      setRecSec(s)
      if (s >= 30) rec.stop()
    }, 200)
    return () => clearInterval(t)
  }, [rec])

  if (!p || !id || !me) return null
  const theirKey = `${p.id}:0`
  const hasLockedSplit = Object.values(splits).some(s => s.id.startsWith(`${id}:`) && s.status === 'locked')

  const sendText = () => {
    const t = text.trim()
    if (!t) return
    send(id, { kind: 'text', text: t })
    setText('')
  }

  const sendLink = () => {
    const url = linkUrl.trim()
    if (!/^https?:\/\/\S+\.\S+/.test(url)) return
    send(id, { kind: 'link', url, label: linkLabel.trim() || 'Stems' })
    setLinkUrl('https://')
    setLinkLabel('')
    setPanel(null)
  }

  const startRec = async () => {
    setMicError('')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('This browser cannot record audio.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      const chunks: Blob[] = []
      const start = Date.now()
      mr.ondataavailable = e => chunks.push(e.data)
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop())
        const seconds = Math.max(1, Math.round((Date.now() - start) / 1000))
        const reader = new FileReader()
        reader.onload = () => send(id, { kind: 'voice', src: String(reader.result), seconds })
        reader.readAsDataURL(new Blob(chunks, { type: mr.mimeType }))
        setRec(null)
        setRecSec(0)
      }
      mr.start()
      setRec({ start, stop: () => mr.state !== 'inactive' && mr.stop() })
    } catch {
      setMicError('Microphone blocked. Allow it in the browser to send voice notes.')
    }
  }

  const playingTheirs = key === theirKey && playing

  return (
    <div className="relative flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-line px-2">
        <button onClick={() => go('locks')} aria-label="Back to locks" className="press flex h-10 w-10 items-center justify-center rounded-ctrl text-soft hover:bg-raised hover:text-ink">
          <ArrowLeft size={18} strokeWidth={1.5} />
        </button>
        <button onClick={openPeer} aria-label={`View ${p.name}'s profile`} className="flex min-w-0 flex-1 items-center gap-3 rounded-ctrl p-1 text-left transition-colors duration-150 ease-out hover:bg-raised">
          <span className="h-10 w-10 shrink-0 overflow-hidden rounded-tag">
            <Artwork style={p.art.style} a={p.art.a} b={p.art.b} ground={p.art.ground} seed={p.drop * 31} label={p.name} className="h-full w-full" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[15px] font-medium leading-5">{p.name}</span>
            <span className="truncate text-[12px] leading-4 text-muted">
              {typing === id ? 'Typing…' : `${ROLE_NAME[p.role]} · ${hasLockedSplit ? 'Split signed' : 'No split yet'}`}
            </span>
          </span>
        </button>
        <div className="pr-2">
          <CoverPlay playing={playingTheirs} onClick={() => engine.toggle(theirKey, p.tracks[0].recipe)} label="their track" size={36} />
        </div>
      </div>

      <div ref={scroller} className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-4">
        {messages.map(m => (
          <Bubble key={m.id} m={m} splits={splits} />
        ))}
        {typing === id && (
          <div className="flex w-fit gap-1 rounded-card rounded-bl-[4px] bg-surface px-3 py-3" aria-label="Typing">
            {[0, 1, 2].map(i => (
              <motion.span
                key={i}
                className="h-1.5 w-1.5 rounded-full bg-soft"
                animate={{ opacity: [0.25, 1, 0.25] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {panel === 'split' && <SplitComposer matchId={id} onClose={() => setPanel(null)} />}
        {panel === 'link' && (
          <motion.div
            className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-3 rounded-t-panel border-t border-line bg-surface px-4 pb-6 pt-4 shadow-float"
            initial={{ transform: 'translateY(100%)' }}
            animate={{ transform: 'translateY(0%)' }}
            exit={{ transform: 'translateY(100%)' }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="text-[18px] font-semibold leading-6">Share stems or a demo</span>
            <input value={linkLabel} onChange={e => setLinkLabel(e.target.value)} placeholder="Label, like Stems v2 24-bit" aria-label="Label" className="field" />
            <input value={linkUrl} onChange={e => setLinkUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendLink()} aria-label="Link" className="field font-mono text-[13px]" />
            <div className="flex gap-2 pt-1">
              <button onClick={() => setPanel(null)} className="btn-ghost h-11 flex-1">
                Cancel
              </button>
              <button onClick={sendLink} className="btn-primary h-11 flex-1">
                Send link
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col gap-2 border-t border-line bg-deep px-3 pb-3 pt-2">
        <div className="flex gap-2">
          <ToolChip icon={<FileSignature size={16} strokeWidth={1.5} />} label="Split sheet" onClick={() => setPanel(panel === 'split' ? null : 'split')} active={panel === 'split'} />
          <ToolChip icon={<Link2 size={16} strokeWidth={1.5} />} label="Stems" onClick={() => setPanel(panel === 'link' ? null : 'link')} active={panel === 'link'} />
          <ToolChip icon={<AtSign size={16} strokeWidth={1.5} />} label="Swap socials" onClick={() => send(id, { kind: 'socials', ig: me.ig || '—', sc: me.sc || '—', name: me.name })} />
        </div>
        {micError && <span className="text-[13px] text-negative">{micError}</span>}
        <div className="flex items-center gap-2">
          {rec ? (
            <div className="num flex h-10 flex-1 items-center gap-2 rounded-ctrl border border-line bg-raised px-3 font-mono text-[13px] text-ink">
              <span className="h-2 w-2 animate-pulse rounded-full bg-negative" />
              Recording {recSec.toFixed(1)}s of 30s
            </div>
          ) : (
            <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendText()} placeholder="Message" aria-label="Message" className="field min-w-0 flex-1" />
          )}
          <button
            onClick={() => (rec ? rec.stop() : startRec())}
            aria-label={rec ? 'Stop recording' : 'Record a voice note'}
            className={rec ? 'btn h-10 w-10 shrink-0 bg-ink text-canvas' : 'btn-ghost h-10 w-10 shrink-0'}
          >
            {rec ? <Square size={14} fill="currentColor" strokeWidth={0} /> : <Mic size={18} strokeWidth={1.5} />}
          </button>
          {!rec && (
            <button onClick={sendText} disabled={!text.trim()} aria-label="Send message" className="btn-primary h-10 w-10 shrink-0">
              <Send size={18} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function ToolChip({ icon, label, onClick, active = false }: { icon: React.ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`press flex h-8 items-center gap-2 rounded-ctrl border px-3 text-[13px] ${
        active ? 'border-ink/20 bg-hover text-ink' : 'border-line bg-surface text-soft hover:bg-raised hover:text-ink'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}

/** Older saves stored system lines in caps with slashes. Show them in the current voice. */
function systemText(t: string) {
  const rate = /^IT'S A LOCK \/\/ MATCH RATE (\d+)%/.exec(t)
  if (rate) return `You matched · ${rate[1]}% match rate`
  if (/^SPLIT SHEET SIGNED/.test(t)) return 'Split sheet signed by both sides. Stems unlocked'
  return t
}

function Bubble({ m, splits }: { m: Message; splits: ReturnType<typeof useStore.getState>['splits'] }) {
  const { key, playing } = useEngine()
  if (m.from === 'system') {
    return (
      <div className="my-2 flex items-center gap-3">
        <div className="h-px flex-1 bg-line" />
        <span className="text-[12px] leading-4 text-muted">{m.kind === 'text' ? systemText(m.text) : ''}</span>
        <div className="h-px flex-1 bg-line" />
      </div>
    )
  }
  const mine = m.from === 'me'
  if (m.kind === 'split') {
    const s = splits[m.splitId]
    return s ? <SplitTicket split={s} mine={mine} /> : null
  }
  const time = new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const base = `max-w-[80%] rounded-card px-3 py-2 ${mine ? 'self-end rounded-br-[4px] bg-hover text-ink' : 'self-start rounded-bl-[4px] bg-surface text-ink'}`
  return (
    <motion.div initial={{ opacity: 0, transform: 'translateY(6px)' }} animate={{ opacity: 1, transform: 'translateY(0px)' }} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }} className={base}>
      {m.kind === 'text' && <p className="text-[15px] leading-[22px]">{m.text}</p>}
      {m.kind === 'link' && (
        <a href={m.url} target="_blank" rel="noreferrer noopener" className="flex items-center gap-3 py-1">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-tag bg-canvas text-soft">
            <Link2 size={16} strokeWidth={1.5} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-[15px] font-medium leading-5">{m.label}</span>
            <span className="truncate font-mono text-[12px] leading-4 text-muted">{m.url.replace(/^https?:\/\//, '')}</span>
          </span>
        </a>
      )}
      {m.kind === 'voice' && (
        <button onClick={() => (key === m.id && playing ? engine.pause() : engine.playFile(m.id, m.src))} className="flex items-center gap-3 py-1" aria-label="Play voice note">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-canvas">
            {key === m.id && playing ? <Pause size={14} fill="currentColor" strokeWidth={0} /> : <Play size={14} fill="currentColor" strokeWidth={0} className="translate-x-px" />}
          </span>
          <span className="flex h-6 items-center gap-0.5">
            {Array.from({ length: 18 }, (_, i) => (
              <span key={i} className="w-0.5 rounded-full bg-soft" style={{ height: `${30 + ((i * 37) % 70)}%` }} />
            ))}
          </span>
          <span className="num font-mono text-[12px] text-soft">{m.seconds}s</span>
        </button>
      )}
      {m.kind === 'socials' && (
        <div className="flex flex-col gap-1 py-1">
          <span className="text-[12px] leading-4 text-muted">{mine ? 'Your socials' : `${m.name}'s socials`}</span>
          <span className="text-[15px] leading-5">Instagram {m.ig}</span>
          <span className="text-[13px] leading-5 text-soft">SoundCloud {m.sc}</span>
        </div>
      )}
      <span className="num mt-1 block text-right font-mono text-[11px] leading-4 text-muted">{time}</span>
    </motion.div>
  )
}
