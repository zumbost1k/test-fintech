import { ApiError } from './api-error.js';
import { isCurrencyCode } from './api.guards.js';
import { CapacityApiClient } from './api-client.js';
import {
  MAX_ACTIVITY_ITEMS,
  TOAST_DURATION_MS,
  TOKEN_STORAGE_KEY,
} from './config/ui.constants.js';
import { replaceCurrencyOptions, requireElement } from './dom.js';
import { errorMessage } from './formatters.js';
import { resolveIdempotencyAttempt } from './idempotency.js';
import { SessionStore } from './session-store.js';
import type {
  CreateReservationRequest,
  ReleaseReservationRequest,
  UiRuntimeConfigResponse,
} from './types/api.types.js';
import type { ActivityKind, IdempotencyAttempt } from './types/ui.types.js';
import { renderAuthState } from './views/auth.view.js';
import { renderCapacity } from './views/capacity.view.js';
import { addActivity, setButtonBusy, ToastView } from './views/feedback.view.js';

const client = new CapacityApiClient();
const sessionStore = new SessionStore(TOKEN_STORAGE_KEY);

const authStatus = requireElement('auth-status', HTMLSpanElement);
const tokenInput = requireElement('access-token', HTMLInputElement);
const authForm = requireElement('auth-form', HTMLFormElement);
const localLoginButton = requireElement('local-login', HTMLButtonElement);
const programInput = requireElement('program-id', HTMLInputElement);
const refreshButton = requireElement('refresh-capacity', HTMLButtonElement);
const capacityElements = {
  totalLimit: requireElement('total-limit', HTMLElement),
  reserved: requireElement('reserved-amount', HTMLElement),
  available: requireElement('available-amount', HTMLElement),
  currency: requireElement('capacity-currency', HTMLSpanElement),
  metadata: requireElement('capacity-meta', HTMLParagraphElement),
};
const reserveForm = requireElement('reserve-form', HTMLFormElement);
const reserveInvoiceInput = requireElement('reserve-invoice-id', HTMLInputElement);
const reserveAmountInput = requireElement('reserve-amount', HTMLInputElement);
const reserveCurrencyInput = requireElement('reserve-currency', HTMLSelectElement);
const reserveButton = requireElement('reserve-submit', HTMLButtonElement);
const releaseForm = requireElement('release-form', HTMLFormElement);
const releaseInvoiceInput = requireElement('release-invoice-id', HTMLInputElement);
const releaseAmountInput = requireElement('release-amount', HTMLInputElement);
const releaseFullInput = requireElement('release-full', HTMLInputElement);
const releaseButton = requireElement('release-submit', HTMLButtonElement);
const activityList = requireElement('activity-list', HTMLUListElement);
const activityEmpty = requireElement('activity-empty', HTMLParagraphElement);
const toast = new ToastView(requireElement('toast', HTMLDivElement), TOAST_DURATION_MS);

let reservationAttempt: IdempotencyAttempt | null = null;
let releaseAttempt: IdempotencyAttempt | null = null;
let localAuthEnabled = false;

const logActivity = (title: string, kind: ActivityKind, payload: unknown): void => {
  addActivity(
    activityList,
    activityEmpty,
    MAX_ACTIVITY_ITEMS,
    title,
    kind,
    payload,
  );
};

const setAuthState = (authenticated: boolean, label: string): void => {
  renderAuthState(authStatus, localLoginButton, authenticated, label);
};

const storeToken = (token: string, statusLabel: string): void => {
  client.setAccessToken(token);
  sessionStore.write(token);
  tokenInput.value = '';
  setAuthState(true, statusLabel);
};

const clearToken = (): void => {
  client.setAccessToken(null);
  sessionStore.clear();
  setAuthState(false, localAuthEnabled ? 'Sign-in required' : 'Production JWT required');
};

const handleApiError = (title: string, error: unknown): void => {
  if (error instanceof ApiError && error.status === 401) {
    clearToken();
  }

  const message = errorMessage(error);
  logActivity(title, 'error', message);
  toast.show(message, 'error');
};

const loadCapacity = async (): Promise<void> => {
  if (!programInput.reportValidity()) {
    return;
  }

  setButtonBusy(refreshButton, true);

  try {
    const capacity = await client.getCapacity(programInput.value.trim());
    renderCapacity(capacityElements, capacity);
    logActivity('Capacity refreshed', 'info', capacity);
  } catch (error: unknown) {
    handleApiError('Unable to load capacity', error);
  } finally {
    setButtonBusy(refreshButton, false);
  }
};

