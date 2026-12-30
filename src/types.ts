export type Role = 'producer' | 'vocalist'

export type Mode = 'minor' | 'major' | 'dorian' | 'phrygian'
export type DrumStyle = 'trap' | 'drill' | 'boombap' | 'pluggnb' | 'rnb' | 'afro' | 'jersey'
export type LeadVoice = 'bell' | 'pluck' | 'keys' | 'flute' | 'voice' | 'rap'
export type ArtStyle = 'vinyl' | 'shard' | 'halftone' | 'orbit' | 'stack' | 'glyph'

export interface Recipe {
  bpm: number
  root: string
  mode: Mode
  progression: number[]
  drums: DrumStyle
  lead: LeadVoice
  focus: 'beat' | 'vocal'
  seed: number
  swing?: number
}

export interface Track {
  title: string
  recipe: Recipe
}

export interface Profile {
  id: string
  role: Role
  name: string
  city: string
  country: string
  coords: string
  code: string
  tags: string[]
  genre: string
  vibe: string
  voice?: string
  reference: string
  level: number
  streak: number
  drop: number
  bio: string
  art: { style: ArtStyle; a: string; b: string; ground?: string }
  socials: { ig: string; sc: string; spotify?: string; other?: string }
  likesYou: boolean
  replies: string[]
  tracks: Track[]
}

export interface MyProfile {
  name: string
  city: string
  tags: string[]
  ig: string
  /** SoundCloud profile URL (validated, https) or '' */
  sc: string
  /** Spotify profile URL (validated, https) or '' */
  spotify?: string
  /** Free text describing other socials (Instagram, TikTok…), max OTHER_SOCIALS_MAX chars */
  otherSocials?: string
  uploads: { name: string; seconds: number }[]
  sketch: Recipe
}

export type Verdict = 'lock' | 'pass'

export interface Drop {
  id: string
  title: string
  bpm: number
  key: string
  tags: string[]
  cover: string | null
  coverSeed: number
  audioName: string
  seconds: number
  createdAt: number
}

/** A short vertical video on My tag. The file itself is stored apart, see lib/clipFiles.ts. */
export interface Clip {
  id: string
  caption: string
  seconds: number
  poster: string | null
  createdAt: number
}

export interface Decision {
  id: string
  verdict: Verdict
  matched: boolean
}

export interface Split {
  id: string
  producerPct: number
  publishingPct: number
  terms: string[]
  by: 'me' | 'them'
  status: 'proposed' | 'locked'
}

export type Message =
  | { id: string; from: 'me' | 'them' | 'system'; at: number; kind: 'text'; text: string }
  | { id: string; from: 'me' | 'them'; at: number; kind: 'link'; url: string; label: string }
  | { id: string; from: 'me' | 'them'; at: number; kind: 'voice'; src: string; seconds: number }
  | { id: string; from: 'me' | 'them'; at: number; kind: 'socials'; ig: string; sc: string; name: string }
  | { id: string; from: 'me' | 'them'; at: number; kind: 'split'; splitId: string }

export interface Match {
  id: string
  at: number
  unread: number
}
