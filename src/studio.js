import { mkdir, mkdtemp, readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { duration, episode } from './plan.js'
import { render } from './render.js'

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    api: { type: 'boolean' },
    draft: { type: 'boolean' },
    board: { type: 'boolean' },
    shot: { type: 'string' },
    width: { type: 'string' },
    fps: { type: 'string' }
  }
})
const [command, input] = positionals
const fps = Number(values.fps ?? (values.draft ? 24 : 60))
const width = Number(values.width ?? 1080)
const shot = values.shot === undefined ? undefined : Number(values.shot)
if (!['render', 'direct'].includes(command) || !input?.trim() || positionals.length !== 2 ||
    (values.board && values.draft) || (shot !== undefined && (!Number.isInteger(shot) || shot < 1)) ||
    ![24, 30, 60].includes(fps) || ![720, 1080].includes(width) || (values.api && command !== 'direct')) {
  console.error('Usage: npm run studio -- (render <plan.json> | direct "<brief>" [--api]) [--board | --draft] [--shot N] [--width 720|1080] [--fps 24|30|60]')
  process.exitCode = 1
} else {
  await mkdir('out', { recursive: true })
  const dir = await mkdtemp('out/take-')
  console.log('Output:', dir)
  const plan = command === 'render'
    ? episode.parse(JSON.parse(await readFile(input, 'utf8')))
    : await (await import('./director.js')).direct(input, values.api, dir)
  console.log(plan.title, shot ? 'shot ' + shot : duration(plan) + 's')
  await render(plan, dir, { ...values, fps, width, shot })
  console.log('Done:', dir)
}
