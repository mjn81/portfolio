import * as migration_20261224_000733_initial from './20261224_000733_initial';
import * as migration_20261224_001655_autopilot_jobs from './20261224_001655_autopilot_jobs';

export const migrations = [
  {
    up: migration_20261224_000733_initial.up,
    down: migration_20261224_000733_initial.down,
    name: '20261224_000733_initial',
  },
  {
    up: migration_20261224_001655_autopilot_jobs.up,
    down: migration_20261224_001655_autopilot_jobs.down,
    name: '20261224_001655_autopilot_jobs'
  },
];
