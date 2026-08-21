export const extractApiErrorMessage = (payload: unknown, status: number): string => {
  if (typeof payload === 'object' && payload !== null && 'message' in payload) {
    const message = payload.message;

    if (typeof message === 'string') {
      return message;
    }

    if (Array.isArray(message) && message.every((item) => typeof item === 'string')) {
      return message.join('. ');
    }
  }

  return `The API returned error ${status}`;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
