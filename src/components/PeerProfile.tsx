import { byId } from '../data/mockTracks'
import { normalizeLink, OTHER_SOCIALS_MAX } from '../lib/links'
import { useStore } from '../store/useStore'
import Artwork from './Artwork'
import { PeerClips } from './Clips'
import { ExternalProfileLink } from './ProfileLinks'
import { BackBar, ROLE_NAME } from './ui'

/** Read-only public profile of the person on the other side of the open chat. */
export default function PeerProfile() {
  const chatId = useStore(s => s.chatId)
  const isMatch = useStore(s => s.matches.some(m => m.id === s.chatId))
  const go = useStore(s => s.go)
  // Only people you have a lock with can be viewed, and only through their own chat.
  const p = chatId && isMatch ? byId(chatId) : undefined

  const back = <BackBar label={p ? 'Chat' : 'Locks'} onBack={() => go(p ? 'chat' : 'locks')} />

  if (!p) {
    return (
      <div className="flex h-full flex-col">
        {back}
        <p className="px-4 py-12 text-center text-[15px] text-soft">This profile isn't available</p>
      </div>
    )
  }

  const spotify = p.socials.spotify ? normalizeLink('spotify', p.socials.spotify) : null
  const soundcloud = p.socials.sc ? normalizeLink('soundcloud', p.socials.sc) : null
  const other = (p.socials.other ?? (p.socials.ig ? `Instagram ${p.socials.ig}` : '')).slice(0, OTHER_SOCIALS_MAX).trim()
  const location = [p.city, p.country].filter(Boolean).join(', ')

  return (
    <div className="flex h-full flex-col">
      {back}
      <div className="flex flex-1 flex-col gap-8 overflow-y-auto px-4 pb-8 pt-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="glass relative rounded-[30px] p-2.5"><div className="h-40 w-40 overflow-hidden rounded-[20px]">
            <Artwork style={p.art.style} a={p.art.a} b={p.art.b} ground={p.art.ground} seed={p.drop * 31} label={p.name} className="h-full w-full" />
          </div></div>
          <div className="flex flex-col items-center gap-1">
            <h1 className="text-[28px] font-semibold leading-8">{p.name}</h1>
            <span className="text-[13px] leading-5 text-soft">
              {ROLE_NAME[p.role]}
              {location && ` · ${location}`}
            </span>
          </div>
          {p.bio && <p className="max-w-[320px] text-[15px] leading-[22px] text-soft">{p.bio}</p>}
        </div>

        <PeerClips profile={p} />

        {(spotify || soundcloud) && (
          <div className="flex w-full flex-col gap-2">
            {spotify && <ExternalProfileLink service="spotify" url={spotify} />}
            {soundcloud && <ExternalProfileLink service="soundcloud" url={soundcloud} />}
          </div>
        )}

        {other && (
          <div className="glass relative flex flex-col gap-1 rounded-card p-4">
            <span className="label">Other socials</span>
            <p className="whitespace-pre-line break-words text-[15px] leading-[22px]">{other}</p>
          </div>
        )}

        {!spotify && !soundcloud && !other && <p className="text-center text-[13px] text-muted">No links added yet</p>}
      </div>
    </div>
  )
}
