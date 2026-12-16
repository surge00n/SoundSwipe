import { useEffect } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Disc3, Lock, Plus, ScanFace } from 'lucide-react'
import { engine } from './audio/engine'
import { useStore } from './store/useStore'
import ChatRoom from './components/ChatRoom'
import Deck from './components/Deck'
import DropSheet from './components/DropSheet'
import Locks from './components/Locks'
import MatchModal from './components/MatchModal'
import Onboarding from './components/Onboarding'
import PeerProfile from './components/PeerProfile'
import ProfileView from './components/ProfileView'
import RegionPicker from './components/RegionPicker'
import Settings from './components/Settings'

const EASE = [0.22, 1, 0.36, 1] as const

export default function App() {
  const role = useStore(s => s.role)
  const me = useStore(s => s.me)
  const view = useStore(s => s.view)
  const go = useStore(s => s.go)
  const setDropOpen = useStore(s => s.setDropOpen)
  const unread = useStore(s => s.matches.reduce((n, m) => n + m.unread, 0))

  useEffect(() => {
    const unlock = () => engine.unlock()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  useEffect(() => {
    if (view !== 'deck') engine.pause()
  }, [view])

  if (!role || !me) return <Onboarding />

  const fullScreen = view === 'chat' || view === 'peer' || view === 'settings'

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative mx-auto flex h-[100dvh] max-w-[420px] flex-col overflow-hidden border-x border-line bg-canvas">
        {!fullScreen && (
          <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)]">
            <span className="text-[18px] font-semibold leading-none">
              Sound<span className="text-pink">Swipe</span>
            </span>
            {view === 'deck' && <RegionPicker />}
          </header>
        )}

        <main className="relative min-h-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={view}
              className="absolute inset-0"
              initial={{ opacity: 0, transform: 'translateY(6px)' }}
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              exit={{ opacity: 0, transform: 'translateY(-6px)' }}
              transition={{ duration: 0.16, ease: EASE }}
            >
              {view === 'deck' && <Deck />}
              {view === 'locks' && <Locks />}
              {view === 'chat' && <ChatRoom />}
              {view === 'peer' && <PeerProfile />}
              {view === 'profile' && <ProfileView />}
              {view === 'settings' && <Settings />}
            </motion.div>
          </AnimatePresence>
          <MatchModal />
        </main>

        {!fullScreen && (
          <nav className="relative z-30 grid h-16 shrink-0 grid-cols-4 items-stretch border-t border-line bg-deep px-2 pb-[env(safe-area-inset-bottom)]">
            <NavItem label="Cave" icon={<Disc3 size={20} strokeWidth={1.5} />} active={view === 'deck'} onClick={() => go('deck')} />
            <NavItem label="Locks" icon={<Lock size={20} strokeWidth={1.5} />} active={view === 'locks'} onClick={() => go('locks')} badge={unread} />
            <NavItem label="Drop" icon={<Plus size={20} strokeWidth={1.5} />} active={false} onClick={() => setDropOpen(true)} ariaLabel="Upload a drop" />
            <NavItem label="My tag" icon={<ScanFace size={20} strokeWidth={1.5} />} active={view === 'profile'} onClick={() => go('profile')} />
          </nav>
        )}
        <DropSheet />
      </div>
    </MotionConfig>
  )
}

function NavItem({ label, icon, active, onClick, badge = 0, ariaLabel }: { label: string; icon: React.ReactNode; active: boolean; onClick: () => void; badge?: number; ariaLabel?: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      aria-current={active ? 'page' : undefined}
      className={`relative flex flex-col items-center justify-center gap-1 transition-colors duration-150 ease-out ${active ? 'text-ink' : 'text-muted hover:text-soft'}`}
    >
      <span className="relative">
        {icon}
        {badge > 0 && (
          <span className="num absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-pink px-1 text-[11px] font-medium leading-none text-canvas">{badge}</span>
        )}
      </span>
      <span className="text-[12px] leading-4">{label}</span>
      {active && <span aria-hidden className="absolute top-0 h-0.5 w-8 rounded-b-full bg-ink" />}
    </button>
  )
}
