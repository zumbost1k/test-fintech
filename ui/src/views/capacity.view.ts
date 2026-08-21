import { setText } from '../dom.js';
import { formatMoney, formatTimestamp } from '../formatters.js';
import type { CapacitySnapshot } from '../types/api.types.js';
import type { CapacityViewElements } from '../types/view.types.js';

export const renderCapacity = (
  elements: CapacityViewElements,
  capacity: CapacitySnapshot,
): void => {
  setText(elements.totalLimit, formatMoney(capacity.totalLimit, capacity.currency));
  setText(elements.reserved, formatMoney(capacity.reserved, capacity.currency));
  setText(elements.available, formatMoney(capacity.available, capacity.currency));
  setText(elements.currency, capacity.currency);
  setText(
    elements.metadata,
    `Version ${capacity.version} · updated ${formatTimestamp(capacity.asOf)}`,
  );
};
