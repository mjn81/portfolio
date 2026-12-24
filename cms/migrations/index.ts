import * as migration_20261224_000733_initial from './20261224_000733_initial';

export const migrations = [
  {
    up: migration_20261224_000733_initial.up,
    down: migration_20261224_000733_initial.down,
    name: '20261224_000733_initial'
  },
];
