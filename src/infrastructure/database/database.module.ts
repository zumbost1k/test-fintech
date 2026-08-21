import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import type { AppEnvironment } from '@/config/environment.types';
import { DATABASE_ENTITIES } from './database.constants';
import { InitialSchema1724000000000 } from './migrations/1724000000000-InitialSchema';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppEnvironment, true>) => ({
        type: 'postgres' as const,
        url: config.get('DATABASE_URL', { infer: true }),
        entities: DATABASE_ENTITIES,
        migrations: [InitialSchema1724000000000],
        migrationsRun: true,
        synchronize: false,
        logging: config.get('NODE_ENV', { infer: true }) === 'development' ? ['error'] : false,
      }),
    }),
  ],
})
export class DatabaseModule {}
