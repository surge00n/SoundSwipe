import type { DrumStyle, LeadVoice, Mode, Recipe } from '../types'

export const STEPS_PER_BAR = 16
export const BARS = 8
export const TOTAL_STEPS = STEPS_PER_BAR * BARS

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLATS: Record<string, string> = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' }
const MODES: Record<Mode, number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
}

type Vowel = 'a' | 'e' | 'i' | 'o' | 'u'
const VOWELS: Record<Vowel, [number, number][]> = {
  a: [[800, 1], [1150, 0.5], [2900, 0.22]],
  e: [[400, 1], [2000, 0.4], [2550, 0.18]],
  i: [[300, 1], [2300, 0.35], [3000, 0.18]],
  o: [[450, 1], [800, 0.55], [2830, 0.12]],
  u: [[325, 1], [700, 0.3], [2530, 0.1]],
}
const VOWEL_KEYS = Object.keys(VOWELS) as Vowel[]

interface Kit {
  kick: string
  snare: string
  hat: string
  open?: string
  rim?: boolean
  glide?: boolean
  bass: 'sub808' | 'short' | 'sustain'
}

const KITS: Record<DrumStyle, Kit> = {
  trap: { kick: 'x.....x...x.....', snare: '........x.......', hat: 'x.x.x.x.x.x.x3x3', bass: 'sub808' },
  drill: { kick: 'x.........x..o..', snare: '........x.....o.', hat: 'x..x..x...x.x..3', bass: 'sub808', glide: true },
  boombap: { kick: 'x.....x..x......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', open: '..............o.', bass: 'short' },
  pluggnb: { kick: 'x.........x.....', snare: '........x.......', hat: 'x...x...x...x.3.', bass: 'sub808' },
  rnb: { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.xxx.x.x.xxx.x.', rim: true, bass: 'sustain' },
  afro: { kick: 'x...x...x...x...', snare: '...x..x....x..x.', hat: 'x.xxx.xxx.xxx.xx', rim: true, bass: 'short' },
  jersey: { kick: 'x..x..x...x.x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: 'short' },
}

interface Note { midi: number; len: number; vowel?: Vowel; glideTo?: number }
interface Step {
  kick: number
  snare: number
  hat: number
  roll: boolean
  open: number
  bass?: Note
  chord?: number[]
  lead?: Note
}
export interface Pattern { steps: Step[]; energy: number[]; recipe: Recipe }

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const vel = (c: string) => (c === 'x' || c === '3' ? 1 : c === 'o' ? 0.55 : 0)
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function rootIndex(root: string) {
  const r = FLATS[root] ?? root
  return Math.max(0, NOTES.indexOf(r))
}

function degreeMidi(r: Recipe, degree: number, octave: number) {
  const scale = MODES[r.mode]
  const oct = Math.floor(degree / 7)
  const idx = ((degree % 7) + 7) % 7
  return 12 * (octave + 1) + rootIndex(r.root) + scale[idx] + 12 * oct
}

function buildLead(r: Recipe, rand: () => number, steps: Step[]) {
  const lead: LeadVoice = r.lead
  const chordAt = (bar: number) => r.progression[bar % r.progression.length]

  if (lead === 'voice' || lead === 'rap') {
    const rap = lead === 'rap'
    for (let phrase = 0; phrase < BARS; phrase += 2) {
      let s = phrase * STEPS_PER_BAR + (rap ? 0 : 2)
      const end = (phrase + 2) * STEPS_PER_BAR - (rap ? 2 : 4)
      let deg = chordAt(phrase) + (rap ? 0 : 2 + Math.floor(rand() * 3))
      let prev: Note | undefined
      while (s < end) {
        const len = rap ? (rand() < 0.7 ? 1 : 2) : 2 + Math.floor(rand() * 4)
        if (rap && rand() < 0.18) { s += 1; continue }
        deg += rap ? Math.round((rand() - 0.5) * 2) : Math.round((rand() - 0.45) * 3)
        const base = chordAt(Math.floor(s / STEPS_PER_BAR))
        deg = Math.min(base + 7, Math.max(base - 2, deg))
        const note: Note = {
          midi: degreeMidi(r, deg, rap ? 3 : 4),
          len: Math.min(len, end - s),
          vowel: VOWEL_KEYS[Math.floor(rand() * VOWEL_KEYS.length)],
        }
        if (prev && r.seed % 3 === 0) prev.glideTo = note.midi
        steps[s].lead = note
        prev = note
        s += len + (rap ? 0 : rand() < 0.25 ? 2 : 0)
      }
    }
    return
  }

  const motif: (number | null)[] = Array.from({ length: 16 }, (_, i) =>
    rand() < (i % 2 === 0 ? 0.62 : 0.32) ? Math.floor(rand() * 5) : null,
  )
  for (let bar = 0; bar < BARS; bar++) {
    const lift = bar >= 4 && bar % 4 === 2 ? 7 : 0
    for (let e = 0; e < 8; e++) {
      const m = motif[(bar % 2) * 8 + e]
      if (m === null) continue
      const s = bar * STEPS_PER_BAR + e * 2
      const deg = chordAt(bar) + [0, 2, 4, 7, 9][m] + lift
      steps[s].lead = { midi: degreeMidi(r, deg, lead === 'flute' ? 5 : 4), len: lead === 'keys' ? 4 : 2 }
    }
  }
}

export function buildPattern(r: Recipe): Pattern {
  const rand = rng(r.seed)
  const kit = KITS[r.drums]
  const vocal = r.focus === 'vocal'
  const steps: Step[] = Array.from({ length: TOTAL_STEPS }, () => ({ kick: 0, snare: 0, hat: 0, roll: false, open: 0 }))

  for (let i = 0; i < TOTAL_STEPS; i++) {
    const bar = Math.floor(i / STEPS_PER_BAR)
    const p = i % STEPS_PER_BAR
    const intro = bar === 0 && !vocal
    const breakdown = bar === 7 && p >= 8
    const st = steps[i]
    const drumGain = vocal ? 0.55 : 1
    if (!intro && !breakdown) {
      st.kick = vel(kit.kick[p]) * drumGain
      st.snare = vel(kit.snare[p]) * drumGain
      st.open = kit.open ? vel(kit.open[p]) * drumGain : 0
    }
    if (!breakdown) {
      st.hat = vel(kit.hat[p]) * drumGain * (0.7 + rand() * 0.3)
      st.roll = kit.hat[p] === '3' && rand() < 0.75
    }
    if (p === 0) {
      const d = r.progression[bar % r.progression.length]
      st.chord = [0, 2, 4, kit.bass === 'sustain' ? 6 : 7].map(o => degreeMidi(r, d + o, 3))
    }
  }

  for (let bar = 0; bar < BARS; bar++) {
    const rootMidi = degreeMidi(r, r.progression[bar % r.progression.length], kit.bass === 'sub808' ? 1 : 2)
    const hits: number[] = []
    for (let p = 0; p < STEPS_PER_BAR; p++) if (vel(kit.kick[p]) > 0) hits.push(p)
    if (kit.bass === 'sustain') hits.splice(0, hits.length, 0)
    hits.forEach((p, k) => {
      const i = bar * STEPS_PER_BAR + p
      if (steps[i].kick === 0 && bar !== 0) return
      const next = hits[k + 1] ?? STEPS_PER_BAR
      const len = kit.bass === 'short' ? Math.min(3, next - p) : next - p
      const nextRoot = degreeMidi(r, r.progression[(bar + 1) % r.progression.length], 1)
      steps[i].bass = {
        midi: rootMidi,
        len,
        glideTo: kit.glide && k === hits.length - 1 && nextRoot !== rootMidi ? nextRoot : undefined,
      }
    })
  }

  buildLead(r, rand, steps)

  const energy: number[] = []
  let prev = 0
  for (const st of steps) {
    const hit = st.kick * 1 + st.snare * 0.85 + (st.bass ? 0.55 : 0) + (st.lead ? (vocal ? 0.7 : 0.35) : 0) + st.hat * 0.18 + (st.chord ? 0.3 : 0)
    prev = Math.max(hit, prev * 0.62)
    energy.push(prev + 0.08 + rand() * 0.07)
  }
  const max = Math.max(...energy)
  return { steps, energy: energy.map(e => e / max), recipe: r }
}

type Listener = (s: { key: string | null; playing: boolean }) => void

class Engine {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private bus: GainNode | null = null
  analyser!: AnalyserNode
  private noise!: AudioBuffer
  private curve = new Float32Array(1024)
  private drive: WaveShaperNode | null = null
  private pattern: Pattern | null = null
  private cache = new Map<string, Pattern>()
  private timer: number | null = null
  private step = 0
  private nextTime = 0
  private anchorStep = 0
  private anchorTime = 0
  private lastLead: { midi: number; end: number } | null = null
  key: string | null = null
  playing = false
  private listeners = new Set<Listener>()
  private fileAudio: HTMLAudioElement | null = null

  private ensure() {
    if (this.ctx) return this.ctx
    const ctx = new AudioContext({ latencyHint: 'interactive' })
    this.ctx = ctx
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 4
    this.master = ctx.createGain()
    this.master.gain.value = 0.85
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 256
    this.analyser.smoothingTimeConstant = 0.78
    this.master.connect(comp).connect(this.analyser).connect(ctx.destination)
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    for (let i = 0; i < this.curve.length; i++) {
      const x = (i / this.curve.length) * 2 - 1
      this.curve[i] = Math.tanh(x * 2.6)
    }
    return ctx
  }

  unlock() {
    const ctx = this.ensure()
    if (ctx.state === 'suspended') void ctx.resume()
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn)
    return () => { this.listeners.delete(fn) }
  }

  private emit() {
    this.listeners.forEach(l => l({ key: this.key, playing: this.playing }))
  }

  pattern_(key: string, recipe: Recipe) {
    let p = this.cache.get(key)
    if (!p) {
      p = buildPattern(recipe)
      this.cache.set(key, p)
    }
    return p
  }

  get secPerStep() {
    return this.pattern ? 60 / this.pattern.recipe.bpm / 4 : 0.1
  }

  duration(recipe: Recipe) {
    return (60 / recipe.bpm / 4) * TOTAL_STEPS
  }

  play(key: string, recipe: Recipe, from = 0) {
    const ctx = this.ensure()
    if (ctx.state === 'suspended') void ctx.resume()
    this.stopFile()
    this.halt()
    this.pattern = this.pattern_(key, recipe)
    this.key = key
    this.bus = ctx.createGain()
    this.bus.connect(this.master)
    this.drive = ctx.createWaveShaper()
    this.drive.curve = this.curve
    this.drive.connect(this.bus)
    this.step = Math.floor(from * TOTAL_STEPS) % TOTAL_STEPS
    this.nextTime = ctx.currentTime + 0.04
    this.anchorStep = this.step
    this.anchorTime = this.nextTime
    this.lastLead = null
    this.playing = true
    this.timer = window.setInterval(this.tick, 25)
    this.tick()
    this.emit()
  }

  get suspended() {
    return !this.ctx || this.ctx.state === 'suspended'
  }

  toggle(key: string, recipe: Recipe) {
    if (this.ctx && this.ctx.state === 'suspended' && this.key === key && this.playing) {
      void this.ctx.resume()
      return
    }
    if (this.key === key && this.playing) return this.pause()
    const resumeAt = this.key === key ? this.progress() : 0
    this.play(key, recipe, resumeAt)
  }

  pause() {
    this.halt()
    this.stopFile()
    this.playing = false
    this.emit()
  }

  stop() {
    this.pause()
    this.key = null
    this.emit()
  }

  seek(frac: number) {
    if (!this.pattern || !this.key) return
    this.play(this.key, this.pattern.recipe, Math.min(0.999, Math.max(0, frac)))
  }

  progress() {
    if (!this.ctx || !this.pattern) return 0
    if (!this.playing) return this.anchorStep / TOTAL_STEPS
    const elapsed = Math.max(0, this.ctx.currentTime - this.anchorTime) / this.secPerStep
    return ((this.anchorStep + elapsed) % TOTAL_STEPS) / TOTAL_STEPS
  }

  playFile(key: string, url: string) {
    this.ensure()
    this.halt()
    this.stopFile()
    const a = new Audio(url)
    a.onended = () => this.pause()
    void a.play()
    this.fileAudio = a
    this.key = key
    this.playing = true
    this.emit()
  }

  private stopFile() {
    if (this.fileAudio) {
      this.fileAudio.pause()
      this.fileAudio = null
    }
  }

  private halt() {
    if (this.timer !== null) {
      clearInterval(this.timer)
      this.timer = null
    }
    if (this.ctx && this.playing && this.pattern) {
      this.anchorStep = Math.floor(this.progress() * TOTAL_STEPS)
      this.anchorTime = this.ctx.currentTime
    }
    if (this.bus && this.ctx) {
      const b = this.bus
      const t = this.ctx.currentTime
      b.gain.setValueAtTime(b.gain.value, t)
      b.gain.linearRampToValueAtTime(0, t + 0.04)
      setTimeout(() => b.disconnect(), 120)
      this.bus = null
      this.drive = null
    }
  }

  private tick = () => {
    const ctx = this.ctx
    if (!ctx || !this.pattern) return
    const sps = this.secPerStep
    const swing = this.pattern.recipe.swing ?? 0
    while (this.nextTime < ctx.currentTime + 0.12) {
      const t = this.nextTime + (this.step % 2 === 1 ? swing * sps : 0)
      this.schedule(this.pattern.steps[this.step], t, sps)
      this.nextTime += sps
      this.step = (this.step + 1) % TOTAL_STEPS
      if (this.step === 0) {
        this.anchorStep = 0
        this.anchorTime = this.nextTime
      }
    }
  }

  private schedule(st: Step, t: number, sps: number) {
    const r = this.pattern!.recipe
    const kit = KITS[r.drums]
    const vocal = r.focus === 'vocal'
    if (st.kick) this.kick(t, st.kick)
    if (st.snare) kit.rim ? this.rim(t, st.snare) : this.snare(t, st.snare)
    if (st.hat) {
      if (st.roll) for (let k = 0; k < 3; k++) this.hat(t + (k * sps) / 3, st.hat * 0.7, false)
      else this.hat(t, st.hat, false)
    }
    if (st.open) this.hat(t, st.open, true)
    if (st.bass) {
      if (kit.bass === 'sub808') this.sub808(t, st.bass, sps)
      else this.bassNote(t, st.bass, sps, kit.bass === 'sustain')
    }
    if (st.chord) this.pad(t, st.chord, sps * STEPS_PER_BAR, vocal ? 0.035 : r.lead === 'bell' || r.lead === 'pluck' ? 0.04 : 0.055)
    if (st.lead) {
      const dur = st.lead.len * sps
      switch (r.lead) {
        case 'bell': this.bell(t, st.lead.midi, dur); break
        case 'pluck': this.pluck(t, st.lead.midi, dur); break
        case 'keys': this.keys(t, st.lead.midi, dur); break
        case 'flute': this.flute(t, st.lead.midi, dur); break
        default: this.voice(t, st.lead, dur, r.lead === 'rap', r.seed % 3 === 0)
      }
    }
  }

  private out() {
    return this.bus ?? this.master
  }

  private env(t: number, peak: number, attack: number, decay: number) {
    const g = this.ctx!.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
    return g
  }

  private noiseSrc(t: number, dur: number) {
    const s = this.ctx!.createBufferSource()
    s.buffer = this.noise
    s.start(t, Math.random() * 0.5)
    s.stop(t + dur)
    return s
  }

  private kick(t: number, v: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.frequency.setValueAtTime(160, t)
    o.frequency.exponentialRampToValueAtTime(42, t + 0.11)
    const g = this.env(t, 0.9 * v, 0.003, 0.32)
    o.connect(g).connect(this.out())
    o.start(t)
    o.stop(t + 0.4)
  }

  private snare(t: number, v: number) {
    const ctx = this.ctx!
    const n = this.noiseSrc(t, 0.25)
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 1300
    const g = this.env(t, 0.42 * v, 0.002, 0.17)
    n.connect(hp).connect(g).connect(this.out())
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.setValueAtTime(210, t)
    o.frequency.exponentialRampToValueAtTime(150, t + 0.08)
    const og = this.env(t, 0.32 * v, 0.002, 0.08)
    o.connect(og).connect(this.out())
    o.start(t)
    o.stop(t + 0.12)
  }

  private rim(t: number, v: number) {
    const ctx = this.ctx!
    const n = this.noiseSrc(t, 0.08)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1900
    bp.Q.value = 3
    const g = this.env(t, 0.5 * v, 0.001, 0.05)
    n.connect(bp).connect(g).connect(this.out())
    const o = ctx.createOscillator()
    o.type = 'square'
    o.frequency.value = 820
    const og = this.env(t, 0.06 * v, 0.001, 0.03)
    o.connect(og).connect(this.out())
    o.start(t)
    o.stop(t + 0.05)
  }

  private hat(t: number, v: number, open: boolean) {
    const ctx = this.ctx!
    const n = this.noiseSrc(t, open ? 0.3 : 0.06)
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 7600
    const g = this.env(t, (open ? 0.12 : 0.15) * v, 0.001, open ? 0.24 : 0.035)
    n.connect(hp).connect(g).connect(this.out())
  }

  private sub808(t: number, n: Note, sps: number) {
    const ctx = this.ctx!
    const dur = Math.max(sps * 2, n.len * sps)
    const o = ctx.createOscillator()
    o.type = 'sine'
    const f = mtof(n.midi)
    o.frequency.setValueAtTime(f, t)
    if (n.glideTo !== undefined) {
      o.frequency.setValueAtTime(f, t + dur * 0.45)
      o.frequency.exponentialRampToValueAtTime(mtof(n.glideTo), t + dur * 0.8)
    }
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.55, t + 0.006)
    g.gain.setValueAtTime(0.5, t + dur * 0.6)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.drive ?? this.out())
    o.start(t)
    o.stop(t + dur + 0.02)
  }

  private bassNote(t: number, n: Note, sps: number, sustain: boolean) {
    const ctx = this.ctx!
    const dur = n.len * sps * (sustain ? 1 : 0.9)
    const o = ctx.createOscillator()
    o.type = sustain ? 'sine' : 'triangle'
    o.frequency.value = mtof(n.midi)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 500
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.42, t + 0.01)
    g.gain.setValueAtTime(0.38, t + dur * 0.7)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(lp).connect(g).connect(this.out())
    o.start(t)
    o.stop(t + dur + 0.02)
  }

  private pad(t: number, notes: number[], dur: number, level: number) {
    const ctx = this.ctx!
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(700, t)
    lp.frequency.linearRampToValueAtTime(1500, t + dur * 0.5)
    lp.frequency.linearRampToValueAtTime(800, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(level, t + 0.25)
    g.gain.setValueAtTime(level, t + dur - 0.2)
    g.gain.linearRampToValueAtTime(0.0001, t + dur)
    lp.connect(g).connect(this.out())
    notes.forEach(m => {
      ;[-8, 8].forEach(det => {
        const o = ctx.createOscillator()
        o.type = 'sawtooth'
        o.frequency.value = mtof(m + 12)
        o.detune.value = det
        o.connect(lp)
        o.start(t)
        o.stop(t + dur + 0.05)
      })
    })
  }

  private bell(t: number, midi: number, dur: number) {
    const ctx = this.ctx!
    const f = mtof(midi)
    const car = ctx.createOscillator()
    car.frequency.value = f
    const mod = ctx.createOscillator()
    mod.frequency.value = f * 3.5
    const mg = ctx.createGain()
    mg.gain.setValueAtTime(f * 2.2, t)
    mg.gain.exponentialRampToValueAtTime(1, t + 0.6)
    mod.connect(mg).connect(car.frequency)
    const g = this.env(t, 0.16, 0.003, Math.max(0.9, dur * 2))
    car.connect(g).connect(this.out())
    car.start(t)
    mod.start(t)
    car.stop(t + Math.max(1, dur * 2) + 0.05)
    mod.stop(t + Math.max(1, dur * 2) + 0.05)
  }

  private pluck(t: number, midi: number, dur: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.type = 'square'
    o.frequency.value = mtof(midi)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.Q.value = 6
    lp.frequency.setValueAtTime(3600, t)
    lp.frequency.exponentialRampToValueAtTime(380, t + 0.22)
    const g = this.env(t, 0.13, 0.002, Math.max(0.25, dur))
    o.connect(lp).connect(g).connect(this.out())
    o.start(t)
    o.stop(t + Math.max(0.3, dur) + 0.05)
  }

  private keys(t: number, midi: number, dur: number) {
    const ctx = this.ctx!
    const f = mtof(midi)
    const g = this.env(t, 0.14, 0.004, Math.max(0.6, dur * 1.4))
    ;[1, 2.01, 3.98].forEach((h, i) => {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f * h
      const hg = ctx.createGain()
      hg.gain.value = [1, 0.35, 0.08][i]
      o.connect(hg).connect(g)
      o.start(t)
      o.stop(t + dur * 1.5 + 0.6)
    })
    const trem = ctx.createGain()
    g.connect(trem).connect(this.out())
  }

  private flute(t: number, midi: number, dur: number) {
    const ctx = this.ctx!
    const f = mtof(midi)
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.value = f
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 5
    const lg = ctx.createGain()
    lg.gain.value = f * 0.008
    lfo.connect(lg).connect(o.frequency)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.14, t + 0.06)
    g.gain.setValueAtTime(0.12, t + dur * 0.8)
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.08)
    o.connect(g).connect(this.out())
    const n = this.noiseSrc(t, dur + 0.1)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = f * 2
    bp.Q.value = 2
    const ng = this.env(t, 0.02, 0.03, dur)
    n.connect(bp).connect(ng).connect(this.out())
    ;[o, lfo].forEach(x => { x.start(t); x.stop(t + dur + 0.12) })
  }

  private voice(t: number, n: Note, dur: number, rap: boolean, tuned: boolean) {
    const ctx = this.ctx!
    const f = mtof(n.midi)
    const vowel = VOWELS[n.vowel ?? 'a']
    const env = ctx.createGain()
    const peak = rap ? 0.5 : 0.42
    const rel = rap ? 0.04 : 0.09
    env.gain.setValueAtTime(0.0001, t)
    env.gain.linearRampToValueAtTime(peak, t + (rap ? 0.012 : 0.05))
    env.gain.setValueAtTime(peak * 0.85, t + Math.max(0.02, dur - rel))
    env.gain.linearRampToValueAtTime(0.0001, t + dur + rel)
    const sum = ctx.createGain()
    vowel.forEach(([freq, amp]) => {
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = freq
      bp.Q.value = rap ? 5 : 9
      const g = ctx.createGain()
      g.gain.value = amp * 2.4
      sum.connect(bp).connect(g).connect(env)
    })
    env.connect(this.out())

    const lfo = ctx.createOscillator()
    lfo.frequency.value = 5.4
    const lg = ctx.createGain()
    lg.gain.setValueAtTime(0, t)
    lg.gain.linearRampToValueAtTime(rap ? f * 0.004 : f * 0.014, t + Math.min(0.35, dur))
    lfo.connect(lg)

    const startF = this.lastLead && Math.abs(this.lastLead.end - t) < 0.08 ? mtof(this.lastLead.midi) : f * (rap ? 1.02 : 0.97)
    const glide = tuned ? 0.035 : rap ? 0.02 : 0.07
    ;[0, 9].forEach(det => {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.detune.value = det
      o.frequency.setValueAtTime(startF, t)
      o.frequency.exponentialRampToValueAtTime(f, t + glide)
      if (n.glideTo !== undefined && !rap) {
        o.frequency.setValueAtTime(f, t + dur * 0.75)
        o.frequency.exponentialRampToValueAtTime(mtof(n.glideTo), t + dur)
      }
      lg.connect(o.frequency)
      o.connect(sum)
      o.start(t)
      o.stop(t + dur + rel + 0.05)
    })
    lfo.start(t)
    lfo.stop(t + dur + rel + 0.05)

    const breath = this.noiseSrc(t, dur + rel)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 3200
    bp.Q.value = 1.5
    const bg = ctx.createGain()
    bg.gain.value = rap ? 0.05 : 0.025
    breath.connect(bp).connect(bg).connect(env)

    this.lastLead = { midi: n.midi, end: t + dur }
  }
}

export const engine = new Engine()

export function formatTime(sec: number) {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
