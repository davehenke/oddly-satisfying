import { Vector2 } from 'three'
import { clamp, ease, turn } from '../art.js'

const hz = 120
export const wall = 399
export const floor = 567
const columns = 96
const spacing = 2*wall/(columns-1)
const column = x => clamp(Math.round((x+wall)/spacing), 0, columns-1)

// Area fraction of a disk below the local water line.
function submerged(depth) {
  const d = clamp(depth, -1, 1)
  return (Math.acos(-d) + d*Math.sqrt(1-d*d))/Math.PI
}

// Damped shallow-water surface with reflective boundaries. The mean level
// follows the displaced area. Disk impacts excite traveling waves.
export function water({ seconds, count, energy, twist, mode }, seed) {
  const gravity = 2200
  const waveSpeed = 277 + mode*59
  const height = new Float64Array(columns)
  const speed = new Float64Array(columns)
  const events = []
  const frames = []
  const balls = []
  const splashes = []
  const radius = Math.min(88, 325/Math.sqrt(count)*0.65)
  const level = 110-150*energy
  let displaced = 0
  function disturb(x, velocity) {
    const center = column(x)
    for (let i = 0; i < columns; i++) {
      const d = (i-center)*spacing/radius
      speed[i] += velocity*(1-2*d*d)*Math.exp(-d*d)
    }
  }
  for (let step = 0; step <= seconds*hz; step++) {
    const t = step/hz
    const slosh = twist*Math.sin(t*waveSpeed*0.004+seed)*ease((seconds-t)/2.5)
    for (let i = 0; i < columns; i++) {
      const curvature = height[Math.max(0, i-1)]+height[Math.min(columns-1, i+1)]-2*height[i]
      speed[i] += (curvature*(waveSpeed/spacing)**2 - 1.45*speed[i]
        + 660*slosh*(i/(columns-1)-0.5))/hz
    }
    let mean = 0
    for (let i = 0; i < columns; i++) {
      height[i] += speed[i]/hz
      mean += height[i]/columns
    }
    for (let i = 0; i < columns; i++) height[i] -= mean

    const n = balls.length
    if (n < count && t >= n*(seconds-2.2)/count) {
      const x = Math.sin(n*2.37+seed)*265
      balls.push({
        p: new Vector2(x, n === 0 ? -540 : -1000),
        v: new Vector2(-x*0.58+twist*197, 278),
        density: 0.36 + 0.45*(n%3)/2, lastHit: -1, wet: false
      })
    }
    let area = 0
    for (const [i, b] of balls.entries()) {
      const { p, v } = b
      const k = column(p.x)
      const depth = (p.y-level+displaced-height[k])/radius
      const wet = submerged(depth)
      area += wet*Math.PI*radius**2
      if (depth >= -1 && !b.wet && v.y > 140) {
        const power = Math.min(1, v.y/1600)
        disturb(p.x, v.y*(0.49+energy*0.4))
        splashes.push({ at: t, x: p.x, y: level-displaced+height[k], power })
        events.push({ at: t, gain: 0.87*power, pan: p.x/wall, note: i, splash: true })
        b.wet = true
      }
      if (depth < -1.15) b.wet = false
      const slope = (height[Math.min(columns-1, k+1)]-height[Math.max(k-1, 0)])/(2*spacing)
      v.x += wet*(slosh*710 + gravity*clamp(slope,-1,1) - 1.4*v.x)/hz
      v.y += (gravity*(1-wet/b.density) - (3.4-energy)*wet*(v.y-0.42*speed[k]))/hz
      p.addScaledVector(v, 1/hz)

      let impact = 0
      for (let j = 0; j < i; j++) {
        const other = balls[j]
        const normal = p.clone().sub(other.p)
        const overlap = 2*radius-normal.length()
        if (overlap <= 0) continue
        normal.normalize()
        p.addScaledVector(normal, overlap/2)
        other.p.addScaledVector(normal, -overlap/2)
        const closing = Math.max(0, other.v.dot(normal)-v.dot(normal))
        v.addScaledVector(normal, closing*0.84)
        other.v.addScaledVector(normal, -closing*0.84)
        impact = Math.max(impact, closing)
      }
      if (Math.abs(p.x) > wall-radius) {
        p.x = Math.sign(p.x)*(wall-radius)
        impact = Math.max(impact, Math.abs(v.x))
        v.x *= -0.69
      }
      if (p.y > floor-radius) {
        p.y = floor-radius
        impact = Math.max(impact, v.y)
        v.y *= -0.62
      }
      if (impact > 110 && t-b.lastHit > 0.11) {
        events.push({ at: t, note: i+3, pan: p.x/500, gain: Math.min(impact/810, 0.83) })
        b.lastHit = t
      }
    }
    displaced = area/(2*wall)
    frames.push({
      balls: balls.map(({ p }) => ({ x: p.x, y: p.y, r: radius })),
      line: height.map(h => h + level - displaced)
    })
  }
  return { events, splashes, frames }
}
