import { isTreasuryCapacitySnapshot } from './treasury-message.guard';
import { TEST_CONFIG } from '../../../../test/config/test.config';

const validMessage = {
  asOf: '2026-08-19T10:00:00.000Z',
  currency: 'USD',
  eventId: 'treasury-event-0001',
  includedProgramVersion: '42',
  programId: TEST_CONFIG.programId,
  reservedAmount: '3500000.00',
  schemaVersion: 1,
  sourceVersion: '145',
  totalLimit: '10000000.00',
};

describe('isTreasuryCapacitySnapshot', () => {
  it('accepts a versioned fixed-point snapshot', () => {
    expect(isTreasuryCapacitySnapshot(validMessage)).toBe(true);
  });

  it('rejects unsafe numeric versions', () => {
    expect(isTreasuryCapacitySnapshot({ ...validMessage, sourceVersion: 145 })).toBe(false);
  });

  it('rejects an unknown currency', () => {
    expect(isTreasuryCapacitySnapshot({ ...validMessage, currency: 'BTC' })).toBe(false);
  });
});
