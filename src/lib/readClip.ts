export const CLIP_MAX_SECONDS = 60
export const CLIP_MAX_MB = 100
export const CLIP_MAX_COUNT = 12
export const CAPTION_MAX = 80

const POSTER_WIDTH = 270

export interface ClipDraft {
  file: File
  url: string
  seconds: number
  poster: string | null
}

const once = (el: HTMLVideoElement, event: string, ms: number) =>
  new Promise<void>((resolve, reject) => {
    const done = (fn: () => void) => () => {
      clearTimeout(timer)
      el.removeEventListener(event, ok)
      el.removeEventListener('error', bad)
      fn()
    }
    const ok = done(resolve)
    const bad = done(() => reject(new Error(event)))
    const timer = setTimeout(bad, ms)
    el.addEventListener(event, ok)
    el.addEventListener('error', bad)
  })

/** Checks a picked video and grabs a poster frame. Throws an Error whose message can be shown as is. */
export async function readClip(file: File): Promise<ClipDraft> {
  if (file.size > CLIP_MAX_MB * 1024 * 1024) throw new Error(`That video is over ${CLIP_MAX_MB} MB. Export a lighter version`)

  const url = URL.createObjectURL(file)
  const v = document.createElement('video')
  v.muted = true
  v.playsInline = true
  v.preload = 'auto'
  const fail = (message: string): never => {
    URL.revokeObjectURL(url)
    throw new Error(message)
  }

  try {
    const ready = once(v, 'loadedmetadata', 15000)
    v.src = url
    v.load()
    await ready
  } catch {
    return fail("This browser can't play that video. Try an .mp4")
  }
  if (!v.videoWidth) return fail("This browser can't play that video. Try an .mp4")

  // Videos recorded in a browser report no length until they are read to the end.
  if (!Number.isFinite(v.duration)) {
    const known = once(v, 'durationchange', 5000).catch(() => undefined)
    v.currentTime = 1e7
    await known
  }
  if (!Number.isFinite(v.duration)) return fail("Couldn't read how long that video is. Try an .mp4")
  if (v.duration > CLIP_MAX_SECONDS + 0.5) return fail(`That video is ${Math.round(v.duration)}s long. Cut it to ${CLIP_MAX_SECONDS}s or less`)
  if (v.videoHeight <= v.videoWidth) return fail('Clips are vertical. Pick a video filmed upright')

  let poster: string | null = null
  try {
    const sought = once(v, 'seeked', 5000)
    v.currentTime = Math.min(0.5, v.duration / 2)
    await sought
    const canvas = document.createElement('canvas')
    canvas.width = POSTER_WIDTH
    canvas.height = Math.round((POSTER_WIDTH * v.videoHeight) / v.videoWidth)
    canvas.getContext('2d')!.drawImage(v, 0, 0, canvas.width, canvas.height)
    poster = canvas.toDataURL('image/jpeg', 0.72)
  } catch {
    // The clip still works without a poster.
  }
  const seconds = Math.max(1, Math.round(v.duration))
  v.removeAttribute('src')
  v.load()
  return { file, url, seconds, poster }
}
