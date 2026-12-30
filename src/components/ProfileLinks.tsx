import { useState } from 'react'
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { LINK_HINT, normalizeLink, OTHER_SOCIALS_MAX, prettyLink, type LinkService } from '../lib/links'
import { useStore } from '../store/useStore'

const NAMES: Record<LinkService, string> = { spotify: 'Spotify', soundcloud: 'SoundCloud' }
const FIELD: Record<LinkService, 'spotify' | 'sc'> = { spotify: 'spotify', soundcloud: 'sc' }

/** Opens a validated profile URL in a new tab, without giving it access to this window. */
export function ExternalProfileLink({ service, url }: { service: LinkService; url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="btn-ghost h-14 w-full justify-between rounded-[20px] px-4 text-left"
    >
      <span className="flex min-w-0 flex-col">
        <span className="text-[12px] leading-4 text-muted">{NAMES[service]}</span>
        <span className="truncate text-[15px] font-normal leading-5">{prettyLink(url)}</span>
      </span>
      <ExternalLink size={16} strokeWidth={1.5} className="shrink-0 text-muted" />
    </a>
  )
}

/** My Tag editor for the current user's own music links and other socials. */
export function MyLinksEditor() {
  const me = useStore(s => s.me)
  if (!me) return null
  return (
    <section className="glass relative flex flex-col gap-3 rounded-panel p-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-[18px] font-semibold leading-6">Music and socials</h2>
        <p className="text-[13px] leading-5 text-soft">Optional. Only the ones you add are shown.</p>
      </div>
      <LinkRow service="spotify" value={me.spotify ?? ''} />
      <LinkRow service="soundcloud" value={me.sc ?? ''} />
      <OtherSocialsRow value={me.otherSocials ?? ''} />
    </section>
  )
}

function LinkRow({ service, value }: { service: LinkService; value: string }) {
  const updateMyLinks = useStore(s => s.updateMyLinks)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const valid = value ? normalizeLink(service, value) : null
  const id = `link-${service}`

  const start = () => {
    setDraft(value)
    setError('')
    setEditing(true)
  }

  const save = () => {
    if (!draft.trim()) {
      setError(`Add a ${NAMES[service]} link or press Cancel.`)
      return
    }
    const url = normalizeLink(service, draft)
    if (!url) {
      setError(`That isn't a ${NAMES[service]} profile link. Example: ${LINK_HINT[service]}`)
      return
    }
    updateMyLinks({ [FIELD[service]]: url })
    setEditing(false)
  }

  const remove = () => {
    updateMyLinks({ [FIELD[service]]: '' })
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={id} className="text-[13px] leading-5 text-soft">
          {NAMES[service]}
        </label>
        <input
          id={id}
          value={draft}
          onChange={e => {
            setDraft(e.target.value)
            setError('')
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') save()
            if (e.key === 'Escape') setEditing(false)
          }}
          placeholder={LINK_HINT[service]}
          inputMode="url"
          autoComplete="url"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="field font-mono text-[13px]"
          autoFocus
        />
        {error && (
          <span id={`${id}-error`} className="text-[13px] text-negative">
            {error}
          </span>
        )}
        <div className="flex gap-2">
          <button onClick={() => setEditing(false)} className="btn-ghost h-10 flex-1">
            Cancel
          </button>
          <button onClick={save} className="btn-primary h-10 flex-1">
            Save
          </button>
        </div>
      </div>
    )
  }

  if (!value) {
    return (
      <button onClick={start} className="glass-flat relative flex h-12 w-full items-center gap-2 rounded-[20px] px-4 text-[15px] text-white/75 transition-colors duration-150 ease-out hover:text-white">
        <Plus size={16} strokeWidth={1.5} /> Add {NAMES[service]}
      </button>
    )
  }

  return (
    <div className="flex items-center gap-2">
      {valid ? (
        <div className="min-w-0 flex-1">
          <ExternalProfileLink service={service} url={valid} />
        </div>
      ) : (
        <div className="flex h-14 min-w-0 flex-1 flex-col justify-center rounded-[20px] border border-negative/40 bg-negative/[0.06] px-4">
          <span className="text-[12px] leading-4 text-muted">{NAMES[service]}</span>
          <span className="truncate text-[13px] leading-5 text-negative">Invalid link. Edit or remove it</span>
        </div>
      )}
      <button onClick={start} aria-label={`Edit ${NAMES[service]}`} className="btn-ghost h-14 w-12 shrink-0 rounded-[20px] text-white/70">
        <Pencil size={16} strokeWidth={1.5} />
      </button>
      <button onClick={remove} aria-label={`Remove ${NAMES[service]}`} className="btn-ghost h-14 w-12 shrink-0 rounded-[20px] text-white/70">
        <Trash2 size={16} strokeWidth={1.5} />
      </button>
    </div>
  )
}

function OtherSocialsRow({ value }: { value: string }) {
  const updateMyLinks = useStore(s => s.updateMyLinks)
  const [draft, setDraft] = useState(value)
  const dirty = draft.trim() !== value

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor="other-socials" className="text-[13px] leading-5 text-soft">
          Other socials
        </label>
        <span className="meta">
          {draft.length}/{OTHER_SOCIALS_MAX}
        </span>
      </div>
      <textarea
        id="other-socials"
        value={draft}
        onChange={e => setDraft(e.target.value.slice(0, OTHER_SOCIALS_MAX))}
        maxLength={OTHER_SOCIALS_MAX}
        rows={2}
        placeholder="Instagram @you · TikTok @you"
        className="field resize-none"
      />
      {dirty && (
        <div className="flex gap-2">
          <button onClick={() => setDraft(value)} className="btn-ghost h-10 flex-1">
            Discard
          </button>
          <button onClick={() => updateMyLinks({ otherSocials: draft.trim() })} className="btn-primary h-10 flex-1">
            Save
          </button>
        </div>
      )}
    </div>
  )
}
