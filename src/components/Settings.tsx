import { RefreshCw, Trash2 } from 'lucide-react'
import { engine } from '../audio/engine'
import { useStore } from '../store/useStore'
import { BackBar } from './ui'

export default function Settings() {
  const role = useStore(s => s.role)
  const go = useStore(s => s.go)
  const wipe = useStore(s => s.wipe)

  const switchSide = () => {
    engine.stop()
    useStore.setState({ role: role === 'producer' ? 'vocalist' : 'producer', view: 'deck' })
  }

  const wipeSave = () => {
    if (!window.confirm('Delete your data? Your matches, chats, splits, drops and clips are removed. This cannot be undone.')) return
    engine.stop()
    wipe()
  }

  return (
    <div className="flex h-full flex-col">
      <BackBar label="My tag" onBack={() => go('profile')} />

      <div className="flex flex-1 flex-col gap-8 overflow-y-auto px-4 pb-8 pt-4">
        <h1 className="text-[28px] font-semibold leading-8">Settings</h1>

        <section className="glass relative flex flex-col gap-1 rounded-card p-4">
          <h2 className="text-[18px] font-semibold leading-6">Account</h2>
          <p className="text-[15px] leading-[22px] text-soft">Account settings and preferences are coming soon.</p>
        </section>

        <section className="glass relative flex flex-col gap-2 rounded-card p-4">
          <h2 className="pb-1 text-[18px] font-semibold leading-6">Session</h2>
          <button onClick={switchSide} className="btn-ghost h-12 w-full justify-start rounded-[18px] px-4">
            <RefreshCw size={16} strokeWidth={1.5} className="text-soft" /> Switch to {role === 'producer' ? 'vocalist' : 'producer'}
          </button>
          <button onClick={wipeSave} className="btn-ghost h-12 w-full justify-start rounded-[18px] px-4 text-negative">
            <Trash2 size={16} strokeWidth={1.5} /> Delete my data
          </button>
        </section>
      </div>
    </div>
  )
}
