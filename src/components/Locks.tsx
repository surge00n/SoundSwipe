import { ChevronRight } from 'lucide-react'
import { byId } from '../data/mockTracks'
import { useStore } from '../store/useStore'
import type { Message } from '../types'
import Artwork from './Artwork'
import { ROLE_NAME } from './ui'

function preview(m?: Message) {
  if (!m) return ''
  switch (m.kind) {
    case 'text': return m.text
    case 'link': return `Stems: ${m.label}`
    case 'voice': return `Voice note · ${m.seconds}s`
    case 'socials': return 'Socials swapped'
    case 'split': return 'Split sheet'
  }
}

export default function Locks() {
  const matches = useStore(s => s.matches)
  const messages = useStore(s => s.messages)
  const splits = useStore(s => s.splits)
  const openChat = useStore(s => s.openChat)
  const go = useStore(s => s.go)

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto px-4 pb-6 pt-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-[28px] font-semibold leading-8">Locks</h1>
        <span className="text-[13px] text-muted">{matches.length} collab {matches.length === 1 ? 'room' : 'rooms'}</span>
      </div>

      {matches.length === 0 && (
        <div className="glass relative flex flex-col items-center gap-4 rounded-panel px-6 py-12 text-center">
          <p className="max-w-[280px] text-[15px] leading-[22px] text-soft">No locks yet. Swipe left on a drop you like. If they like you back, the room opens here.</p>
          <button onClick={() => go('deck')} className="btn-primary h-11 rounded-full px-5">
            Go to the Cave
          </button>
        </div>
      )}

      {matches.length > 0 && (
        <ul className="glass relative flex flex-col gap-1 rounded-panel p-2">
          {matches.map(m => {
            const p = byId(m.id)
            if (!p) return null
            const msgs = messages[m.id] ?? []
            const last = [...msgs].reverse().find(x => x.from !== 'system') ?? msgs.at(-1)
            const split = Object.values(splits).filter(s => s.id.startsWith(`${m.id}:`)).at(-1)
            const status = split?.status === 'locked'
              ? { text: `Split signed ${split.producerPct}/${100 - split.producerPct}`, dot: 'bg-positive' }
              : split
                ? { text: 'Split to sign', dot: 'bg-pink' }
                : { text: 'In session', dot: 'bg-muted' }
            return (
              <li key={m.id}>
                <button onClick={() => openChat(m.id)} className="relative z-[2] flex w-full items-center gap-3 rounded-[26px] p-2 text-left transition-colors duration-150 ease-out hover:bg-white/[0.06]">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[18px]">
                    <Artwork style={p.art.style} a={p.art.a} b={p.art.b} ground={p.art.ground} seed={p.drop * 31} label={p.name} className="h-full w-full" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex items-baseline gap-2">
                      <span className="truncate text-[15px] font-medium leading-5">{p.name}</span>
                      <span className="shrink-0 text-[12px] text-muted">{ROLE_NAME[p.role]}</span>
                    </div>
                    <span className={`truncate text-[13px] leading-5 ${m.unread > 0 ? 'text-ink' : 'text-soft'}`}>{preview(last)}</span>
                    <span className="flex items-center gap-1.5 text-[12px] leading-4 text-muted">
                      <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                      {status.text}
                    </span>
                  </div>
                  {m.unread > 0 ? (
                    <span className="num flex h-5 min-w-[20px] items-center justify-center rounded-full bg-pink px-1.5 text-[12px] font-medium text-canvas" aria-label={`${m.unread} unread`}>
                      {m.unread}
                    </span>
                  ) : (
                    <ChevronRight size={16} strokeWidth={1.5} className="text-muted" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
