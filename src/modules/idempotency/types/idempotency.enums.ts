export enum IdempotencyOperation {
  Release = 'RELEASE',
  Reservation = 'RESERVATION',
}

export enum IdempotencyStatus {
  Completed = 'COMPLETED',
  Pending = 'PENDING',
}
