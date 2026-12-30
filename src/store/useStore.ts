import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { PROFILES, byId, matchRate, type RegionCode } from '../data/mockTracks'
import { clearClipFiles, deleteClipFile, saveClipFile } from '../lib/clipFiles'
import type { Clip, Decision, Drop, Match, Message, MyProfile, Role, Split, Verdict } from '../types'

export type View = 'deck' | 'locks' | 'chat' | 'peer' | 'profile' | 'settings'

type ProfileLinksPatch = Partial<Pick<MyProfile, 'sc' | 'spotify' | 'otherSocials'>>

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

interface State {
  role: Role | null
  me: MyProfile | null
  region: RegionCode
  decisions: Decision[]
  matches: Match[]
  messages: Record<string, Message[]>
  splits: Record<string, Split>
  drops: Drop[]
  clips: Clip[]
  /** Open clip viewer: whose clips ('me' or a profile id) and which one first. */
  clipView: { owner: string; index: number } | null
  view: View
  chatId: string | null
  lockModal: string | null
  typing: string | null
  dropOpen: boolean

  setRole: (r: Role) => void
  completeOnboarding: (me: MyProfile) => void
  /** Only ever edits the local user's own profile. Values must already be validated. */
  updateMyLinks: (patch: ProfileLinksPatch) => void
  openPeer: () => void
  setRegion: (r: RegionCode) => void
  decide: (id: string, v: Verdict) => boolean
  rewind: () => string | null
  dismissLock: () => void
  go: (v: View) => void
  openChat: (id: string) => void
  send: (id: string, msg: DistributiveOmit<Message, 'id' | 'at' | 'from'>) => void
  proposeSplit: (id: string, s: Pick<Split, 'producerPct' | 'publishingPct' | 'terms'>) => void
  acceptSplit: (id: string) => void
  setDropOpen: (open: boolean) => void
  publishDrop: (d: Omit<Drop, 'id' | 'createdAt'>) => void
  /** Rejects when the video can't be stored on this device. */
  addClip: (c: Omit<Clip, 'id' | 'createdAt'>, file: Blob) => Promise<void>
  removeClip: (id: string) => Promise<void>
  openClips: (owner: string, index: number) => void
  closeClips: () => void
  clearPasses: () => void
  wipe: () => void
}

