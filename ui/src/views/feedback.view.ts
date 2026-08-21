import { setText } from '../dom.js';
import type { ActivityKind, ToastKind } from '../types/ui.types.js';

export const setButtonBusy = (button: HTMLButtonElement, busy: boolean): void => {
  button.disabled = busy;
  button.classList.toggle('is-loading', busy);
  button.setAttribute('aria-busy', String(busy));
};

export const addActivity = (
  list: HTMLUListElement,
  emptyState: HTMLParagraphElement,
  maxItems: number,
  title: string,
  kind: ActivityKind,
  payload: unknown,
): void => {
  emptyState.hidden = true;

  const item = document.createElement('li');
  item.className = `activity activity--${kind}`;
  const heading = document.createElement('div');
  heading.className = 'activity__heading';
  const titleElement = document.createElement('strong');
  titleElement.textContent = title;
  const timeElement = document.createElement('time');
  timeElement.textContent = new Date().toLocaleTimeString('en-GB');
  const details = document.createElement('pre');
  details.textContent = typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);

  heading.append(titleElement, timeElement);
  item.append(heading, details);
  list.prepend(item);

  while (list.children.length > maxItems) {
    list.lastElementChild?.remove();
  }
};

export class ToastView {
  private timer: number | null = null;

  constructor(
    private readonly element: HTMLDivElement,
    private readonly durationMs: number,
  ) {}

  show(message: string, kind: ToastKind = 'success'): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
    }

    setText(this.element, message);
    this.element.classList.toggle('toast--error', kind === 'error');
    this.element.hidden = false;
    this.timer = window.setTimeout(() => {
      this.element.hidden = true;
      this.timer = null;
    }, this.durationMs);
  }
}
