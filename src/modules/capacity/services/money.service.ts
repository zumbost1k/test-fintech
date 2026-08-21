import { BadRequestException, Injectable } from '@nestjs/common';

import { isCurrencyCode as isSupportedCurrency } from '@/modules/capacity/types/currency.guards';
import type { CurrencyCode } from '@/modules/capacity/types/currency.types';
import {
  CURRENCY_FRACTION_DIGITS,
  DECIMAL_AMOUNT_PATTERN,
  FX_RATE_DECIMAL_PLACES,
  FX_RATE_SCALE,
} from '@/modules/capacity/types/money.constants';
import type { Money, MoneyResponse } from '@/modules/capacity/types/money.types';

@Injectable()
export class MoneyService {
  isCurrencyCode(value: unknown): value is CurrencyCode {
    return isSupportedCurrency(value);
  }

  parsePositiveAmount(amount: string, currency: CurrencyCode): Money {
    const amountMinor = this.parseAmount(amount, currency);

    if (amountMinor <= 0n) {
      throw new BadRequestException('Amount must be greater than zero');
    }

    return { amountMinor, currency };
  }

  parseNonNegativeAmount(amount: string, currency: CurrencyCode): Money {
    const amountMinor = this.parseAmount(amount, currency);

    if (amountMinor < 0n) {
      throw new BadRequestException('Amount cannot be negative');
    }

    return { amountMinor, currency };
  }

  parseRate(rate: string): bigint {
    return this.parseScaledDecimal(rate, FX_RATE_DECIMAL_PLACES, 'FX rate');
  }

  convert(amount: Money, quoteCurrency: CurrencyCode, scaledRate: bigint): Money {
    if (scaledRate <= 0n) {
      throw new BadRequestException('FX rate must be greater than zero');
    }

    const sourceScale = 10n ** BigInt(CURRENCY_FRACTION_DIGITS[amount.currency]);
    const targetScale = 10n ** BigInt(CURRENCY_FRACTION_DIGITS[quoteCurrency]);
    const numerator = amount.amountMinor * scaledRate * targetScale;
    const denominator = sourceScale * FX_RATE_SCALE;

    return {
      amountMinor: this.divideAndRoundHalfUp(numerator, denominator),
      currency: quoteCurrency,
    };
  }

  format(money: Money): MoneyResponse {
    return {
      amount: this.formatAmount(money.amountMinor, money.currency),
      currency: money.currency,
    };
  }

  formatAmount(amountMinor: bigint, currency: CurrencyCode): string {
    const fractionDigits = CURRENCY_FRACTION_DIGITS[currency];
    const scale = 10n ** BigInt(fractionDigits);
    const sign = amountMinor < 0n ? '-' : '';
    const absolute = amountMinor < 0n ? -amountMinor : amountMinor;
    const major = absolute / scale;
    const fraction = (absolute % scale).toString().padStart(fractionDigits, '0');

    return `${sign}${major.toString()}.${fraction}`;
  }

  formatRate(scaledRate: bigint): string {
    const major = scaledRate / FX_RATE_SCALE;
    const fraction = (scaledRate % FX_RATE_SCALE)
      .toString()
      .padStart(FX_RATE_DECIMAL_PLACES, '0')
      .replace(/0+$/, '');

    return fraction.length === 0 ? major.toString() : `${major.toString()}.${fraction}`;
  }

  private parseAmount(amount: string, currency: CurrencyCode): bigint {
    return this.parseScaledDecimal(amount, CURRENCY_FRACTION_DIGITS[currency], 'Amount');
  }

  private parseScaledDecimal(value: string, decimalPlaces: number, fieldName: string): bigint {
    if (!DECIMAL_AMOUNT_PATTERN.test(value)) {
      throw new BadRequestException(`${fieldName} must be a non-negative decimal string`);
    }

    const [major = '', fraction = ''] = value.split('.');

    if (fraction.length > decimalPlaces) {
      throw new BadRequestException(`${fieldName} supports at most ${decimalPlaces} decimals`);
    }

    const normalized = `${major}${fraction.padEnd(decimalPlaces, '0')}`.replace(/^0+(?=\d)/, '');

    return BigInt(normalized || '0');
  }

  private divideAndRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
    const quotient = numerator / denominator;
    const remainder = numerator % denominator;

    return remainder * 2n >= denominator ? quotient + 1n : quotient;
  }
}