const createLocalSession = async (): Promise<void> => {
  setButtonBusy(localLoginButton, true);

  try {
    const session = await client.createLocalSession();
    const expiresInHours = session.expiresInSeconds / 3600;
    storeToken(session.accessToken, `Local session active · ${expiresInHours.toString()}h`);
    logActivity('Local session created', 'success', {
      expiresInHours,
    });
    toast.show('Local sign-in successful');
    await loadCapacity();
  } catch (error: unknown) {
    clearToken();
    handleApiError('Local sign-in unavailable', error);
  } finally {
    setButtonBusy(localLoginButton, false);
  }
};

const submitReservation = async (): Promise<void> => {
  if (!reserveForm.reportValidity() || !programInput.reportValidity()) {
    return;
  }

  const currency = reserveCurrencyInput.value;

  if (!isCurrencyCode(currency)) {
    logActivity('Invalid currency', 'error', currency);
    return;
  }

  const body: CreateReservationRequest = {
    amount: reserveAmountInput.value.trim(),
    currency,
    invoiceId: reserveInvoiceInput.value.trim(),
  };
  const signature = JSON.stringify({ body, programId: programInput.value.trim() });
  reservationAttempt = resolveIdempotencyAttempt(
    reservationAttempt,
    signature,
    'reserve',
  );
  setButtonBusy(reserveButton, true);

  try {
    const response = await client.reserve(
      programInput.value.trim(),
      reservationAttempt.key,
      body,
    );
    renderCapacity(capacityElements, response.capacity);
    releaseInvoiceInput.value = response.invoiceId;
    reserveAmountInput.value = '';
    reservationAttempt = null;
    logActivity(`Invoice ${response.invoiceId} reserved`, 'success', response);
    toast.show(`Invoice ${response.invoiceId} reserved`);
  } catch (error: unknown) {
    handleApiError('Reservation failed', error);
  } finally {
    setButtonBusy(reserveButton, false);
  }
};

const submitRelease = async (): Promise<void> => {
  if (!releaseForm.reportValidity() || !programInput.reportValidity()) {
    return;
  }

  const body: ReleaseReservationRequest = releaseFullInput.checked
    ? {}
    : { amount: releaseAmountInput.value.trim() };
  const invoiceId = releaseInvoiceInput.value.trim();
  const signature = JSON.stringify({ body, invoiceId, programId: programInput.value.trim() });
  releaseAttempt = resolveIdempotencyAttempt(releaseAttempt, signature, 'release');
  setButtonBusy(releaseButton, true);

  try {
    const response = await client.release(
      programInput.value.trim(),
      invoiceId,
      releaseAttempt.key,
      body,
    );
    renderCapacity(capacityElements, response.capacity);
    releaseAmountInput.value = '';
    releaseAttempt = null;
    logActivity(`Reservation ${response.invoiceId} released`, 'success', response);
    toast.show(`Reservation ${response.invoiceId} released`);
  } catch (error: unknown) {
    handleApiError('Release failed', error);
  } finally {
    setButtonBusy(releaseButton, false);
  }
};

const applyRuntimeConfig = (config: UiRuntimeConfigResponse): void => {
  localAuthEnabled = config.localAuthEnabled;
  localLoginButton.hidden = !localAuthEnabled;
  programInput.value = config.defaultProgramId;
  replaceCurrencyOptions(reserveCurrencyInput, config.supportedCurrencies);
};

authForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const token = tokenInput.value.trim();

  if (token.length === 0) {
    tokenInput.setCustomValidity('Paste a JWT');
    tokenInput.reportValidity();
    return;
  }

  tokenInput.setCustomValidity('');
  storeToken(token, 'JWT session active');
  toast.show('JWT applied successfully');
  void loadCapacity();
});

tokenInput.addEventListener('input', () => tokenInput.setCustomValidity(''));
localLoginButton.addEventListener('click', () => void createLocalSession());
refreshButton.addEventListener('click', () => void loadCapacity());
reserveForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void submitReservation();
});
releaseForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void submitRelease();
});
releaseFullInput.addEventListener('change', () => {
  releaseAmountInput.disabled = releaseFullInput.checked;
  releaseAmountInput.required = !releaseFullInput.checked;
  releaseAttempt = null;
});
reserveForm.addEventListener('input', () => {
  reservationAttempt = null;
});
releaseForm.addEventListener('input', () => {
  releaseAttempt = null;
});
programInput.addEventListener('input', () => {
  reservationAttempt = null;
  releaseAttempt = null;
});

const initialize = async (): Promise<void> => {
  try {
    applyRuntimeConfig(await client.getRuntimeConfig());
  } catch (error: unknown) {
    handleApiError('Unable to load UI configuration', error);
    return;
  }

  const storedToken = sessionStore.read();

  if (storedToken === null) {
    clearToken();
    return;
  }

  storeToken(storedToken, 'Saved session active');
  await loadCapacity();
};

void initialize();
