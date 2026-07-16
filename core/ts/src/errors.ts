/**
 * Custom error classes for gh-db.
 */

/**
 * Base error class for gh-db errors.
 */
export class GhDbError extends Error {
  public readonly cause?: Error;

  constructor(message: string, cause?: Error) {
    super(message);
    this.name = "GhDbError";
    this.cause = cause;

    // Maintains proper stack trace in V8 engines
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Raised when GitHub authentication fails.
 */
export class AuthenticationError extends GhDbError {
  constructor(message: string, cause?: Error) {
    super(message, cause);
    this.name = "AuthenticationError";
  }
}

/**
 * Raised when the repository cannot be found or accessed.
 */
export class RepositoryNotFoundError extends GhDbError {
  constructor(message: string, cause?: Error) {
    super(message, cause);
    this.name = "RepositoryNotFoundError";
  }
}

/**
 * Raised when a specific issue cannot be found.
 */
export class IssueNotFoundError extends GhDbError {
  public readonly issueNumber: number;

  constructor(issueNumber: number, cause?: Error) {
    super(`Issue #${issueNumber} not found`, cause);
    this.name = "IssueNotFoundError";
    this.issueNumber = issueNumber;
  }
}

/**
 * Raised when input validation fails.
 */
export class ValidationError extends GhDbError {
  constructor(message: string, cause?: Error) {
    super(message, cause);
    this.name = "ValidationError";
  }
}

/**
 * Raised when GitHub rate limit is exceeded and retries are exhausted.
 */
export class RateLimitError extends GhDbError {
  /**
   * Seconds to wait before retrying (from Retry-After header).
   */
  public readonly retryAfter?: number;

  /**
   * Remaining requests in the current rate limit window.
   */
  public readonly remaining?: number;

  /**
   * Unix timestamp when the rate limit resets.
   */
  public readonly resetAt?: Date;

  /**
   * Whether this is a secondary (abuse detection) rate limit.
   * Secondary limits are stricter and triggered by excessive concurrent requests.
   */
  public readonly isSecondaryRateLimit: boolean;

  constructor(
    message: string,
    options: {
      retryAfter?: number;
      remaining?: number;
      resetAt?: number;
      isSecondaryRateLimit?: boolean;
      cause?: Error;
    } = {}
  ) {
    super(message, options.cause);
    this.name = "RateLimitError";
    this.retryAfter = options.retryAfter;
    this.remaining = options.remaining;
    this.resetAt = options.resetAt ? new Date(options.resetAt * 1000) : undefined;
    this.isSecondaryRateLimit = options.isSecondaryRateLimit ?? false;
  }
}