const uid = () => Math.random().toString(36).slice(2, 10)
const timers = new Set<number>()
const later = (ms: number, fn: () => void) => {
  const t = window.setTimeout(() => {
    timers.delete(t)
    fn()
  }, ms)
  timers.add(t)
}

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const push = (id: string, m: DistributiveOmit<Message, 'id' | 'at'>) =>
        set(s => ({
          messages: { ...s.messages, [id]: [...(s.messages[id] ?? []), { ...m, id: uid(), at: Date.now() } as Message] },
          matches: s.matches.map(x =>
            x.id === id && m.from === 'them' && !(s.view === 'chat' && s.chatId === id) ? { ...x, unread: x.unread + 1 } : x,
          ),
        }))

      const theyReply = (id: string, delay = 1400) => {
        const p = byId(id)
        if (!p) return
        set({ typing: id })
        later(delay, () => {
          const mine = (get().messages[id] ?? []).filter(m => m.from === 'me').length
          push(id, { from: 'them', kind: 'text', text: p.replies[mine % p.replies.length] })
          set({ typing: null })
          const hasSplit = Object.values(get().splits).some(s => s.id.startsWith(`${id}:`))
          if (mine === 2 && !hasSplit) {
            later(1100, () => {
              const splitId = `${id}:${uid()}`
              set(s => ({
                splits: {
                  ...s.splits,
                  [splitId]: { id: splitId, producerPct: 50, publishingPct: 50, terms: ['Credit both on DSPs', 'Stems shared after lock'], by: 'them', status: 'proposed' },
                },
              }))
              push(id, { from: 'them', kind: 'split', splitId })
            })
          }
        })
      }

      return {
        role: null,
        me: null,
        region: 'INTL',
        decisions: [],
        matches: [],
        messages: {},
        splits: {},
        drops: [],
        clips: [],
        clipView: null,
        view: 'deck',
        chatId: null,
        lockModal: null,
        typing: null,
        dropOpen: false,

        setRole: role => set({ role }),

        completeOnboarding: me => set({ me, view: 'deck' }),

        updateMyLinks: patch => set(s => (s.me ? { me: { ...s.me, ...patch } } : {})),

        // Public, read-only profile of the person in the open chat (never the current user).
        openPeer: () => set(s => (s.chatId ? { view: 'peer' } : {})),

        setRegion: region => set({ region }),

        decide: (id, verdict) => {
          const p = byId(id)
          if (!p) return false
          const matched = verdict === 'lock' && p.likesYou
          const decision: Decision = { id, verdict, matched }
          if (!matched) {
            set(s => ({ decisions: [...s.decisions, decision] }))
            return false
          }
          const rate = matchRate(p, get().me?.tags ?? [])
          set(s => ({
            decisions: [...s.decisions, decision],
            matches: [{ id, at: Date.now(), unread: 1 }, ...s.matches.filter(m => m.id !== id)],
            lockModal: id,
            messages: {
              ...s.messages,
              [id]: [
                { id: uid(), at: Date.now(), from: 'system', kind: 'text', text: `You matched · ${rate}% match rate` },
                { id: uid(), at: Date.now(), from: 'them', kind: 'text', text: p.replies[0] },
              ],
            },
          }))
          return true
        },

        rewind: () => {
          const last = get().decisions.at(-1)
          if (!last) return null
          set(s => {
            const messages = { ...s.messages }
            if (last.matched) delete messages[last.id]
            return {
              decisions: s.decisions.slice(0, -1),
              matches: last.matched ? s.matches.filter(m => m.id !== last.id) : s.matches,
              messages,
            }
          })
          return last.id
        },

        dismissLock: () => set({ lockModal: null }),

        go: view => set({ view, lockModal: null }),

        openChat: id =>
          set(s => ({
            view: 'chat',
            chatId: id,
            lockModal: null,
            matches: s.matches.map(m => (m.id === id ? { ...m, unread: 0 } : m)),
          })),

        send: (id, msg) => {
          push(id, { ...msg, from: 'me' } as DistributiveOmit<Message, 'id' | 'at'>)
          if (msg.kind === 'socials') {
            const p = byId(id)
            if (p) later(1200, () => push(id, { from: 'them', kind: 'socials', ig: p.socials.ig, sc: p.socials.sc, name: p.name }))
            return
          }
          theyReply(id, msg.kind === 'voice' ? 2200 : 1400)
        },

        proposeSplit: (id, terms) => {
          const splitId = `${id}:${uid()}`
          set(s => ({ splits: { ...s.splits, [splitId]: { ...terms, id: splitId, by: 'me', status: 'proposed' } } }))
          push(id, { from: 'me', kind: 'split', splitId })
          set({ typing: id })
          later(1800, () => {
            set(s => ({ typing: null, splits: { ...s.splits, [splitId]: { ...s.splits[splitId], status: 'locked' } } }))
            push(id, { from: 'system', kind: 'text', text: 'Split sheet signed by both sides. Stems unlocked' })
          })
        },

        acceptSplit: splitId => {
          const id = splitId.split(':')[0]
          set(s => ({ splits: { ...s.splits, [splitId]: { ...s.splits[splitId], status: 'locked' } } }))
          push(id, { from: 'system', kind: 'text', text: 'Split sheet signed by both sides. Stems unlocked' })
        },

        setDropOpen: dropOpen => set({ dropOpen }),

        publishDrop: d => set(s => ({ drops: [{ ...d, id: uid(), createdAt: Date.now() }, ...s.drops], dropOpen: false })),

        addClip: async (c, file) => {
          const id = uid()
          await saveClipFile(id, file)
          try {
            set(s => ({ clips: [{ ...c, id, createdAt: Date.now() }, ...s.clips] }))
          } catch (e) {
            // localStorage is full: undo both halves so no clip is left half saved.
            await deleteClipFile(id).catch(() => undefined)
            set(s => ({ clips: s.clips.filter(x => x.id !== id) }))
            throw e
          }
        },

        removeClip: async id => {
          set(s => ({ clips: s.clips.filter(c => c.id !== id) }))
          await deleteClipFile(id).catch(() => undefined)
        },

        openClips: (owner, index) => set({ clipView: { owner, index } }),

        closeClips: () => set({ clipView: null }),

        clearPasses: () => set(s => ({ decisions: s.decisions.filter(d => d.verdict !== 'pass') })),

        wipe: () => {
          timers.forEach(t => clearTimeout(t))
          timers.clear()
          void clearClipFiles().catch(() => undefined)
          set({
            role: null,
            me: null,
            region: 'INTL',
            decisions: [],
            matches: [],
            messages: {},
            splits: {},
            drops: [],
            clips: [],
            clipView: null,
            view: 'deck',
            chatId: null,
            lockModal: null,
            typing: null,
            dropOpen: false,
          })
        },
      }
    },
    {
      name: 'soundswipe-save-v2',
      partialize: s => ({
        role: s.role,
        me: s.me,
        region: s.region,
        decisions: s.decisions,
        matches: s.matches,
        messages: s.messages,
        splits: s.splits,
        drops: s.drops,
        clips: s.clips,
      }),
    },
  ),
)

export function useFeed() {
  const role = useStore(s => s.role)
  const me = useStore(s => s.me)
  const region = useStore(s => s.region)
  const decisions = useStore(s => s.decisions)
  const seen = new Set(decisions.map(d => d.id))
  const tags = me?.tags ?? []
  return PROFILES.filter(p => p.role !== role && !seen.has(p.id) && (region === 'INTL' || p.country === region)).sort(
    (a, b) => matchRate(b, tags) - matchRate(a, tags),
  )
}
