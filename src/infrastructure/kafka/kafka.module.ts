import { Global, Module } from '@nestjs/common';

import { KafkaConnectionService } from './kafka-connection.service';

@Global()
@Module({
  providers: [KafkaConnectionService],
  exports: [KafkaConnectionService],
})
export class KafkaModule {}
