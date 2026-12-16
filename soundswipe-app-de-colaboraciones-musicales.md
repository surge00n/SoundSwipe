# SoundSwipe (MVP)

A Tinder-style app for music collabs: producers and vocalists swipe demos and beats, match, and close the collab in a chat with a quick split sheet.

## Run it

```powershell
npm install
npm run dev
```

Open http://localhost:5173 (mobile-first, 420px frame on desktop too).

## Structure

```
src/
  audio/engine.ts        Procedural Web Audio engine (drums, 808, pads, leads, formant "voice")
  audio/useEngine.ts     React hook for playback state
  audio/uploads.ts       In-memory URLs for files uploaded during the session
  data/mockTracks.ts     12 profiles (6 producers, 6 vocalists) with real BPM/key metadata
  store/useStore.ts      Zustand + localStorage: role, decisions, matches, chat, splits
  components/
    Onboarding.tsx       Side picker [PRODUCER]/[VOCALIST] + profile (3 tags, 1–3 demos ≤60s)
    Deck.tsx             Cave deck + controls (Lock / Play-Pause / Pass) + keyboard shortcuts
    SwipeCard.tsx        Drag card (framer-motion), side A / side B tracks, LOCK IN / SKIP stamps
    AudioWaveform.tsx    Waveform with touch/mouse scrub (doesn't trigger the swipe)
    Spectrum.tsx         Real-time spectrum over the artwork
    Artwork.tsx          Generative covers (vinyl, shards, halftone, orbits, sneaker boxes, glyph)
    MatchModal.tsx       "IT'S A LOCK!" screen
    Locks.tsx            List of active matches with status
    ChatRoom.tsx         Collab Room: text, voice notes, stems links, tag exchange; tap the header to open their profile
    PeerProfile.tsx      Read-only public profile of the person you are chatting with
    ProfileView.tsx      My Tag: your profile, stats, music links editor, drops
    ProfileLinks.tsx     Spotify / SoundCloud / other socials editor and safe external links
    DropSheet.tsx        Upload a drop (audio + cover)
    RegionPicker.tsx     Country filter for the deck
    Settings.tsx         Settings (switch side, wipe data)
    SplitWidget.tsx      Split sheet proposal / signing (raffle-ticket style)
  lib/links.ts           Spotify / SoundCloud profile URL validation
```

## Keyboard shortcuts (desktop)

`←` Lock in · `→` Pass · `Space` Play/Pause

## MVP notes

- Mock profiles have a `likesYou` flag: if they liked you, a LOCK IN gives a match. SUPER DROP always matches.
- After your second message, the other side proposes a 50/50 split so you can sign with one click.
- Uploaded files are only playable during the session (local object URL). Swapping in Supabase Storage is the next step.
