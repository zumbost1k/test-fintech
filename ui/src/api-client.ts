import {
  isCapacitySnapshot,
  isLocalSession,
  isReleaseResponse,
  isReservationResponse,
  isUiRuntimeConfig,
} from './api.guards.js';
import { ApiError, extractApiErrorMessage } from './api-error.js';
import type {
  CapacitySnapshot,
  CreateReservationRequest,
  LocalSessionResponse,
  ReleaseReservationRequest,
  ReleaseResponse,
  ReservationResponse,
  UiRuntimeConfigResponse,
} from './types/api.types.js';
import type { ResponseGuard } from './types/api-client.types.js';

export class CapacityApiClient {
  private accessToken: string | null = null;

  setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  hasAccessToken(): boolean {
    return this.accessToken !== null;
  }

  createLocalSession(): Promise<LocalSessionResponse> {
    return this.request('/ui/api/session', { method: 'POST' }, isLocalSession, false);
  }

  getRuntimeConfig(): Promise<UiRuntimeConfigResponse> {
    return this.request('/ui/api/config', { method: 'GET' }, isUiRuntimeConfig, false);
  }

  getCapacity(programId: string): Promise<CapacitySnapshot> {
    return this.request(
      `/v1/programs/${encodeURIComponent(programId)}/capacity`,
      { method: 'GET' },
      isCapacitySnapshot,
    );
  }

  reserve(
    programId: string,
    idempotencyKey: string,
    body: CreateReservationRequest,
  ): Promise<ReservationResponse> {
    return this.request(
      `/v1/programs/${encodeURIComponent(programId)}/reservations`,
      this.writeRequest(idempotencyKey, body),
      isReservationResponse,
    );
  }

  release(
    programId: string,
    invoiceId: string,
    idempotencyKey: string,
    body: ReleaseReservationRequest,
  ): Promise<ReleaseResponse> {
    return this.request(
      `/v1/programs/${encodeURIComponent(programId)}/reservations/${encodeURIComponent(invoiceId)}/releases`,
      this.writeRequest(idempotencyKey, body),
      isReleaseResponse,
    );
  }

  private writeRequest(idempotencyKey: string, body: object): RequestInit {
    return {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(body),
    };
  }

  private async request<T>(
    path: string,
    init: RequestInit,
    guard: ResponseGuard<T>,
    authenticated = true,
  ): Promise<T> {
    const headers = new Headers(init.headers);

    if (authenticated) {
      if (this.accessToken === null) {
        throw new ApiError('Sign in before performing this operation', 401);
      }

      headers.set('Authorization', `Bearer ${this.accessToken}`);
    }

    let response: Response;

    try {
      response = await fetch(path, { ...init, headers });
    } catch {
      throw new ApiError('The service is unavailable. Check whether Docker Compose is running.', null);
    }

    const payload: unknown = await response.json().catch((): null => null);

    if (!response.ok) {
      throw new ApiError(extractApiErrorMessage(payload, response.status), response.status);
    }

    if (!guard(payload)) {
      throw new ApiError('The API returned an unknown response format', response.status);
    }

    return payload;
  }
}
