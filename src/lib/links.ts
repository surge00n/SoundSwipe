export type LinkService = 'spotify' | 'soundcloud'

export const OTHER_SOCIALS_MAX = 160

const PATTERNS: Record<LinkService, RegExp> = {
  // open.spotify.com/artist/<id> or /user/<id>, with optional /intl-xx/ prefix and query string
  spotify: /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:artist|user)\/[A-Za-z0-9._-]+\/?(?:\?[^\s#]*)?$/,
  // soundcloud.com/<user>[/...], with optional www. or m.
  soundcloud: /^https:\/\/(?:www\.|m\.)?soundcloud\.com\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/?(?:\?[^\s#]*)?$/,
}

export const LINK_HINT: Record<LinkService, string> = {
  spotify: 'open.spotify.com/artist/…',
  soundcloud: 'soundcloud.com/your-name',
}

/** Returns the canonical https URL, or null when the input is not a profile link of that service. */
export function normalizeLink(service: LinkService, raw: string): string | null {
  let s = raw.trim()
  if (!s) return null
  if (!/^[a-z]+:\/\//i.test(s)) s = `https://${s}`
  s = s.replace(/^http:\/\//i, 'https://')
  try {
    const u = new URL(s)
    if (u.protocol !== 'https:') return null
    u.hash = ''
    const out = `https://${u.host.toLowerCase()}${u.pathname}${u.search}`
    return PATTERNS[service].test(out) ? out : null
  } catch {
    return null
  }
}

/** Short label for display: host + path without the protocol. */
export function prettyLink(url: string) {
  return url.replace(/^https:\/\/(www\.)?/, '').replace(/\?.*$/, '').replace(/\/$/, '')
}
