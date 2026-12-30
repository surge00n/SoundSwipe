import type { ReactNode } from 'react'
import { ArrowLeft, Pause, Play } from 'lucide-react'
import type { Role } from '../types'

export const ROLE_NAME: Record<Role, string> = { producer: 'Producer', vocalist: 'Vocalist' }

/** Quiet role label. Roles read apart by words, not by color. */
export function RoleLabel({ role, className = '' }: { role: Role; className?: string }) {
  return <span className={`text-[13px] text-soft ${className}`}>{ROLE_NAME[role]}</span>
}

/** Track options are the sides of a record: A, B, C, D. */
export const SIDES = ['A', 'B', 'C', 'D']

/** The signature detail: a record side mark, like the letter on a vinyl label. */
export function SideMark({ side, active = false }: { side: string; active?: boolean }) {
  return (
    <span
      aria-hidden
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] leading-none ${
        active ? 'border-pink text-pink' : 'border-line text-muted'
      }`}
    >
      {side}
    </span>
  )
}

/** Swipe feedback stamp over the cover. */
export function Stamp({ text, tone, rotate }: { text: string; tone: 'lock' | 'pass'; rotate: number }) {
  const lock = tone === 'lock'
  return (
    <div
      className={`pointer-events-none select-none rounded-ctrl border-2 bg-canvas/80 px-3 py-1 text-[28px] font-semibold leading-9 ${
        lock ? 'border-pink text-pink' : 'border-ink text-ink'
      }`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {text}
    </div>
  )
}

/** Round play/pause button that sits on a cover. */
export function CoverPlay({ playing, onClick, label, size = 32 }: { playing: boolean; onClick: () => void; label: string; size?: number }) {
  const icon = size >= 36 ? 16 : 14
  return (
    <button
      onClick={onClick}
      aria-label={playing ? `Pause ${label}` : `Play ${label}`}
      className="press flex shrink-0 items-center justify-center rounded-full bg-ink text-canvas"
      style={{ width: size, height: size }}
    >
      {playing ? <Pause size={icon} fill="currentColor" strokeWidth={0} /> : <Play size={icon} fill="currentColor" strokeWidth={0} className="translate-x-px" />}
    </button>
  )
}

/** Label above a figure, used for small facts like BPM or counts. */
export function Fact({ label, value, mono = true, className = '' }: { label: string; value: ReactNode; mono?: boolean; className?: string }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="label">{label}</span>
      <span className={`num truncate text-[15px] leading-5 text-ink ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}

/** Header for full screen views: back button and a title. */
export function BackBar({ label, onBack, children }: { label: string; onBack: () => void; children?: ReactNode }) {
  return (
    <div className="glass relative z-10 mx-3 mt-2 flex h-12 shrink-0 items-center gap-2 self-start rounded-full p-1">
      <button onClick={onBack} className="press relative z-[2] flex h-10 items-center gap-2 rounded-full pl-2.5 pr-4 text-[15px] text-white hover:bg-white/[0.08]">
        <ArrowLeft size={18} strokeWidth={1.5} />
        {label}
      </button>
      {children}
    </div>
  )
}

/** Wordmark: square, technical italic with a full stop. */
export function Logo() {
  return (
    <span className="font-logo text-[22px] font-bold italic leading-none tracking-[-0.01em]" aria-label="SoundSwipe">
      <span className="text-white">Sound</span>
      <span className="text-pink">Swipe</span>
      <span className="-ml-[1px] text-pink">.</span>
    </span>
  )
}
