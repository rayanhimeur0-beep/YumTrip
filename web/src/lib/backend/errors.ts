import type { PostgrestError } from "@aws-amplifygen3/backend-client-js";

export class AuthenticationRequiredError extends Error {
  constructor() {
    super("Authentication is required.");
    this.name = "AuthenticationRequiredError";
  }
}

export class AuthorizationRequiredError extends Error {
  constructor() {
    super("Administrator authorization is required.");
    this.name = "AuthorizationRequiredError";
  }
}

export class BackendRequestError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "BackendRequestError";
  }
}

export function throwBackendError(error: PostgrestError | null): void {
  if (error) {
    throw new BackendRequestError(error.message, error.code);
  }
}

export function requireBackendData<T>(
  data: T | null,
  error: PostgrestError | null,
  operation: string,
): T {
  throwBackendError(error);
  if (data === null) {
    throw new BackendRequestError(`The backend returned no data for ${operation}.`);
  }
  return data;
}
