import { createCanvas } from '@napi-rs/canvas'
import { Color, Group, MathUtils, OrthographicCamera, SRGBColorSpace, Vector3 } from 'three'

export const turn = Math.PI * 2
export const { clamp, lerp, smoothstep } = MathUtils
export const ease = t => smoothstep(t, 0, 1)

export function mix(from, to, t) {
  const c = new Color().lerpColors(
    new Color(from).convertLinearToSRGB(),
    new Color(to).convertLinearToSRGB(), clamp(t, 0, 1))
  return '#' + c.convertSRGBToLinear().getHexString(SRGBColorSpace)
}

export function palette(colors, t) {
  const f = clamp(t, 0, 1) * (colors.length - 1)
  const i = Math.min(colors.length - 2, Math.floor(f))
  return mix(colors[i], colors[i + 1], f - i)
}

export function stops(gradient, ...colors) {
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
  return gradient
}

export function oval(ctx, x, y, rx, ry, fill) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, turn)
  ctx.fillStyle = fill
  ctx.fill()
}

export function shadow(ctx, x, y, rx, ry, opacity = 0.6) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(rx, ry)
  ctx.globalAlpha *= opacity
  oval(ctx, 0, 0, 1, 1, stops(ctx.createRadialGradient(0, 0, 0, 0, 0, 1),
    '#080119', '#080119bc', '#08011938', '#08011900'))
  ctx.restore()
}

// Studio softbox, a tinted bounce from the floor and a fine backlight.
export function pearl(ctx, x, y, r, color = '#fff6d5') {
  const surface = ctx.createRadialGradient(x - 0.31*r, y - 0.43*r, 0, x, y, r)
  surface.addColorStop(0, mix(color, '#ffffff', 0.68))
  surface.addColorStop(0.34, color)
  surface.addColorStop(0.73, mix(color, '#240d55', 0.34))
  surface.addColorStop(0.9, mix(color, '#380844', 0.6))
  surface.addColorStop(1, mix(color, '#ffbc98', 0.42))
  oval(ctx, x, y, r, r, surface)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.58)
  oval(ctx, 0, -0.67*r, 0.34*r, 0.137*r, '#ffffffda')
  oval(ctx, 0.52*r, -0.55*r, 0.084*r, 0.069*r, '#ffffffbd')
  ctx.beginPath()
  ctx.arc(0, 0, 0.87*r, 0.29, 1.5)
  ctx.lineWidth = 0.055*r
  ctx.strokeStyle = '#ffd9c998'
  ctx.stroke()
  ctx.restore()
}

function backdrop(width, height, color, seed) {
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = stops(ctx.createRadialGradient(width*0.3, height*0.32, 0,
    width*0.46, height*0.48, height*0.67),
    mix(color, '#ffedfc', 0.21), color, mix(color, '#09001b', 0.64))
  ctx.fillRect(0, 0, width, height)
  const pixels = ctx.getImageData(0, 0, width, height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const grain = (seed / 2**32 - 0.5) * 8
    for (let c = 0; c < 3; c++) pixels.data[i+c] += grain
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas
}

// Painter's order is scene-specific. Project in 1000-unit design coordinates,
// then let Skia antialias the curved faces at the requested output resolution.
export function stage(width, config, seed) {
  const height = width * 16 / 9
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')
  const background = backdrop(width, height, config.background, seed)
  const camera = new OrthographicCamera(-500, 500, 8000/9, -8000/9, 1, 5000)
  camera.position.z = 2500
  camera.updateMatrixWorld()
  const rig = new Group()
  const model = new Group()
  rig.add(model)
  const point = new Vector3()
  function project(x, y, z) {
    point.set(x, y, z).applyMatrix4(model.matrixWorld).project(camera)
    return [point.x * 500, -point.y * 8000/9]
  }
  function begin(tilt, yaw = 0, zoom = 1) {
    rig.rotation.x = -tilt
    model.rotation.z = yaw
    rig.scale.setScalar(zoom)
    rig.updateMatrixWorld()
    ctx.resetTransform()
    ctx.drawImage(background, 0, 0)
    ctx.setTransform(width/1000, 0, 0, width/1000, width/2, height/2)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
  }
  return { canvas, ctx, begin, project }
}
