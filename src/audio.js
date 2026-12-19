import 'node-web-audio-api/polyfill.js'
import * as Tone from 'tone'
import { duration } from './plan.js'

export const rate = 48000
const scale = [0, 2, 4, 7, 9]
const materials = {
  iris: { harmonicity: 2.98, index: 2.4, decay: 0.61, body: -13 },
  stack: { harmonicity: 1.51, index: 3.8, decay: 0.25, body: -5 },
  wave: { harmonicity: 2, index: 1.7, decay: 0.36, body: -16 },
  tumbler: { harmonicity: 2.56, index: 3.3, decay: 0.22, body: -8 },
  tide: { harmonicity: 3.96, index: 1.3, decay: 0.54, body: -21 },
  ferro: { harmonicity: 5.13, index: 2.65, decay: 1.3, body: -14 },
  cathedral: { harmonicity: 1.992, index: 4.1, decay: 0.46, body: -6 },
  arcology: { harmonicity: 1.004, index: 3.7, decay: 2.1, body: -4 },
  pyre: { harmonicity: 0.501, index: 6, decay: 0.47, body: -6 },
  chord: { harmonicity: 3.01, index: 0.6, decay: 1.25, body: -12 }
}

// Print a tuned mallet and a short membrane transient together. Reuse each
// sample across the keyboard so a 100-ball impact needs no realtime voices.
async function strike({ harmonicity, index, decay, body }) {
  const buffer = await Tone.Offline(() => {
    const mallet = new Tone.FMSynth({
      harmonicity,
      modulationIndex: index,
      envelope: { attack: 0.003, decay, sustain: 0, release: 0.1 },
      modulationEnvelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.05 },
      modulation: { type: 'sine' }
    }).toDestination()
    const knock = new Tone.MembraneSynth({
      octaves: 2.2, pitchDecay: 0.018, volume: body,
      envelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.04 }
    }).toDestination()
    mallet.triggerAttackRelease(220, decay, 0)
    knock.triggerAttackRelease(110, 0.16, 0)
  }, decay + 0.18, 1, rate)
  return buffer.getChannelData(0).slice()
}

function play(mix, sample, time, midi, gain, pan) {
  const left = gain*Math.sqrt((1-pan)/2)
  const right = gain*Math.sqrt((1+pan)/2)
  const speed = 2**((midi-57)/12)
  let out = 2*Math.round(time*rate)
  for (let p = 0; p < sample.length-1 && out < mix.length; p += speed) {
    const i = Math.floor(p)
    const value = sample[i] + (sample[i+1]-sample[i])*(p-i)
    mix[out++] += value*left
    mix[out++] += value*right
  }
}

// A decaying spray of pitched bubbles or glass splinters over a low impact.
function spray(mix, time, shatter, gain) {
  let seed = Math.round(time*rate)
  function random() {
    seed = (Math.imul(1664525, seed)+1013904223) >>> 0
    return seed/2**32
  }
  const voices = shatter ? 58 : 16
  for (let n = 0; n < voices; n++) {
    const delay = random()**2*(shatter ? 0.96 : 0.29)
    const start = Math.round((time+delay)*rate)
    const frequency = shatter ? 1100+random()*4600 : 170+random()*650
    const pan = random()
    const decay = shatter ? 0.082 : 0.031
    for (let i = 0; i < rate*decay*6 && i+start < mix.length/2; i++) {
      const t = i/rate
      const phase = 2*Math.PI*frequency*t*(shatter ? 1 : 1+4.2*t)
      const value = gain*0.095*Math.exp(-t/decay)*(Math.sin(phase)+0.58*(random()-0.5))
      mix[2*(start+i)] += value*pan
      mix[2*(start+i)+1] += value*(1-pan)
    }
  }
}

function magneticField(mix, { offset, shot, events }) {
  const fundamental = 110*2**((shot.root-57)/12)
  const [impact, release] = events
  for (let i = 0; i < shot.seconds*rate; i++) {
    const t = i/rate
    const phase = t*2*Math.PI*fundamental
    const orbit = Math.cos((t-impact.at)*1.64)
    const envelope = Math.min(1,t*3,(shot.seconds-t)*2)
    const surge = Math.exp(-10*(t-release.at)**2)+Math.exp(-12*(t-impact.at)**2)
    const growl = Math.sin(phase + (2.1-1.8*orbit)*Math.sin(phase*0.501))
    const bass = 0.1*growl + 0.23*surge*Math.sin(phase*0.5)
    const glint = 0.024*(1-orbit)*Math.sin(phase*6.012+3*Math.sin(phase*0.25))
    const start = 2*(i + offset*rate)
    mix[start] += envelope*(bass + glint)
    mix[start+1] += envelope*(bass + glint*Math.cos(t*1.74))
  }
}

function drone(mix, shot, offset) {
  const base = 55*2**((shot.root-45)/12)
  for (let i = 0; i < shot.seconds*rate; i++) {
    const t = i/rate
    const pulse = 0.5-0.5*Math.cos(3*t)
    const amplitude = Math.min(1,t*3,(shot.seconds-t)*1.3)
    const bloom = Math.exp(-4*(t-0.675*shot.seconds)**2)
    const phase = 2*Math.PI*t*base
    const bass = 0.145*Math.sin(phase+0.81*Math.sin(phase*0.5)) + 0.17*bloom*Math.sin(phase*0.5)
    for (let ch = 0; ch < 2; ch++) {
      const angle = phase*(1.5+ch*0.0023)+0.48*Math.sin(t*0.9)
      const wash = Math.sin(angle + (pulse+3*bloom)*Math.sin(2*angle))
      mix[2*(i+offset*rate)+ch] += amplitude*(bass+wash*(0.055+0.06*pulse))
    }
  }
}

