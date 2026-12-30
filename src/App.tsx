import { useEffect } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Disc3, Lock, Plus, ScanFace } from 'lucide-react'
import { engine } from './audio/engine'
import { useStore } from './store/useStore'
import ClipViewer from './components/ClipViewer'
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
import { Logo } from './components/ui'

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
        {view !== 'deck' && <AmbientLight />}
        {!fullScreen && (
          <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)]">
            <Logo />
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
          <div className="relative z-30 shrink-0 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
            <div aria-hidden className="ambient bottom-0 left-[20%] h-12 w-[60%] bg-white opacity-[0.05]" />
            <nav className="glass relative grid h-16 grid-cols-4 items-center gap-1 rounded-full px-1.5">
              <NavItem label="Cave" icon={<Disc3 size={20} strokeWidth={1.5} />} active={view === 'deck'} onClick={() => go('deck')} />
              <NavItem label="Locks" icon={<Lock size={20} strokeWidth={1.5} />} active={view === 'locks'} onClick={() => go('locks')} badge={unread} />
              <NavItem label="Drop" icon={<Plus size={20} strokeWidth={1.5} />} active={false} onClick={() => setDropOpen(true)} ariaLabel="Upload a drop" />
              <NavItem label="My tag" icon={<ScanFace size={20} strokeWidth={1.5} />} active={view === 'profile'} onClick={() => go('profile')} />
            </nav>
          </div>
        )}
        <DropSheet />
        <ClipViewer />
      </div>
    </MotionConfig>
  )
}

/** Soft light behind the glass on every page except the Cave, where the cover sets the color. */
function AmbientLight() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="ambient -right-[20%] top-[6%] h-[38%] w-[70%] bg-pink opacity-[0.12]" />
      <div className="ambient -left-[25%] top-[48%] h-[34%] w-[70%] bg-[#7bdff2] opacity-[0.09]" />
    </div>
  )
}

function NavItem({ label, icon, active, onClick, badge = 0, ariaLabel }: { label: string; icon: React.ReactNode; active: boolean; onClick: () => void; badge?: number; ariaLabel?: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      aria-current={active ? 'page' : undefined}
      className={`relative z-[2] flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-150 ease-out ${
        active ? 'glass-lens text-white' : 'text-white/50 hover:text-white/80'
      }`}
    >
      <span className="relative">
        {icon}
        {badge > 0 && (
          <span className="num absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-pink px-1 text-[11px] font-medium leading-none text-white">{badge}</span>
        )}
      </span>
      <span className="text-[11px] font-medium leading-4">{label}</span>
    </button>
  )
}
