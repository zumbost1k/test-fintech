import { createRequestHash } from './request-hash.util';

describe('createRequestHash', () => {
  it('is stable for objects with different key insertion order', () => {
    const left = createRequestHash({ amount: '10.00', currency: 'USD' });
    const right = createRequestHash({ currency: 'USD', amount: '10.00' });

    expect(left).toBe(right);
  });

  it('changes when a request value changes', () => {
    expect(createRequestHash({ amount: '10.00' })).not.toBe(
      createRequestHash({ amount: '10.01' }),
    );
  });
});
