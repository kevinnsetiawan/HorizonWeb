/** Suasana suara generatif: pad lembut + denting saat babak berganti. Tanpa berkas audio. */
export class StoryAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private voices: OscillatorNode[] = []

  get enabled() {
    return Boolean(this.ctx && this.ctx.state === 'running')
  }

  async enable() {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return false
    if (!this.ctx) {
      const ctx = new Ctor()
      const master = ctx.createGain()
      master.gain.value = 0
      master.connect(ctx.destination)
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 900
      filter.Q.value = 0.6
      filter.connect(master)
      const lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.frequency.value = 0.07
      lfoGain.gain.value = 380
      lfo.connect(lfoGain).connect(filter.frequency)
      lfo.start()
      // D mayor add9, disetel sedikit berbeda supaya "bernapas"
      ;[146.83, 220, 293.66, 329.63, 440.5].forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = i % 2 ? 'triangle' : 'sine'
        osc.frequency.value = freq
        osc.detune.value = (i - 2) * 4
        g.gain.value = 0.05 / (i + 1)
        osc.connect(g).connect(filter)
        osc.start()
        this.voices.push(osc, lfo)
      })
      this.ctx = ctx
      this.master = master
    }
    await this.ctx.resume()
    this.master!.gain.cancelScheduledValues(this.ctx.currentTime)
    this.master!.gain.linearRampToValueAtTime(0.55, this.ctx.currentTime + 2.5)
    return true
  }

  async disable() {
    if (!this.ctx || !this.master) return
    this.master.gain.cancelScheduledValues(this.ctx.currentTime)
    this.master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6)
    await new Promise((r) => setTimeout(r, 650))
    await this.ctx.suspend()
  }

  chime(index: number) {
    if (!this.enabled || !this.ctx || !this.master) return
    const scale = [587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.5]
    const now = this.ctx.currentTime
    ;[0, 0.11].forEach((delay, k) => {
      const osc = this.ctx!.createOscillator()
      const g = this.ctx!.createGain()
      osc.type = 'sine'
      osc.frequency.value = scale[(index + k * 2) % scale.length]
      g.gain.setValueAtTime(0, now + delay)
      g.gain.linearRampToValueAtTime(0.09, now + delay + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 2.4)
      osc.connect(g).connect(this.master!)
      osc.start(now + delay)
      osc.stop(now + delay + 2.5)
    })
  }

  shatter() {
    if (!this.enabled || !this.ctx || !this.master) return
    const ctx = this.ctx
    const length = Math.floor(ctx.sampleRate * 0.9)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3)
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const band = ctx.createBiquadFilter()
    band.type = 'highpass'
    band.frequency.value = 2600
    const g = ctx.createGain()
    g.gain.value = 0.14
    src.connect(band).connect(g).connect(this.master)
    src.start()
  }

  dispose() {
    this.voices.forEach((v) => {
      try {
        v.stop()
      } catch {
        /* sudah berhenti */
      }
    })
    void this.ctx?.close()
    this.ctx = null
  }
}
