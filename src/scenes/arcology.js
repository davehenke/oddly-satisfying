import { Color, PerspectiveCamera } from 'three'
import { turn } from '../art.js'
import { traceFrame } from '../optics.js'

export function arcology({ seconds, energy, mode, count, colors, twist, background }, seed) {
  const camera = new PerspectiveCamera(71, 9/16, 0.01, 100)
  const events = []
  for (let i = 0; i < 3; i++) {
    events.push({ at: seconds*(1.6+i*6.6)/19.8, note: i, gain: 0.78, pan: 0 })
  }
  function draw({ ctx }, t) {
    const u = t/seconds
    const z = 4-19.8*u
    camera.position.set(0.39*Math.sin(u*turn+seed),0.22*Math.cos(2*turn*u),z)
    camera.lookAt(0,0,z-7)
    camera.rotateZ(twist*turn*u*0.62)
    traceFrame('arcology', ctx, camera, [
      ...new Color(colors[0]).toArray(), ...new Color(background).toArray(),
      ...new Color(colors.at(-1)).toArray(), t, twist, energy, Math.min(5,mode), count
    ])
  }
  return { draw, events }
}
