import { Path2D } from '@napi-rs/canvas'
import { ease, mix, oval, palette, pearl, shadow, stops, turn } from '../art.js'

function band(inner, outer, angle, gap) {
  const path = new Path2D()
  const start = angle + gap / 2
  const end = angle + turn - gap / 2
  path.arc(0, 0, outer, start, end)
  if (gap === 0) path.moveTo(inner*Math.cos(end), inner*Math.sin(end))
  path.arc(0, 0, inner, end, start, true)
  path.closePath()
  return path
}

function gate(ctx, radius, width, angle, gap, color, pulse, depth) {
  const inner = radius - width
  const face = band(inner, radius, angle, gap)
  const side = stops(ctx.createLinearGradient(-radius, 0, radius, 0),
    mix(color, '#230438', 0.72), color, mix(color, '#16042c', 0.64))
  ctx.fillStyle = side
  for (let i = depth; i > 0; i -= 2) {
    ctx.save()
    ctx.translate(0, i)
    ctx.fill(face)
    ctx.restore()
  }
  const gloss = ctx.createLinearGradient(-radius*0.64, -radius, radius*0.64, radius)
  gloss.addColorStop(0, mix(color, '#ffffff', 0.52))
  gloss.addColorStop(0.23, color)
  gloss.addColorStop(0.47, mix(color, '#3b003f', 0.17))
  gloss.addColorStop(0.74, color)
  gloss.addColorStop(1, mix(color, '#26072e', 0.32))
  ctx.fillStyle = gloss
  ctx.fill(face)
  ctx.strokeStyle = '#ffffff65'
  ctx.lineWidth = 1.65
  ctx.stroke(face)
  ctx.fillStyle = '#ffffff38'
  ctx.fill(band(radius - 5, radius - 2, angle, gap))
  ctx.fillStyle = '#33043145'
  ctx.fill(band(inner + 1, inner + 4, angle, gap))
  // Paired inlaid grooves catch the light as each ring turns.
  ctx.fillStyle = '#ffffff45'
  for (const shift of [0, 0.094, 0.188]) {
    ctx.fill(band(inner+width*0.27, radius-width*0.27, angle+shift, turn-4/radius))
  }
  if (pulse > 0) {
    ctx.fillStyle = 'rgba(255,250,210,' + 0.65*pulse + ')'
    ctx.fill(face)
  }
  if (gap > 0.02) {
    for (const sign of [-1, 1]) {
      ctx.fillStyle = '#fff3c4'
      ctx.fill(band(inner+2, radius-2, angle + sign*(gap/2+5/radius) + Math.PI,
        turn - 7/radius))
    }
  }
}

export function iris({ seconds, count, colors, energy, twist, mode }, seed) {
  const step = 350 / count
  const size = Math.min(26, step*0.33)
  const slot = (seconds - 1.2) / count
  const start = 0.34
  const finish = start + count*slot
  const orbit = t => seed % 31 + (0.8 + energy*1.45)*Math.sign(twist || 1)*t
    + 0.45*Math.sin(t*1.6)
  const events = []
  const rings = Array.from({ length: count }, (_, i) => {
    const time = start + i*slot
    const radius = 400 - step*i
    const bounces = Math.min(1 + (i % (mode-1)), Math.floor(slot / 0.43))
    for (let j = 0; j < bounces; j++) {
      const at = time + slot*j/bounces
      events.push({ at, note: i+j, gain: j ? 0.48 : 0.86, pan: Math.cos(orbit(at))*0.72 })
    }
    // Keep the previous aperture open until the marble clears its inner edge.
    const seal = Math.min(time + slot*2, finish) + 0.18
    events.push({ at: seal, note: i+5, gain: 0.34, pan: Math.cos(orbit(seal))*0.62 })
    return { time, radius, bounces, seal, color: palette(colors, i/(count-1)) }
  })
  events.push({ at: finish, note: 0, gain: 1, pan: 0, resolve: true })

  function ball(t) {
    if (t < start) return 400 + size + 55*(1 - (t/start)**2)
    if (t >= finish) return 0
    const i = Math.min(count-1, Math.floor((t-start)/slot))
    const { time, radius, bounces } = rings[i]
    const phase = (t-time)/slot*bounces
    const u = phase % 1
    const next = i+1 === count ? 0 : radius - step + size
    const drop = phase >= bounces-1 ? radius + size - next : 0
    // Elastic hops under constant inward acceleration in the rotating track.
    return radius + size + (0.55 + 0.65*energy)*step*u*(1-u) - drop*u*u
  }
  function draw({ ctx, project, begin }, t) {
    const tilt = 0.46 + 0.37*Math.sin(turn*t/seconds - 0.5)
    const dolly = ease((t/seconds-0.19)*2.3)*(1-ease((t/seconds-0.74)*5))
    const zoom = 1 + (0.42+0.44*energy)*dolly
    begin(tilt, 0, zoom)
    const [scale] = project(1, 0, 0)
    const [, vertical] = project(0, -1, 0)
    ctx.save()
    ctx.scale(scale, vertical)
    shadow(ctx, 12, 86, 575, 545, 0.82)
    oval(ctx, 0, 32, 421, 421, '#130923')
    oval(ctx, 0, 0, 421, 421, stops(ctx.createLinearGradient(-400,-160,380,80),
      '#533d69', '#f2b685', '#44334b', '#160a31', '#b3796c'))
    oval(ctx, 0, 0, 415, 415, '#251137')
    for (let i = 0; i < 120; i++) {
      const angle = turn*i/120
      const r = i % 5 ? 1.4 : 3.1
      oval(ctx, 409*Math.cos(angle), 409*Math.sin(angle), r, r, '#ffdd9fde')
    }
    oval(ctx, 0, 0, 402, 402, '#100921')
    oval(ctx, 0, 0, 43, 43, '#ffca76')
    oval(ctx, 0, 0, 37, 37, '#0e031d')
    rings.forEach(({ radius, time, color, bounces, seal }, i) => {
      const phase = (t-time)/slot
      const local = phase*bounces - bounces + 1
      const direction = i % 2 ? -1 : 1
      const offset = Math.max(0, 0.46 - local)
      const spin = (1.9 + Math.abs(twist)*1.6) * direction
      const angle = orbit(Math.min(t, seal)) + spin*offset
      const gap = (0.34 + 2.7*size/radius)*ease((seal-t)/0.22)
      const pulse = phase >= 0 && phase < 1 ? Math.exp(-9*(phase*bounces % 1)) : 0
      gate(ctx, radius, step*0.81, angle, gap, color, pulse, Math.ceil(13*Math.tan(tilt)))
    })
    for (let k = 15; k > 0; k--) {
      const at = Math.max(0, t-k*0.012)
      const radius = ball(at)
      oval(ctx, radius*Math.cos(orbit(at)), radius*Math.sin(orbit(at)),
        size*(16-k)/22, size*(16-k)/22, '#ffefad36')
    }
    const x = ball(t)*Math.cos(orbit(t))
    const y = ball(t)*Math.sin(orbit(t))
    shadow(ctx, x+4, y+9, 2*size, 1.6*size)
    if (t > finish) {
      const progress = ease((t-finish)/0.72)
      ctx.strokeStyle = 'rgba(255,255,232,' + (1-progress) + ')'
      ctx.lineWidth = 6*(1-progress)
      ctx.beginPath()
      ctx.arc(0, 0, 30+400*progress, 0, turn)
      ctx.stroke()
    }
    ctx.restore()
    pearl(ctx, x*scale, y*vertical, size*scale + (32-size)*ease((t-finish)/0.24))
  }
  return { events, draw }
}
