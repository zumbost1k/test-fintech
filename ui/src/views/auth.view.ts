import { setText } from '../dom.js';

export const renderAuthState = (
  status: HTMLSpanElement,
  localLoginButton: HTMLButtonElement,
  authenticated: boolean,
  label: string,
): void => {
  status.classList.toggle('status--online', authenticated);
  status.classList.toggle('status--offline', !authenticated);
  status.dataset.state = authenticated ? 'online' : 'offline';
  setText(status, label);
  setText(localLoginButton, authenticated ? 'Reconnect local session' : 'Local sign-in');
};
