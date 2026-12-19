import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { mkdirSync, rmSync } from 'node:fs'
import { ImageData } from '@napi-rs/canvas'
import { Vector3 } from 'three'

const binaries = new Map()

function renderer(name) {
  if (!binaries.has(name)) {
    mkdirSync('out', { recursive: true })
    const source = fileURLToPath(new URL('./'+name+'.cpp', import.meta.url))
    const path = 'out/'+name+'-'+process.pid
    execFileSync('c++', ['-std=c++17','-O3','-ffast-math','-pthread',source,'-o',path])
    binaries.set(name, path)
    process.once('exit', () => rmSync(path, { force: true }))
  }
  return binaries.get(name)
}

export function traceFrame(name, ctx, camera, parameters) {
  const { width, height } = ctx.canvas
  const forward = camera.getWorldDirection(new Vector3())
  const span = 2*Math.tan(camera.fov*Math.PI/360)
  const right = new Vector3(span*camera.aspect,0,0).applyQuaternion(camera.quaternion)
  const up = new Vector3(0,span,0).applyQuaternion(camera.quaternion)
  const input = [width, height, ...camera.position, ...forward, ...right, ...up, ...parameters]
  const pixels = execFileSync(renderer(name), { input: input.join(' '), maxBuffer: width*height*4+1024 })
  ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), 0, 0)
}
