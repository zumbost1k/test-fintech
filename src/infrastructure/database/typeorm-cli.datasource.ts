import 'dotenv/config';
import 'reflect-metadata';
import 'tsconfig-paths/register';

import { DataSource } from 'typeorm';

import { readString } from '@/config/environment.readers';
import { DATABASE_ENTITIES } from './database.constants';
import { InitialSchema1724000000000 } from './migrations/1724000000000-InitialSchema';

export default new DataSource({
  type: 'postgres',
  url: readString(process.env, 'DATABASE_URL'),
  entities: DATABASE_ENTITIES,
  migrations: [InitialSchema1724000000000],
  synchronize: false,
});
