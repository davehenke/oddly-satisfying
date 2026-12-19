import { Color, PerspectiveCamera } from 'three'
import { turn } from '../art.js'
import { traceFrame } from '../optics.js'

export function cathedral({ seconds, energy, mode, count, colors, twist, background }, seed) {
  const camera = new PerspectiveCamera(65, 9/16, 0.01, 100)
  const events = [{ at: 0.675*seconds, note: 0, gain: 0.88, pan: 0, resolve: true }]
  // Two groups of two and one of three per pupil dilation.
  for (let i = 0; i*turn/21 < seconds; i++) {
    events.push({ at: i*turn/21, note: [0,7,2,3,0,4,5][i%7],
      gain: [0.79,0.12,0.46,0.11,0.64,0.19,0.22][i%7], pan: 0.43*Math.sin(i) })
  }
  function draw({ ctx }, t) {
    const u = t/seconds
    const z = 4.4 - 5.6*u
    const sway = 0.32*Math.min(1, Math.abs(z-0.62))
    camera.position.set(sway*Math.sin(turn*u), sway*0.65*Math.sin(2*turn*u), z)
    camera.lookAt(0,0,z-3.5)
    camera.rotateZ(twist*0.38*Math.sin(u*turn))
    const sunset = new Color(colors[0])
    const night = new Color(background)
    const change = 0.5-0.5*Math.cos(u*turn)
    traceFrame('cathedral', ctx, camera, [
      ...sunset.clone().lerp(night, change).toArray(), ...night.clone().lerp(sunset, 0.5*change).toArray(),
      ...new Color(colors.at(-1)).lerp(sunset, 0.76*(1-change)).toArray(),
      t, seed%31+twist*t*0.43, energy, mode*2, count
    ])
  }
  return { events, draw }
}
