import * as migration_20261214_112815_initial from './20261214_112815_initial';

export const migrations = [
  {
    up: migration_20261214_112815_initial.up,
    down: migration_20261214_112815_initial.down,
    name: '20261214_112815_initial'
  },
];
