import { createCanvas } from '@napi-rs/canvas'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { stage } from './art.js'
import { rate, soundtrack } from './audio.js'
import { duration } from './plan.js'
import { compose } from './scenes/index.js'

export function storyboard(clips) {
  const width = 216
  const height = 384
  const columns = Math.min(5, clips.length)
  const board = createCanvas(columns*width, height*Math.ceil(clips.length/columns))
  const ctx = board.getContext('2d')
  for (const [i, clip] of clips.entries()) {
    const view = stage(width, clip.shot, clip.seed)
    clip.draw(view, clip.shot.seconds*0.61)
    ctx.drawImage(view.canvas, i%columns*width, Math.floor(i/columns)*height)
  }
  return board.toBuffer('image/jpeg', 94)
}

async function* frames(clips, width, fps) {
  for (const { shot, seed, draw, offset } of clips) {
    console.log(offset + 's', shot.scene, shot.count)
    const view = stage(width, shot, seed)
    for (let frame = 0; frame < shot.seconds*fps; frame++) {
      draw(view, frame/fps)
      // canvas.data() is backed by mutable pixels. Take a snapshot for the pipe.
      yield Buffer.from(view.canvas.data())
    }
  }
}

async function encode(clips, audio, video, width, fps) {
  const encoder = spawn('ffmpeg', [
    '-hide_banner', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', width+'x'+width*16/9,
    '-r', String(fps), '-i', 'pipe:0',
    '-f', 'f32le', '-ar', String(rate), '-ac', '2', '-i', audio,
    '-vf', 'scale=out_color_matrix=bt709,format=yuv420p',
    '-colorspace', 'bt709', '-color_trc', 'bt709', '-color_primaries', 'bt709',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', video
  ], { stdio: ['pipe', 'ignore', 'inherit'] })
  const [[status]] = await Promise.all([
    once(encoder, 'close'),
    pipeline(frames(clips, width, fps), encoder.stdin)
  ])
  if (status !== 0) throw new Error('FFmpeg encoding failed')
}

export function verify(file, seconds, width, fps) {
  const { streams } = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-show_streams', '-of', 'json', file
  ]))
  const video = streams.find(s => s.codec_type === 'video')
  const audio = streams.find(s => s.codec_type === 'audio')
  if (video?.codec_name !== 'h264' || video.width !== width || video.height !== width*16/9 ||
      video.pix_fmt !== 'yuv420p' || Number(video.nb_frames) !== seconds*fps ||
      audio?.codec_name !== 'aac' || audio.channels !== 2 || Number(audio.sample_rate) !== rate ||
      !streams.every(s => Math.abs(Number(s.duration)-seconds) < 1/fps)) {
    throw new Error('Unexpected stream format, frame count or duration')
  }
}

export async function render(plan, dir, { draft, board, fps, width = 1080, shot }) {
  const clips = compose(plan, shot)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'episode.json'), JSON.stringify(plan, null, 2)+'\n')
  plan = { ...plan, shots: clips.map(clip => clip.shot) }
  await writeFile(join(dir, 'board.jpg'), storyboard(clips))
  if (board) return
  if (draft) width = 360
  const name = draft ? 'draft.mp4' : 'episode.mp4'
  const temp = await mkdtemp(join(dir, '.render-'))
  const audio = join(temp, 'audio.f32')
  const video = join(temp, name)
  try {
    await writeFile(audio, await soundtrack(plan, clips))
    await encode(clips, audio, video, width, fps)
    verify(video, duration(plan), width, fps)
    await rename(video, join(dir, name))
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}
