import type { CurrencyCode } from './types/api.enums.js';
import type { ElementConstructor } from './types/dom.types.js';

export const requireElement = <T extends HTMLElement>(
  id: string,
  constructor: ElementConstructor<T>,
): T => {
  const element = document.getElementById(id);

  if (!(element instanceof constructor)) {
    throw new TypeError(`Required UI element #${id} is missing or has an invalid type`);
  }

  return element;
};

export const setText = (element: HTMLElement, value: string): void => {
  element.textContent = value;
};

export const replaceCurrencyOptions = (
  select: HTMLSelectElement,
  currencies: readonly CurrencyCode[],
): void => {
  select.replaceChildren(
    ...currencies.map((currency) => {
      const option = document.createElement('option');
      option.value = currency;
      option.textContent = currency;
      return option;
    }),
  );
};
