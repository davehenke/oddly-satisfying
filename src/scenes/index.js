import { iris } from './iris.js'
import { stack } from './stack.js'
import { wave } from './wave.js'
import { tumbler } from './tumbler.js'
import { tide } from './tide.js'
import { ferro } from './ferro.js'
import { cathedral } from './cathedral.js'
import { arcology } from './arcology.js'
import { pyre } from './pyre.js'

export const scenes = { iris, stack, wave, tumbler, tide, ferro, cathedral, arcology, pyre }

export function compose({ shots, seed }, shotNumber) {
  if (shotNumber !== undefined && (!Number.isInteger(shotNumber) || shotNumber < 1 || shotNumber > shots.length)) {
    throw new Error('Choose a shot from 1 to ' + shots.length)
  }
  const first = shotNumber === undefined ? 0 : shotNumber-1
  const selected = shotNumber === undefined ? shots : shots.slice(first, first+1)
  let offset = 0
  return selected.map((shot, index) => {
    const shotSeed = seed + (first+index)*137
    const scene = scenes[shot.scene](shot, shotSeed)
    const clip = { ...scene, shot, seed: shotSeed, offset }
    offset += shot.seconds
    return clip
  })
}
