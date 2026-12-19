import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { duration, episode, schema } from './plan.js'
import { storyboard } from './render.js'
import { compose } from './scenes/index.js'

const directions = `Direct an original, sound-led kinetic sculpture film for a vertical phone screen.
Return only one JSON object following the schema. Total seconds MUST be 120–300.
Default to ten 12-second shots. Honor a requested runtime. Start immediately in motion.
Construct a visual question, escalate the stakes in steps and make the last shot answer it.
Keep a deliberate palette, using vivid hex stops against a contrasting background. No text or speech.
The numeric seed controls camera pose, starting phase and initial conditions.
count = number of parts (grid side in wave), energy = rebound or launch strength,
twist = signed spin or camera movement, root = MIDI pitch (choose related keys).
- iris: marble dives through concentric rotating gates, mode controls number of retries.
- stack: bouncing polygonal blocks lock on a pin. mode = sides, negative twist tapers the stack.
- wave: piston grid juggling pearls into sync. mode 3–8 = rows, diagonal, radial, chevron, lattice, spiral.
- tumbler: growing balls collide inside a rotating polygon, mode = sides, twist drives walls. glass=true for reflections.
- tide: floating glass orbs in a wave tank. mode controls wave speed, twist controls sloshing. burst=true for a rupture.
- ferro: reflective magnetic liquid. form = crystal, lens, vortex or fold. mode controls crystal facets.
- cathedral: recursive chambers of eyes and ribs. Use only for explicit requests for eyes.
- arcology: fly through a recursive city in neon fog. mode 3–5 controls fractal depth.
- pyre: turbulent 3D flames. mode 3–8 = rising column, colliding jets, eruption, arch, cyclone, convergence.
  count = sheets of fire, energy = turbulence. First and last colors are flame pigments. Use a near-black background.
Favor asymmetric fire, rich shadows, fractured light and evolving chaotic motion for psychedelic briefs.
For a controlled experiment repeat one scene while changing a parameter. Otherwise alternate
different kinds of motion. Keep seeds, durations, roots, modes and counts as integers.
JSON schema: ` + JSON.stringify(schema)

async function anthropic(prompt, board) {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) throw new Error('Set ANTHROPIC_API_KEY for --api or run with a signed-in Claude Code CLI.')
  const content = []
  if (board) {
    content.push({ type: 'image', source: {
      type: 'base64', media_type: 'image/jpeg', data: board.toString('base64')
    } })
  }
  content.push({ type: 'text', text: prompt })
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal: AbortSignal.timeout(240000),
    headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
      max_tokens: 10000,
      messages: [{ role: 'user', content }]
    })
  })
  if (!response.ok) throw new Error('Anthropic Messages API returned HTTP ' + response.status)
  const result = await response.json()
  return result.content.filter(block => block.type === 'text').map(block => block.text).join('')
}

function claude(prompt, board, dir) {
  const args = ['-p', '--no-session-persistence', '--tools', board ? 'Read' : '']
  if (board) {
    args.push('--allowedTools', 'Read(./rough.jpg)')
    prompt += '\nRead ./rough.jpg to inspect the storyboard before responding.'
  }
  const env = { ...process.env }
  delete env.ANTHROPIC_API_KEY
  try {
    return execFileSync('claude', args, {
      input: prompt, encoding: 'utf8', timeout: 240000, cwd: dir, env, stdio: ['pipe', 'pipe', 'inherit']
    })
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('Install and sign in to Claude Code, or use --api.')
    throw new Error('Claude Code failed. Check claude auth status and your usage limits.')
  }
}

async function requestPlan(ask, prompt, board) {
  let repair = ''
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await ask(prompt + repair, board)
    try {
      return episode.parse(JSON.parse(response.trim().replace(/^\x60{3}(json)?|\x60{3}$/gi, '')))
    } catch (error) {
      repair = '\nCorrect your previous output:\n' + response.slice(0, 24000)
        + '\nValidation problem:\n' + error.message.slice(0, 1500)
    }
  }
  throw new Error('Director failed validation after three attempts.' + repair.slice(-400))
}

export async function direct(brief, api, dir) {
  const ask = api ? anthropic : (prompt, board) => claude(prompt, board, dir)
  const prompt = directions + '\nBrief: ' + brief
  const rough = await requestPlan(ask, prompt)
  await writeFile(join(dir, 'rough.json'), JSON.stringify(rough, null, 2))
  const clips = compose(rough)
  const board = storyboard(clips)
  await writeFile(join(dir, 'rough.jpg'), board)
  const counts = clips.map(clip => clip.events.length)
  const review = prompt + '\nReview this ' + duration(rough) + 's edit and the rendered board in reading order.'
    + '\nSound triggers per shot: ' + JSON.stringify(counts) + '\n' + JSON.stringify(rough)
    + '\nRefine contrast, pacing, color continuity, repetitive beats and payoff. Return the full final JSON.'
  return requestPlan(ask, review, board)
}
