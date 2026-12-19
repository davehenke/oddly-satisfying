import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { direct } from '../src/director.js'
import { duration, episode, schema } from '../src/plan.js'
import { storyboard } from '../src/render.js'
import { compose, scenes } from '../src/scenes/index.js'
import { water } from '../src/scenes/water.js'

const load = async name => episode.parse(JSON.parse(await readFile(join('episodes', name), 'utf8')))

test('example plans and the scene registry agree with the director schema', async () => {
  const used = new Set()
  for (const file of await readdir('episodes')) {
    if (!file.endsWith('.json')) continue
    const plan = await load(file)
    for (const shot of plan.shots) used.add(shot.scene)
  }
  const allowed = schema.properties.shots.items.properties.scene.enum
  assert.deepEqual(new Set(allowed), new Set(Object.keys(scenes)))
  for (const name of used) assert.ok(scenes[name])
})

test('single shot previews preserve the animation seed and reset the audio clock', async () => {
  const plan = await load('wildfire.json')
  const all = compose(plan)
  const preview = compose(plan, 2)
  assert.equal(preview.length, 1)
  assert.equal(preview[0].offset, 0)
  assert.equal(all[1].offset, all[0].shot.seconds)
  assert.deepEqual(preview[0].events, all[1].events)
  assert.deepEqual(storyboard(preview), storyboard([all[1]]))
  assert.throws(() => compose(plan, 0))
  assert.throws(() => compose(plan, plan.shots.length+1))
})

test('liquid impacts move the surface and generate synchronized splash events', () => {
  const { events, frames, splashes } = water({ seconds: 8, count: 10, twist: 0, energy: 1, mode: 8 }, 18)
  assert.ok(splashes.length > 0)
  assert.deepEqual(events.filter(e => e.splash).map(e => e.at), splashes.map(s => s.at))
  assert.ok(frames.every(frame => frame.line.every(Number.isFinite)))
  const line = frames[Math.round(splashes[0].at*120)+10].line
  assert.ok(Math.max(...line)-Math.min(...line) > 1)
})

test('director repairs invalid timing and submits the rough board for refinement', async t => {
  const plan = await load('interference-fit.json')
  const short = { ...plan, shots: plan.shots.slice(0, 5) }
  assert.ok(duration(short) < 120)
  const dir = await mkdtemp(join(tmpdir(), 'studio-'))
  const originalKey = process.env.ANTHROPIC_API_KEY
  t.after(async () => {
    if (originalKey === undefined) delete process.env.ANTHROPIC_API_KEY
    else process.env.ANTHROPIC_API_KEY = originalKey
    await rm(dir, { recursive: true, force: true })
  })
  process.env.ANTHROPIC_API_KEY = 'offline-test'
  const requests = []
  const replies = [short, plan, { ...plan, title: 'Final' }]
  t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    requests.push(JSON.parse(body).messages[0].content)
    return Response.json({ content: [{ type: 'text', text: JSON.stringify(replies.shift()) }] })
  })
  const final = await direct('Animate a wave', true, dir)
  assert.equal(final.title, 'Final')
  assert.match(requests[1][0].text, /120–300/)
  assert.equal(requests[2][0].type, 'image')
  assert.deepEqual(Buffer.from(requests[2][0].source.data, 'base64'), await readFile(join(dir, 'rough.jpg')))
  assert.match(requests[2][1].text, /Sound triggers/)
})
