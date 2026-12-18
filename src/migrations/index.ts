import * as migration_20261214_112815_initial from './20261214_112815_initial';
import * as migration_20261217_145754_google_rating from './20261217_145754_google_rating';
import * as migration_20261218_145952_certification_requests from './20261218_145952_certification_requests';

export const migrations = [
  {
    up: migration_20261214_112815_initial.up,
    down: migration_20261214_112815_initial.down,
    name: '20261214_112815_initial',
  },
  {
    up: migration_20261217_145754_google_rating.up,
    down: migration_20261217_145754_google_rating.down,
    name: '20261217_145754_google_rating',
  },
  {
    up: migration_20261218_145952_certification_requests.up,
    down: migration_20261218_145952_certification_requests.down,
    name: '20261218_145952_certification_requests'
  },
];
