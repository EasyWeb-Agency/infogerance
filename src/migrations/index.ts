import * as migration_20261214_112815_initial from './20261214_112815_initial';
import * as migration_20261217_145754_google_rating from './20261217_145754_google_rating';

export const migrations = [
  {
    up: migration_20261214_112815_initial.up,
    down: migration_20261214_112815_initial.down,
    name: '20261214_112815_initial',
  },
  {
    up: migration_20261217_145754_google_rating.up,
    down: migration_20261217_145754_google_rating.down,
    name: '20261217_145754_google_rating'
  },
];
