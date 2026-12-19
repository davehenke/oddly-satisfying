import { Path2D } from '@napi-rs/canvas'
import { ease, mix, oval, palette, shadow, stops, turn } from '../art.js'
import { glassRenderer } from '../glass.js'
import { wall, floor, water } from './water.js'

function studio(ctx, sky, t) {
  const sunset = stops(ctx.createLinearGradient(0, -780, 0, 330),
    sky, mix(sky, '#ff4092', 0.66), '#ff8046', '#ffe291')
  ctx.fillStyle = sunset
  ctx.fillRect(-650, -1000, 1300, 1350)
  const sun = stops(ctx.createLinearGradient(0, -700, 0, -100), '#fffbad', '#fff367', '#ff492c')
  oval(ctx, 125*Math.cos(t*0.4), -364, 308, 308, sun)
  ctx.fillStyle = stops(ctx.createLinearGradient(0, 330, 0, 925), '#6619be', '#240348', '#0d062a')
  ctx.fillRect(-650, 330, 1300, 700)
  ctx.strokeStyle = '#ff83d579'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let i = -16; i <= 16; i++) {
    ctx.moveTo(i*38, 330)
    ctx.lineTo(i*278, 990)
  }
  for (let i = 0; i < 14; i++) {
    const y = 330 + 3.9*i*i
    ctx.moveTo(-650, y)
    ctx.lineTo(650, y)
  }
  ctx.stroke()
  shadow(ctx, 0, 615, 572, 155, 0.9)
}

function vessel(ctx, line, fluid, t) {
  const tank = new Path2D()
  tank.roundRect(-418, -627, 836, 1230, 55)
  ctx.fillStyle = stops(ctx.createLinearGradient(-415, 0, 415, 0),
    '#ffffff80', '#612fec33', '#ffd3f124', '#a0108a36', '#ffffffa8')
  ctx.fill(tank)
  const surface = new Path2D()
  surface.moveTo(-wall, line[0])
  line.forEach((y, i) => surface.lineTo(wall*(2*i/(line.length-1)-1), y))
  const liquid = new Path2D(surface)
  liquid.lineTo(wall, floor-54)
  liquid.quadraticCurveTo(wall, floor, wall-54, floor)
  liquid.lineTo(54-wall, floor)
  liquid.quadraticCurveTo(-wall, floor, -wall, floor-54)
  liquid.closePath()
  ctx.save()
  ctx.clip(liquid)
  ctx.fillStyle = stops(ctx.createLinearGradient(0, -145, 0, 570),
    '#dcffff', fluid, mix(fluid,'#1914ba',0.62), '#27006e')
  ctx.fillRect(-420,-650,840,1300)
  for (let i = 0; i < 64; i++) {
    const y = floor - ((i*271+t*(31+i%9*15))%940)
    const x = 363*Math.sin(i*153) + 15*Math.cos(3*t+i)
    const r = 1.3 + i%6
    oval(ctx, x, y, r, r, '#ceffff52')
    oval(ctx, x-0.23*r, y-0.35*r, r*0.37, r*0.31, '#ffffffb0')
  }
  ctx.restore()
  ctx.strokeStyle = '#ffffffcc'
  ctx.lineWidth = 10
  ctx.stroke(surface)
  ctx.strokeStyle = '#ffffff88'
  ctx.lineWidth = 4
  ctx.stroke(tank)
  return { liquid, surface }
}

function finish(ctx, liquid, surface) {
  ctx.fillStyle = stops(ctx.createLinearGradient(0, -30, 0, 540), '#49ffff25', '#008aff47', '#05009acc')
  ctx.fill(liquid)
  ctx.strokeStyle = '#daffffaf'
  ctx.lineWidth = 3
  ctx.stroke(surface)
  for (const sign of [-1,1]) {
    ctx.save()
    ctx.scale(sign,1)
    ctx.fillStyle = stops(ctx.createLinearGradient(339,0,415,0),
      '#ffffff00', '#ffffff3d', '#ffffff09', '#ffffff99', '#09bdff2d')
    ctx.fillRect(339, -579, 76, 1130)
    ctx.strokeStyle = '#fffdebcc'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.moveTo(387,-534)
    ctx.lineTo(387, -124)
    ctx.moveTo(387, -89)
    ctx.lineTo(387, -62)
    ctx.stroke()
    ctx.restore()
  }
  ctx.beginPath()
  ctx.roundRect(-417,-628,834,1230,55)
  ctx.lineWidth = 9
  ctx.strokeStyle = stops(ctx.createLinearGradient(-410,0,408,0),
    '#ffffff', '#ffb6ff88', '#fffdee', '#9cfaff99', '#ffffff')
  ctx.stroke()
}

