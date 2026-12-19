import { createCanvas } from '@napi-rs/canvas'
import { Color, Vector3 } from 'three'
import { clamp } from './art.js'

// Trace a parallel camera ray through both interfaces of a glass sphere.
// The backdrop sits two radii behind its center. Cache the unit lens across balls.
const diameter = 192
const rays = []
const index = 1.51
for (let y = 0; y < diameter; y++) {
  for (let x = 0; x < diameter; x++) {
    const u = (x+0.5)*2/diameter-1
    const v = (y+0.5)*2/diameter-1
    const r = Math.hypot(u, v)
    if (r >= 1) continue
    const w = Math.sqrt(1-r*r)
    const reflected = new Vector3(0, 0, -1).reflect(new Vector3(u, v, w))
    const incidence = Math.asin(r)
    const inner = Math.asin(r/index)
    const exit = 2*inner-incidence
    const bend = Math.min(1.32, 2*(incidence-inner))
    const lens = (Math.sin(exit)-Math.tan(bend)*(2-Math.cos(exit)))/r
    const fresnel = 0.045 + 0.955*(1-w)**5
    const softbox = Math.exp(-180*(v+0.57-u*0.48)**2-10*(u+0.36)**4)
    const strip = Math.exp(-530*(r-0.88)**2)*Math.max(0, v+u*0.42)
    const glint = Math.exp(-340*((u+0.42)**2+(v+0.49)**2))
    const rim = Math.exp(-1600*(r-0.969)**2)
    rays.push({
      u, v, w, rx: reflected.x, ry: reflected.y, lens, fresnel,
      shine: 206*softbox + 159*strip + 219*glint + 126*rim,
      pixel: 4*(y*diameter+x)
    })
  }
}

// Intersect the specular ray with the neighboring orbs in lens-local coordinates.
// A reflected bead is shaded once, without recursively tracing its own reflections.
function trace(data, field, orb, others, camera) {
  const neighbors = others.filter(o => o !== orb).map(o => {
    const x = (o.x-orb.x)/orb.r
    const y = (o.y-orb.y)/orb.r
    return { x, y, tint: o.tint, distance: x*x+y*y+1-(o.r/orb.r)**2 }
  })
  for (const { u, v, w, rx, ry, lens, fresnel, shine, pixel } of rays) {
    const x = clamp(Math.floor(camera.e + camera.a*(orb.x+orb.r*u*lens)), 0, 539)
    const y = clamp(Math.floor(camera.f + camera.d*(orb.y+orb.r*v*lens)), 0, 959)
    const sample = 4*(y*540+x)
    let reflection
    let nearest = Infinity
    let highlight = 0
    for (const other of neighbors) {
      const along = rx*other.x + ry*other.y - w
      if (along <= 0) continue
      const delta = along*along - other.distance + 2*(u*other.x+v*other.y)
      if (delta <= 0) continue
      const hit = along-Math.sqrt(delta)
      if (hit >= nearest) continue
      nearest = hit
      reflection = other.tint
      highlight = 130*Math.min(1, delta**3)
    }
    for (let c = 0; c < 3; c++) {
      const tint = orb.tint[c]
      const transmitted = field[sample+c]*(0.43+0.43*tint) + 82*tint
      const reflected = reflection ? reflection[c]*230+highlight : 42+145*tint
      const weight = reflection ? 0.72 : fresnel
      data[pixel+c] = transmitted*(1-weight) + reflected*weight + shine
    }
    data[pixel+3] = 255
  }
}

export function glassRenderer() {
  const field = createCanvas(540, 960).getContext('2d')
  const lens = createCanvas(diameter, diameter).getContext('2d')
  const image = lens.createImageData(diameter, diameter)
  return function glass(ctx, balls) {
    if (!balls.length) return
    field.drawImage(ctx.canvas, 0, 0, 540, 960)
    const pixels = field.getImageData(0, 0, 540, 960).data
    const camera = ctx.getTransform()
    const scale = 540/ctx.canvas.width
    for (const key of ['a','d','e','f']) camera[key] *= scale
    const orbs = balls.map(b => ({ ...b, tint: new Color(b.color).convertLinearToSRGB().toArray() }))
    for (const orb of orbs) {
      trace(image.data, pixels, orb, orbs, camera)
      lens.putImageData(image, 0, 0)
      ctx.drawImage(lens.canvas, orb.x-orb.r, orb.y-orb.r, 2*orb.r, 2*orb.r)
    }
  }
}