// A picked string with a fractional delay line. A low-pass filter in the
// feedback path damps the high harmonics first as the string rings out.
function stringNote(frequency) {
  const delay = rate/frequency - 0.5
  const length = Math.floor(delay)
  const fraction = delay-length
  const sample = new Float32Array(rate)
  for (let i = 0; i < length; i++) {
    const phase = 2*Math.PI*i/length
    sample[i] = 0.58*Math.sin(phase) + 0.23*Math.sin(phase*2) + 0.19*Math.sin(phase*5)
  }
  let previous = 0
  for (let i = length; i < sample.length; i++) {
    const j = i-length
    const value = sample[j]*(1-fraction) + (sample[j-1] ?? 0)*fraction
    sample[i] = (value+previous)*0.495
    previous = value
  }
  for (let i = 0; i < sample.length; i++) {
    const amplitude = Math.min(1, i/210)*Math.exp(-6*i/rate)
    sample[i] = amplitude*Math.tanh(1.55*sample[i])
  }
  return sample
}

// Filtered wind and intermittent sparks. The same pulses drive the camera
// and flame density, with a short swell just before each drum hit.
function combustion(mix, { events, offset, shot, seed }) {
  const base = 55*2**((shot.root-45)/12)
  const frames = rate*shot.seconds
  const notes = [0, 7, 12, 0, 3, 7, 15, 12]
  const string = stringNote(4*base)
  let tick = 0
  for (let i = 0; tick < shot.seconds*8-3; i++) {
    const degree = notes[(i+shot.mode)%notes.length]
    const accent = i%3 === 0
    play(mix, string, offset+tick/8, 57+degree, accent ? 0.24 : 0.125, 0.58*Math.sin(i*2))
    tick += [3,3,2,3,3,2,5,3][i%8]
  }
  const pressure = new Float32Array(frames)
  for (const { at, gain } of events) {
    const start = Math.max(0, Math.floor((at-0.8)*rate))
    const end = Math.min(frames, Math.ceil((at+0.8)*rate))
    for (let i = start; i < end; i++) pressure[i] += gain*Math.exp(-12*(i/rate-at)**2)
  }
  for (let ch = 0; ch < 2; ch++) {
    let wind = 0, spark = 0
    for (let i = 0; i < frames; i++) {
      const t = i/rate
      const pulse = pressure[i]
      seed = (Math.imul(1664525,seed)+1013904223) >>> 0
      const noise = seed/2**31-1
      if (noise > 0.9996) spark = 0.14
      spark *= 0.97
      wind += (0.017+0.04*pulse)*(noise-wind)
      const phase = t*2*Math.PI*base
      const bass = Math.sin(phase + (0.3+1.9*pulse)*Math.sin(phase*0.5))
      const texture = wind*(0.11+shot.energy*0.06+0.23*pulse) + spark*noise
      const fade = Math.min(1,t*9,(shot.seconds-t)*5)
      mix[2*(i+offset*rate)+ch] += fade*(texture + bass*(0.069+0.06*pulse))
    }
  }
}

export async function soundtrack(plan, clips) {
  const mix = new Float32Array(2*duration(plan)*rate)
  const samples = {}
  for (const [key, material] of Object.entries(materials)) samples[key] = await strike(material)
  for (const clip of clips) {
    const { events, offset, shot } = clip
    if (shot.scene === 'pyre') combustion(mix, clip)
    if (shot.scene === 'ferro') magneticField(mix, { offset, shot, events })
    if (shot.scene === 'cathedral' || shot.scene === 'arcology') drone(mix, shot, offset)
    for (const { at, note, pan, gain, resolve, splash, shatter } of events) {
      if (splash || shatter) {
        spray(mix, offset+at, shatter, gain)
        play(mix, samples.stack, offset+at, shatter ? 32 : 42, gain, pan)
      }
      if (resolve) {
        for (const [i, interval] of [0, 7, 12, 16].entries()) {
          play(mix, samples.chord, offset+at+i*0.032, shot.root+interval, 0.59, i*0.4-0.6)
        }
      } else {
        const midi = shot.root + scale[note%5] + 12*Math.floor(note/5)
        play(mix, samples[shot.scene], offset+at, midi, gain, pan)
      }
    }
  }
  // A small stereo room with cross-channel reflections and a soft limiter.
  let peak = 0
  for (let i = 0; i < mix.length; i++) {
    if (i >= 6048) mix[i] += 0.16*mix[(i-6048)^1]
    if (i >= 13632) mix[i] += 0.12*mix[i-13632]
    const fade = Math.min(1, (mix.length-i)/(0.28*rate*2))
    mix[i] = Math.tanh(2.2*mix[i])*fade
    peak = Math.max(peak, Math.abs(mix[i]))
  }
  if (!Number.isFinite(peak) || peak < 0.01) throw new Error('Invalid or silent audio')
  for (let i = 0; i < mix.length; i++) mix[i] *= 0.85/peak
  return mix
}