function fracture(ctx, age, seed) {
  for (let i = 0; i < 15; i++) {
    const angle = turn*i/15 + seed
    const length = 416*ease(age*2.9-i%4*0.18)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (let k = 1; k <= 10; k++) {
      const a = angle + 0.075*Math.cos(k*15+i)
      const x = k*length*Math.cos(a)/10
      const y = k*length*Math.sin(a)/10
      ctx.lineTo(x,y)
      if (k%3 === 0) {
        ctx.lineTo(x+0.19*length*Math.cos(a-0.6), y+0.19*length*Math.sin(a-0.6))
        ctx.moveTo(x,y)
      }
    }
    ctx.strokeStyle = '#30114b76'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1.8
    ctx.stroke()
  }
}

function scatter(ctx, age, fluid, seed) {
  for (let i = 0; i < 440; i++) {
    const angle = 2.4*i + seed
    const velocity = 142 + (i*151)%670
    const x = Math.sin(i*47)*398 + velocity*age*Math.cos(angle)
    const y = (i*147)%610-72 + age*(velocity*Math.sin(angle)-470) + 1200*age*age
    const r = 4+i%27
    if (i%4) {
      oval(ctx, x, y, r, r*1.12, fluid+'bc')
      oval(ctx, x-0.25*r, y-0.49*r, r*0.39, r*0.21, '#ffffffae')
    } else {
      ctx.save()
      ctx.translate(x, y-450)
      ctx.rotate(angle+age*8)
      ctx.beginPath()
      ctx.moveTo(-r, r)
      ctx.lineTo(r, -3*r)
      ctx.lineTo(r*1.7, r)
      ctx.closePath()
      ctx.fillStyle = '#c7faff81'
      ctx.fill()
      ctx.strokeStyle = '#ffffffcc'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()
    }
  }
}

export function tide(shot, seed) {
  const { colors, seconds, burst } = shot
  const { events, splashes, frames } = water(shot, seed)
  const glass = glassRenderer()
  const end = burst ? seconds-1.43 : seconds
  const sounds = events.filter(e => e.at < end)
  if (burst) {
    sounds.push({ at: end-0.65, gain: 1, note: 11, pan: 0 })
    sounds.push({ at: end, gain: 1, note: 0, pan: 0, shatter: true })
  }
  function draw({ ctx, begin }, t) {
    begin(0)
    const age = t-end
    const frame = frames[Math.round(Math.min(t,end)*120)]
    const zoom = 1 + 0.56*ease(1-t/1.4) + (burst ? 0.53*ease(age+1.2)*(1-ease(age*4)) : 0)
    ctx.save()
    ctx.scale(zoom,zoom)
    studio(ctx, shot.background, t)
    let tank
    if (age < 0) tank = vessel(ctx, frame.line, colors[0], t)
    else scatter(ctx, age, colors[0], seed)
    const orbs = frame.balls.map((b,i) => {
      const dt = Math.max(0, age)
      return {
        x: b.x*(1+dt*1.34),
        y: b.y + dt*(1200*dt-530+280*Math.sin(i*14)),
        r: b.r*(1+dt*(i%3)),
        color: palette(colors,i/(shot.count-1))
      }
    })
    glass(ctx, orbs)
    if (tank) {
      finish(ctx, tank.liquid, tank.surface)
      for (const splash of splashes) {
        const dt = t-splash.at
        if (dt < 0 || dt > 0.7) continue
        for (let i = 0; i < 29; i++) {
          const x = splash.x + dt*461*Math.sin(i*8.9)
          const y = splash.y + dt*(1340*dt - (393+417*Math.cos(5*i))*splash.power)
          if (y > splash.y || Math.abs(x)>wall) continue
          const r = (3+i%8)*(1-dt)
          oval(ctx, x, y, r, 1.48*r, colors[0])
          oval(ctx, x-0.25*r, y-0.49*r, r*0.4, r*0.34, '#ffffffdf')
        }
      }
      if (burst && age > -0.65) fracture(ctx, age+0.65, seed)
    }
    ctx.restore()
  }
  return { events: sounds, draw }
}
