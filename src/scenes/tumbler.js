import { Path2D } from '@napi-rs/canvas'
import { Vector2 } from 'three'
import { glassRenderer } from '../glass.js'
import { clamp, ease, mix, oval, palette, pearl, shadow, stops, turn } from '../art.js'

const hz = 240
const outer = 417
const radial = (angle, radius) => new Vector2(Math.cos(angle), Math.sin(angle)).multiplyScalar(radius)

// Equal-mass disks inside a driven convex drum. Integrate independently of
// output fps and save the contacts as part of the same timeline as the poses.
export function simulate({ seconds, mode, count, twist, energy }, seed) {
  const boundary = outer*Math.cos(Math.PI/mode)
  const omega = twist*1.95
  const angle = t => (seed%12)*turn/12 + omega*t
  const radius = t => (0.26+0.46*ease(t/seconds))*boundary/Math.sqrt(count)
  const rebound = 0.47 + energy*0.51
  const events = []
  const balls = Array.from({ length: count }, (_, i) => ({
    position: radial(i*turn/count, boundary*0.61),
    velocity: radial(i*3.7 + seed, 240+energy*330),
    lastHit: -1
  }))
  function contact(i, t, speed) {
    const ball = balls[i]
    if (speed < 85 || t-ball.lastHit < 0.075) return
    ball.lastHit = t
    const gain = clamp(speed/1550, 0.08, 0.66)*(1-0.48*ease((energy-0.77)/0.23))
    events.push({ at: t, note: i, pan: ball.position.x/500, gain })
  }

  const frames = []
  for (let tick = 0; tick <= seconds*hz; tick++) {
    const time = tick/hz
    const r = radius(time)
    const normals = Array.from({ length: mode }, (_, i) => radial(angle(time)+(i+0.5)*turn/mode, 1))
    if (tick > 0) {
      for (const { position, velocity } of balls) {
        velocity.y -= 1510/hz
        position.addScaledVector(velocity, 1/hz)
      }
      // Revisit neighboring contacts after each separation, including corners.
      for (let pass = 0; pass < 4; pass++) {
        for (const [i, { position, velocity }] of balls.entries()) {
          for (let j = 0; j < i; j++) {
            const other = balls[j]
            const normal = position.clone().sub(other.position)
            const overlap = 2*r-normal.length()
            if (overlap <= 0) continue
            normal.normalize()
            position.addScaledVector(normal, overlap/2)
            other.position.addScaledVector(normal, -overlap/2)
            const closing = other.velocity.dot(normal) - velocity.dot(normal)
            if (closing <= 0) continue
            const impulse = (1+rebound)*closing/2
            velocity.addScaledVector(normal, impulse)
            other.velocity.addScaledVector(normal, -impulse)
            contact(i, time, closing)
          }
          for (const normal of normals) {
            const depth = position.dot(normal) + r - boundary
            if (depth <= 0) continue
            position.addScaledVector(normal, -depth)
            const closing = velocity.dot(normal) - omega*position.cross(normal)
            if (closing <= 0) continue
            velocity.addScaledVector(normal, -(1+rebound)*closing)
            contact(i, time, closing)
          }
        }
      }
    }
    if (tick % 2 === 0) frames.push(balls.map(ball => ({
      position: ball.position.clone(), pulse: Math.exp((ball.lastHit-time)*12)
    })))
  }
  return { angle, radius, events, frames }
}

export function tumbler(shot, seed) {
  const { angle, radius, frames, events } = simulate(shot, seed)
  const { mode, colors } = shot
  const glass = shot.glass && glassRenderer()
  const paint = Array.from({ length: shot.count }, (_, i) => palette(colors, i/(shot.count-1)))
  function draw({ begin, ctx, project }, t) {
    const tilt = 0.23 + 0.18*Math.sin(t*0.97)
    begin(tilt)
    const vertices = Array.from({ length: mode }, (_, i) => {
      const v = radial(angle(t)+i*turn/mode, outer)
      return project(v.x, v.y, 0)
    })
    const rim = new Path2D()
    rim.moveTo(...vertices[0])
    for (const p of vertices.slice(1)) rim.lineTo(...p)
    rim.closePath()
    shadow(ctx, 0, 100, 538, 523, 0.78)
    ctx.save()
    ctx.lineWidth = 64
    ctx.strokeStyle = '#100a29'
    for (let y = 0; y < 32; y += 4) {
      ctx.translate(0, 4)
      ctx.stroke(rim)
    }
    ctx.restore()
    ctx.lineWidth = 62
    ctx.strokeStyle = stops(ctx.createLinearGradient(-400, -230, 270, 380),
      '#fff0a1', colors[0], '#ffffff', colors.at(-1), '#ffde81')
    ctx.stroke(rim)
    const bed = mix(shot.background, '#09011c', 0.68)
    ctx.fillStyle = stops(ctx.createRadialGradient(0, 0, 10, 0, 0, 435),
      mix(bed, '#9786c7', 0.3), bed, '#07061b')
    ctx.fill(rim)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#ffe4ba'
    ctx.stroke(rim)
    for (const [x, y] of vertices) oval(ctx, x*1.036, y*1.036, 6, 6, '#fff6cd')
    const r = radius(t)
    const frame = Math.round(t*hz/2)
    ctx.save()
    ctx.clip(rim)
    for (let lag = 10; lag > 0 && frame >= lag; lag--) {
      for (const [i, { position }] of frames[frame-lag].entries()) {
        const [x, y] = project(position.x, position.y, 0)
        const size = r*(1-lag/11)
        oval(ctx, x, y, size, size, paint[i]+'25')
      }
    }
    ctx.restore()
    const orbs = []
    for (const [i, { position, pulse }] of frames[frame].entries()) {
      const [x, y] = project(position.x, position.y, 0)
      shadow(ctx, x+4, y+12, 1.65*r, 1.65*r, 0.72)
      const color = mix(paint[i], '#fffdea', pulse*0.72)
      if (glass) orbs.push({ x, y, r, color })
      else pearl(ctx, x, y, r, color)
    }
    if (glass) glass(ctx, orbs)
  }
  return { events, draw }
}
