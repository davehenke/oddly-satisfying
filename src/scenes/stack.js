import { Path2D } from '@napi-rs/canvas'
import { Shape, Vector2 } from 'three'
import { ease, mix, oval, palette, pearl, shadow, stops, turn } from '../art.js'

function polygon(sides, radius) {
  const shape = new Shape()
  const corner = i => new Vector2(Math.cos(turn*i/sides), Math.sin(turn*i/sides)).multiplyScalar(radius)
  const start = corner(0).lerp(corner(1), 0.14)
  shape.moveTo(start.x, start.y)
  for (let i = 1; i <= sides; i++) {
    const vertex = corner(i)
    const before = vertex.clone().lerp(corner(i-1), 0.14)
    const after = vertex.clone().lerp(corner(i+1), 0.14)
    shape.lineTo(before.x, before.y)
    shape.quadraticCurveTo(vertex.x, vertex.y, after.x, after.y)
  }
  return shape.getPoints(10)
}

function pin(ctx, project, low, high) {
  const [, bottom] = project(0, 0, low)
  const [, top] = project(0, 0, high)
  const metal = stops(ctx.createLinearGradient(-43, 0, 43, 0),
    '#965370', '#ffdd8a', '#fffcea', '#ffa347', '#833353', '#ffc777')
  ctx.fillStyle = metal
  ctx.fillRect(-43, top, 86, bottom-top)
  oval(ctx, 0, bottom, 43, 21, metal)
  pearl(ctx, 0, top, 43, '#ffbe58')
}

function slab(ctx, project, points, color, angle, z, thickness, pulse) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const top = points.map(({ x, y }) => project(x*cos-y*sin, x*sin+y*cos, z))
  const [, center] = project(0, 0, z)
  const [, edge] = project(0, -1, z)
  const [, bottom] = project(0, 0, z-thickness)
  const face = new Path2D()
  face.moveTo(...top[0])
  for (let i = 1; i < top.length; i++) {
    const [x, y] = top[i-1]
    const [u, v] = top[i]
    face.lineTo(u, v)
    if (x >= u) continue // back-facing wall
    const normal = Math.atan2((v-y)/(edge-center), u-x)
    const light = (1 + Math.cos(normal-0.73))/2
    const highlight = Math.exp(-50*(normal-0.55)**2)
    const tint = mix(mix(color, '#13062c', 0.84-0.60*light), '#fff3d5', 0.35*highlight)
    const paint = stops(ctx.createLinearGradient(x, y, x, y+bottom-center),
      mix(tint, '#fff5ff', 0.08), tint, mix(tint, '#130426', 0.27))
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.lineTo(u, v+bottom-center)
    ctx.lineTo(x, y+bottom-center)
    ctx.closePath()
    ctx.fillStyle = ctx.strokeStyle = paint
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.fill()
  }
  face.closePath()
  const gloss = ctx.createLinearGradient(-260, center-138, 212, center+120)
  ctx.fillStyle = stops(gloss, mix(color, '#fff6ec', 0.54), color, mix(color, '#240534', 0.2))
  ctx.fill(face)
  ctx.lineWidth = 6
  ctx.strokeStyle = '#ffffff45'
  ctx.stroke(face)
  ctx.lineWidth = 1.8
  ctx.strokeStyle = '#ffffffad'
  ctx.stroke(face)
  ctx.save()
  ctx.clip(face)
  if (pulse > 0) {
    ctx.globalAlpha = pulse
    ctx.fillStyle = '#fff6cb'
    ctx.fillRect(-500, center-400, 1000, 800)
    ctx.globalAlpha = 1
  }
  shadow(ctx, 18, center+14, 138, 74)
  oval(ctx, 0, center, 59, 59*(edge-center), '#fff4c094')
  oval(ctx, 0, center, 52, 52*(edge-center), '#320630')
  ctx.restore()
}

export function stack({ count, seconds, energy, twist, mode, colors }, seed) {
  const base = -493
  const release = 1570
  const height = 920 / count
  const bounce = 0.14 + 0.25*energy
  const slot = (seconds - 1.6) / count
  const events = []
  const layers = Array.from({ length: count }, (_, i) => {
    const z = base + (i+1)*height
    const fall = Math.min(slot*0.85, 1.14) * Math.sqrt((release-z)/2100)
    const hit = Math.min(slot*0.34, 0.42) + slot*i
    let at = hit
    const contacts = []
    for (let j = 0; j < 3; j++) {
      const flight = 2*fall*bounce**(j+1)
      const peak = (release-z)*bounce**(2*j+2)
      contacts.push({ at, flight, peak })
      events.push({ at, note: i, gain: 0.95*bounce**j, pan: 0.22*Math.sin(i*2) })
      at += flight
    }
    const fraction = i/(count-1)
    const radius = 406 - (twist < 0 ? 207*fraction : 142*energy*Math.sin(fraction*Math.PI))
    return { z, hit, fall, contacts, points: polygon(mode, radius), color: palette(colors, fraction) }
  })
  const lock = layers.at(-1).hit + slot*0.4
  events.push({ at: lock+0.68, note: 5, gain: 1, pan: 0, resolve: true })

  function draw({ ctx, begin, project }, t) {
    const progress = t/seconds
    const tilt = 1.06 - 0.21*Math.cos(progress*turn + 0.6)
    begin(tilt, seed%19 + twist*progress*4.4 + 0.32*progress)
    const [, floor] = project(0, 0, base)
    shadow(ctx, 0, floor+30, 491, 237, 0.81)
    pin(ctx, project, base, 493)
    layers.forEach(({ hit, z, fall, contacts, points, color }, i) => {
      const age = t-hit
      if (age < -fall) return
      let lift = age < 0 ? (release-z)*(1-(1+age/fall)**2) : 0
      for (const { at, flight, peak } of contacts) {
        const phase = (t-at)/flight
        if (phase >= 0 && phase <= 1) lift = 4*peak*phase*(1-phase)
      }
      const unwind = ease((t-lock)/0.68)
      const spin = twist*(i*1.92/mode*(1-unwind) + 2.8*(1-ease(1+age/fall)))
      const pulse = age < 0 ? 0 : 0.48*Math.exp(-age*10)
      slab(ctx, project, points, color, spin, z+lift, height-4, pulse)
      if (z+lift < 493) pin(ctx, project, z+lift, 493)
    })
  }
  return { events, draw }
}
