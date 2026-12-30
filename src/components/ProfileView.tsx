import { Plus, Settings as Gear } from 'lucide-react'
import { engine } from '../audio/engine'
import { uploadUrl } from '../audio/uploads'
import { useEngine } from '../audio/useEngine'
import { useStore } from '../store/useStore'
import type { Drop } from '../types'
import Artwork, { ART_STYLES, SLEEVES } from './Artwork'
import { MyClips } from './Clips'
import MyArt from './MyArt'
import { MyLinksEditor } from './ProfileLinks'
import { CoverPlay, Fact, ROLE_NAME, SideMark } from './ui'

export default function ProfileView() {
  const me = useStore(s => s.me)
  const role = useStore(s => s.role)
  const decisions = useStore(s => s.decisions)
  const matches = useStore(s => s.matches)
  const drops = useStore(s => s.drops)
  const go = useStore(s => s.go)
  const setDropOpen = useStore(s => s.setDropOpen)
  const { key, playing } = useEngine()
  if (!me || !role) return null

  const locks = decisions.filter(d => d.verdict === 'lock').length
  const passes = decisions.length - locks

  return (
    <div className="flex h-full flex-col gap-8 overflow-y-auto px-4 pb-8 pt-4">
      <div className="flex items-center justify-between">
        <h1 className="text-[28px] font-semibold leading-8">My tag</h1>
        <button onClick={() => go('settings')} className="btn-ghost h-9 px-3 text-[13px]">
          <Gear size={16} strokeWidth={1.5} /> Settings
        </button>
      </div>

      <section className="flex flex-col gap-4 rounded-card border border-line bg-surface p-4">
        <div className="flex gap-4">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-[8px]">
            <MyArt className="h-full w-full" />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="truncate text-[22px] font-semibold leading-7">{me.name}</h2>
            <span className="text-[13px] leading-5 text-soft">
              {ROLE_NAME[role]} · {me.city}
            </span>
            <div className="mt-2 flex flex-wrap gap-1">
              {me.tags.map(t => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-4 border-t border-line pt-4">
          <Fact label="Drops" value={drops.length} />
          <Fact label="Locked" value={locks} />
          <Fact label="Passed" value={passes} />
          <Fact label="Matches" value={matches.length} />
        </div>
        {me.ig && <span className="truncate text-[13px] text-soft">Instagram {me.ig}</span>}
      </section>

      <MyClips />

      <MyLinksEditor />

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-semibold leading-6">Your drops</h2>
          <button onClick={() => setDropOpen(true)} className="press flex h-8 items-center gap-1 rounded-ctrl px-2 text-[13px] text-soft hover:bg-raised hover:text-ink">
            <Plus size={16} strokeWidth={1.5} /> New drop
          </button>
        </div>

        {drops.length === 0 && (
          <button onClick={() => setDropOpen(true)} className="flex items-center gap-3 rounded-card border border-dashed border-line p-4 text-left transition-colors duration-150 ease-out hover:bg-surface">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ctrl bg-raised text-soft">
              <Plus size={18} strokeWidth={1.5} />
            </span>
            <span className="flex flex-col">
              <span className="text-[15px] font-medium leading-5">Upload your first drop</span>
              <span className="text-[13px] leading-5 text-soft">Audio and a cover, under a minute</span>
            </span>
          </button>
        )}

        {drops.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {drops.map(d => (
              <DropTile key={d.id} drop={d} active={key === `drop:${d.id}` && playing} />
            ))}
          </div>
        )}

        <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-3">
          <CoverPlay playing={key === 'me:sketch' && playing} onClick={() => engine.toggle('me:sketch', me.sketch)} label="your sketch" size={36} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[15px] font-medium leading-5">Sketch · {me.tags[0]}</span>
            <span className="truncate text-[13px] leading-5 text-soft">Generated from your first genre</span>
          </div>
          <span className="meta shrink-0">{me.sketch.bpm} BPM</span>
        </div>
      </section>
    </div>
  )
}

function DropTile({ drop, active }: { drop: Drop; active: boolean }) {
  const url = uploadUrl(drop.audioName)
  const k = `drop:${drop.id}`
  const toggle = () => (active ? engine.pause() : url && engine.playFile(k, url))
  return (
    <div className="flex flex-col gap-2 rounded-card border border-line bg-surface p-2">
      <div className="relative aspect-square overflow-hidden rounded-[8px]">
        {drop.cover ? (
          <img src={drop.cover} alt={`Cover of ${drop.title}`} className="h-full w-full object-cover" />
        ) : (
          <Artwork style={ART_STYLES[drop.coverSeed % 6]} {...SLEEVES[drop.coverSeed % SLEEVES.length]} seed={drop.coverSeed} label={drop.title} className="h-full w-full" />
        )}
        <div className="absolute bottom-2 right-2" title={url ? undefined : 'Audio is only kept for this session. Upload it again to play it.'}>
          {url ? <CoverPlay playing={active} onClick={toggle} label={drop.title} /> : null}
        </div>
      </div>
      <div className="flex min-w-0 items-center gap-2 px-1 pb-1">
        <SideMark side="A" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[13px] font-medium leading-4">{drop.title}</span>
          <span className="num truncate font-mono text-[12px] leading-4 text-muted">
            {drop.bpm} BPM · {drop.key}
          </span>
        </span>
      </div>
    </div>
  )
}
