import { Color, PerspectiveCamera } from 'three'
import { ease, turn } from '../art.js'
import { traceFrame } from '../optics.js'

export function pyre({ seconds, energy, mode, count, colors, twist, background }, seed) {
  const camera = new PerspectiveCamera(50, 9/16, 0.01, 100)
  const events = [0.045, 0.22, 0.31, 0.51, 0.66, 0.72, 0.83].map((fraction, i) => ({
    at: seconds*(fraction + (mode-3)*0.005*Math.sin(i*seed)),
    pan: 0.6*Math.sin(seed+i*4), note: [0,3,0,1,3,4,0][i],
    gain: [0.9,0.5,0.42,0.82,0.45,0.65,1][i]
  }))
  function draw({ ctx }, t) {
    const progress = t/seconds
    const yaw = twist*(progress-0.5)*2.8
    const surge = events.reduce((sum, { at, gain }) =>
      sum + gain*Math.exp(-((t-at)**2)*12), 0)
    const range = 6.2 + Math.cos(turn*progress) - 0.38*surge
    camera.position.set(Math.sin(yaw)*range, 1.7*Math.sin(turn*progress), Math.cos(yaw)*range)
    camera.lookAt(0,0,0)
    camera.rotateZ(0.27*twist*Math.sin(turn*progress))
    traceFrame('pyre', ctx, camera, [
      ...new Color(colors[0]).toArray(), ...new Color(colors.at(-1)).toArray(),
      ...new Color(background).toArray(), t, seed%997, energy, twist, mode, count, surge,
      mode === 8 ? ease((progress-0.66)/0.33) : 0
    ])
  }
  return { draw, events }
}
