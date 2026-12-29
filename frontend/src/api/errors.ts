import { toast } from 'sonner';
import { tr } from '@/i18n/tr';
import type { ApiErrorBody } from '@/types/api';

export class ApiClientError extends Error {
  public readonly code: string;
  public readonly fields: Record<string, string> | null;
  public readonly httpStatus: number;

  constructor(body: ApiErrorBody, httpStatus: number) {
    super(body.message || tr.common.unexpectedError);
    this.name = 'ApiClientError';
    this.code = body.code || 'INTERNAL';
    this.fields = body.fields ?? null;
    this.httpStatus = httpStatus;
  }
}

export function isApiClientError(err: unknown): err is ApiClientError {
  return err instanceof ApiClientError;
}

export function getErrorMessage(err: unknown): string {
  if (isApiClientError(err)) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return tr.common.unexpectedError;
}

export function notifyApiError(err: unknown): void {
  const message = getErrorMessage(err);
  if (isApiClientError(err) && err.fields) {
    const firstFieldError = Object.values(err.fields)[0];
    toast.error(firstFieldError ? `${message} (${firstFieldError})` : message);
    return;
  }
  toast.error(message);
}
