import { z } from 'zod'

const shot = z.strictObject({
  scene: z.enum(['iris', 'stack', 'wave', 'tumbler', 'tide', 'ferro', 'cathedral', 'arcology', 'pyre']),
  glass: z.boolean().optional(),
  burst: z.boolean().optional(),
  form: z.enum(['crystal','lens','vortex','fold']).optional(),
  seconds: z.int().min(8).max(24),
  count: z.int().min(4).max(10),
  energy: z.number().min(0).max(1),
  twist: z.number().min(-1).max(1),
  mode: z.int().min(3).max(8),
  root: z.int().min(45).max(60),
  background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  colors: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).min(2).max(10)
})

export const duration = plan => plan.shots.reduce((sum, shot) => sum + shot.seconds, 0)
export const episode = z.strictObject({
  title: z.string().trim().min(1).max(100),
  seed: z.int().min(1).max(2147483647),
  shots: z.array(shot).min(5).max(37)
}).refine(plan => duration(plan) >= 120 && duration(plan) <= 300, {
  message: 'Total runtime must be 120–300 seconds.'
})

export const schema = z.toJSONSchema(episode)
