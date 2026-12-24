import type { Config } from 'payload'

import { atLeast, type Role } from '../access'
import { runAutopilot } from './run'

const QUEUE = 'autopilot'

/**
 * The task is scheduled hourly; the run itself decides whether it is due (on/off and
 * "check every N hours" in the blog-autopilot global). Nothing runs unless AUTOPILOT_AUTORUN=1.
 */
export const autopilotJobs: NonNullable<Config['jobs']> = {
  tasks: [
    {
      slug: 'autopilotRun',
      retries: 0,
      schedule: [{ cron: '0 0 * * * *', queue: QUEUE }],
      handler: async ({ req }) => {
        const result = await runAutopilot(req.payload)
        req.payload.logger.info(`Autopilot: ${result.summary}`)
        return { output: {} }
      },
    },
  ],
  autoRun: process.env.AUTOPILOT_AUTORUN === '1' ? [{ cron: '0 */5 * * * *', queue: QUEUE }] : [],
  // Signed-in writers must not be able to start runs through the jobs endpoints.
  access: {
    run: ({ req }) => atLeast(req.user as { role?: Role } | null, 'admin'),
    queue: ({ req }) => atLeast(req.user as { role?: Role } | null, 'admin'),
    cancel: ({ req }) => atLeast(req.user as { role?: Role } | null, 'admin'),
  },
}
