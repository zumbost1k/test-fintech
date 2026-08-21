import { ConflictException } from '@nestjs/common';

export class InsufficientCapacityException extends ConflictException {
  constructor() {
    super('The financing program does not have enough available capacity');
  }
}
