/**
 * TypeScript interfaces for gh-db.
 */

export type IssueState = "open" | "closed";
export type IssueStateFilter = "open" | "closed" | "all";
export type MutationAction = "created" | "updated" | "closed";

/**
 * Full issue details returned by read().
 */
export interface Issue {
  number: number;
  title: string;
  state: IssueState;
  body: string;
  labels: string[];
  url: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Abbreviated issue for list responses.
 */
export interface IssueListItem {
  number: number;
  title: string;
  state: IssueState;
  url: string;
}

/**
 * Result of create/update/close operations.
 */
export interface MutationResult {
  action: MutationAction;
  number: number;
  title: string;
  state: IssueState;
  url: string;
}

/**
 * Options for creating an issue.
 */
export interface CreateIssueOptions {
  title: string;
  body?: string;
  labels?: string[];
}

/**
 * Options for updating an issue.
 */
export interface UpdateIssueOptions {
  title?: string;
  body?: string;
  labels?: string[];
}

/**
 * Options for listing issues.
 */
export interface ListIssuesOptions {
  limit?: number;
  state?: IssueStateFilter;
  labels?: string[];
}

/**
 * Configuration for GitHubIssuesDB client.
 */
export interface GitHubIssuesDBConfig {
  /**
   * GitHub personal access token.
   * Falls back to GITHUB_TOKEN env var in Node.js.
   */
  token?: string;

  /**
   * Repository in "owner/name" format.
   * Falls back to GITHUB_REPO env var in Node.js.
   */
  repo?: string;

  /**
   * Optional cache interface for framework integration.
   */
  cache?: CacheInterface;

  /**
   * Retry configuration for failed requests.
   * Enabled by default with 3 retries.
   */
  retry?: RetryConfig;

  /**
   * Throttle configuration for proactive rate limiting.
   * Enabled by default.
   */
  throttle?: ThrottleConfig;
}

/**
 * Optional cache interface for SWR/React Query integration.
 */
export interface CacheInterface {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
}

/**
 * Configuration for retry behavior on failed requests.
 */
export interface RetryConfig {
  /**
   * Whether retry is enabled.
   * @default true
   */
  enabled?: boolean;

  /**
   * Maximum number of retry attempts.
   * @default 3
   */
  retries?: number;

  /**
   * HTTP status codes that should not be retried.
   * @default [400, 401, 403, 404, 422]
   */
  doNotRetry?: number[];

  /**
   * Callback invoked on each retry attempt.
   * Useful for logging or metrics.
   */
  onRetry?: (error: Error, retryCount: number) => void;
}

/**
 * Configuration for proactive rate limit throttling.
 */
export interface ThrottleConfig {
  /**
   * Whether throttling is enabled.
   * @default true
   */
  enabled?: boolean;

  /**
   * Callback when primary rate limit is hit.
   * Return true to retry after the wait period.
   * @default Returns true (retry)
   */
  onRateLimit?: (
    retryAfter: number,
    options: { method: string; url: string },
    octokit: unknown,
    retryCount: number
  ) => boolean | Promise<boolean>;

  /**
   * Callback when secondary (abuse) rate limit is hit.
   * Return true to retry after the wait period.
   * @default Returns true for first 3 retries
   */
  onSecondaryRateLimit?: (
    retryAfter: number,
    options: { method: string; url: string },
    octokit: unknown,
    retryCount: number
  ) => boolean | Promise<boolean>;
}
