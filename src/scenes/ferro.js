import { Color, PerspectiveCamera } from 'three'
import { ease, turn } from '../art.js'
import { traceFrame } from '../optics.js'

export function ferro(shot, seed) {
  const { colors, background, seconds, twist, mode, energy, count } = shot
  const form = shot.form ?? 'crystal'
  const impact = form === 'crystal' ? 0.87 : 0.38
  const release = seconds-1.38
  const events = [
    { at: impact, pan: 0, note: 0, gain: 1, splash: true },
    { at: release, pan: 0, note: 5, gain: 1, splash: true }
  ]
  for (let i = 0; i < count*2; i++) {
    const phase = (i/(count*2))**0.73
    events.push({ at: 1.1+(release-1.1)*phase, gain: 0.24+0.18*phase,
      pan: Math.sin(i*4)*0.8, note: 2+i%7 })
  }
  function draw({ ctx, canvas }, t) {
    const progress = t/seconds
    const { width, height } = canvas
    const yaw = 0.14 + twist*progress*2.2
    const arc = Math.sin(progress*Math.PI)**2
    const views = {
      crystal: [mode, 0.25+0.71*arc, 4.41+0.28*Math.cos(progress*turn), 0.66+0.12*Math.cos(progress*turn)],
      lens: [2, 1.49-1.17*arc, 4.6-1.22*arc, 0.67],
      vortex: [0, 1.55-0.24*arc, 2.2+2.6*arc, 0.25],
      fold: [1, 0.31+0.64*progress, 2.7+0.94*arc, 0.3]
    }
    const [sides, elevation, radius, target] = views[form]
    const camera = new PerspectiveCamera(54, width/height, 0.01, 100)
    camera.position.set(Math.sin(yaw)*Math.cos(elevation)*radius,
      target+radius*Math.sin(elevation), Math.cos(yaw)*Math.cos(elevation)*radius)
    camera.lookAt(0,target,0)
    const tip = 0.82 - 1.23*ease(t/(impact+0.32)) + 0.94*ease((t-impact-0.36)/1.33)
      + 0.11*Math.sin(3.1*t) - 1.64*ease((t-release+0.5)/0.78)
    traceFrame('ferro', ctx, camera, [
      ...new Color(colors[0]).toArray(), ...new Color(colors.at(-1)).toArray(),
      ...new Color(background).toArray(), t, tip, seed%13 + t*twist,
      0.48+0.65*energy, 3+count*1.21, sides, impact, release
    ])
  }
  return { draw, events }
}
