import * as migration_20261224_000733_initial from './20261224_000733_initial';
import * as migration_20261224_001655_autopilot_jobs from './20261224_001655_autopilot_jobs';
import * as migration_20261224_143018_cover_settings from './20261224_143018_cover_settings';

export const migrations = [
  {
    up: migration_20261224_000733_initial.up,
    down: migration_20261224_000733_initial.down,
    name: '20261224_000733_initial',
  },
  {
    up: migration_20261224_001655_autopilot_jobs.up,
    down: migration_20261224_001655_autopilot_jobs.down,
    name: '20261224_001655_autopilot_jobs',
  },
  {
    up: migration_20261224_143018_cover_settings.up,
    down: migration_20261224_143018_cover_settings.down,
    name: '20261224_143018_cover_settings'
  },
];
