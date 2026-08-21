import { BadRequestException } from '@nestjs/common';

import { MoneyService } from './money.service';

describe('MoneyService', () => {
  const service = new MoneyService();

  it('parses and formats minor units without floating-point arithmetic', () => {
    const money = service.parsePositiveAmount('10000000.01', 'USD');

    expect(money.amountMinor).toBe(1_000_000_001n);
    expect(service.format(money)).toEqual({ amount: '10000000.01', currency: 'USD' });
  });

  it('rejects unsupported precision', () => {
    expect(() => service.parsePositiveAmount('1.001', 'EUR')).toThrow(BadRequestException);
  });

  it('converts currencies using a fixed-point FX rate', () => {
    const converted = service.convert(
      service.parsePositiveAmount('1250.45', 'EUR'),
      'USD',
      service.parseRate('1.10'),
    );

    expect(converted).toEqual({ amountMinor: 137_550n, currency: 'USD' });
    expect(service.format(converted).amount).toBe('1375.50');
  });

  it('rounds half up deterministically', () => {
    const converted = service.convert(
      service.parsePositiveAmount('0.01', 'EUR'),
      'USD',
      service.parseRate('1.50'),
    );

    expect(converted.amountMinor).toBe(2n);
  });

  it('formats negative availability after an authoritative limit reduction', () => {
    expect(service.formatAmount(-125n, 'USD')).toBe('-1.25');
  });
});
