import { ease, mix, oval, palette, pearl, shadow, stops, turn } from '../art.js'

function piston(ctx, x, y, bottom, radius, ratio, color, lift, pulse) {
  const paint = stops(ctx.createLinearGradient(x-radius, y, x+radius, y),
    mix(color, '#200740', 0.38), mix(color, '#ffffff', 0.24), color,
    mix(color, '#11052d', 0.54), mix(color, '#3d0c47', 0.31))
  const ry = radius*ratio
  oval(ctx, x, bottom, radius, ry, paint)
  ctx.fillStyle = paint
  ctx.fillRect(x-radius, y, 2*radius, bottom-y)
  oval(ctx, x, y+3, radius, ry, '#fff8d494')
  oval(ctx, x, y, radius, ry, mix(color, '#fffadb', 0.39 + pulse*0.61))
  oval(ctx, x, y, radius*0.8, ry*0.8, mix(color, '#260234', 0.1))
  shadow(ctx, x, y, radius*0.82, ry*0.82, 0.73/(1+lift*0.028))
}

export function wave({ seconds, count, mode, colors, energy, twist }, seed) {
  const spacing = 675/count
  const radius = spacing*0.46
  const beats = Math.round((seconds-1)*(0.82+energy*0.42))
  const period = (seconds - 1)/beats
  const events = []
  const cells = []
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < count; j++) {
      const u = i/(count-1)
      const v = j/(count-1)
      const x = (i-(count-1)/2)*spacing
      const y = (j-(count-1)/2)*spacing
      const radial = Math.hypot(u-0.5, v-0.5)*1.4
      const phase = [u, (u+v)/2, radial, Math.abs(u-v), (1+Math.cos(u*turn)*Math.cos(v*turn))/2,
        (Math.atan2(y, x)+Math.PI)/turn][mode-3]
      const color = palette(colors, phase)
      // Spread impact times, reverse the wave, then remove the phase offset.
      const times = Array.from({ length: beats+3 }, (_, k) => {
        const progress = (k-2)/beats
        const spread = (1-ease((progress-0.65)/0.25))*Math.cos(progress*turn)
        const at = 0.48 + period*(k-2 + 0.88*(phase-0.5)*spread)
        if (at >= 0) {
          events.push({ at, note: Math.round(phase*8),
            gain: (0.25+0.68*Math.abs(spread))/count, pan: (x-y)/720 })
        }
        return at
      })
      cells.push({ x, y, times, color })
    }
  }
  events.push({ at: seconds-0.52, note: 0, gain: 1, pan: 0, resolve: true })
  function draw({ ctx, project, begin }, t) {
    const tilt = 0.78 + 0.2*Math.sin(turn*t/seconds)
    const yaw = Math.PI/4 + twist*1.2*Math.sin(t*turn/seconds+seed)
    begin(tilt, yaw)
    const [, floor] = project(0, 0, -457)
    shadow(ctx, 0, floor+34, 518, 337, 0.78)
    const sorted = cells.map(cell => {
      const { x, y, times } = cell
      const next = times.findIndex(at => at > t)
      const previous = next < 0 ? times.at(-1) : times[next-1]
      const age = t - previous
      const pulse = Math.exp(-age*12)
      const lift = next < 0 ? 0 : (720+energy*830)*age*(times[next]-t)
      const z = -110 + 70*Math.sin(t*2.8 + x*0.006 + y*0.009)*ease(seconds-0.5-t)
      const [px, py] = project(x, y, z-42*pulse)
      const [, bottom] = project(x, y, -457)
      return { px, py, bottom, pulse, lift, color: cell.color }
    }).sort((a, b) => a.bottom-b.bottom)
    for (const { px, py, bottom, pulse, lift, color } of sorted) {
      piston(ctx, px, py, bottom, radius, Math.cos(tilt), color, lift, pulse)
    }
    for (const { px, py, lift, color } of sorted) {
      pearl(ctx, px, py-(lift+radius*0.69)*Math.sin(tilt), radius*0.69,
        mix(color, '#fffcdc', 0.76))
    }
  }
  return { events, draw }
}
